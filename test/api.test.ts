import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Firework, Me, PublicUser } from '../shared/api';
import { call, recipe, token } from './helpers';

let n = 0;
let alice: string;
let bob: string;
beforeEach(async () => {
  alice = `alice${++n}`;
  bob = `bob${n}`;
  await call('GET', '/api/me', { as: alice });
  await call('GET', '/api/me', { as: bob });
});

const create = async (as: string, name = '紅牡丹') =>
  (await call<Firework>('POST', '/api/me/fireworks', { as, body: { name, recipe: recipe() } })).body;
const me = async (as: string) => (await call<Me>('GET', '/api/me', { as })).body;
const row = (id: string) => env.DB.prepare('SELECT * FROM fireworks WHERE id = ?').bind(id).first();

describe('登入', () => {
  it('拒絕沒有 token、過期、別的專案、非 Google 的登入', async () => {
    expect((await call('GET', '/api/me')).status).toBe(401);
    expect((await call('GET', '/api/me', { token: 'nope' })).status).toBe(401);
    expect((await call('GET', '/api/me', { token: await token('x', { exp: '-1h' }) })).status).toBe(401);
    expect((await call('GET', '/api/me', { token: await token('x', { aud: 'other' }) })).status).toBe(401);
    expect((await call('GET', '/api/me', { token: await token('x', { provider: 'password' }) })).status).toBe(401);
  });

  it('個人資料不可快取，公開資料可以', async () => {
    const mine = await call<Me>('GET', '/api/me', { as: alice });
    expect(mine.headers.get('Cache-Control')).toBe('no-store');
    expect((await call('GET', '/api/me')).headers.get('Cache-Control')).toBe('no-store');
    expect((await call('GET', `/api/users/${mine.body.id}`)).headers.get('Cache-Control')).toContain('s-maxage');
  });

  it('公開資料不含 Firebase uid', async () => {
    const { id } = await me(alice);
    const res = await call('GET', `/api/users/${id}`);
    expect(JSON.stringify(res.body)).not.toContain(alice);
  });
});

describe('製作煙火', () => {
  it('建立、修改、公開讀取', async () => {
    const f = await create(alice);
    expect((await call('GET', `/api/fireworks/${f.id}`)).body).toEqual(f);
    const edit = await call('PUT', `/api/me/fireworks/${f.id}`, { as: alice, body: { name: '新', recipe: recipe({ height: 200 }) } });
    expect(edit.status).toBe(200);
    expect((await call('GET', `/api/fireworks/${f.id}`)).body).toMatchObject({ name: '新', recipe: { height: 200 } });
  });

  it('不能改或刪別人的煙火', async () => {
    const f = await create(alice);
    expect((await call('PUT', `/api/me/fireworks/${f.id}`, { as: bob, body: { name: 'x', recipe: recipe() } })).status).toBe(404);
    expect((await call('DELETE', `/api/me/fireworks/${f.id}`, { as: bob })).status).toBe(404);
  });

  it('同時送出 15 個也最多 10 個，刪除後空出名額', async () => {
    const all = await Promise.all(
      Array.from({ length: 15 }, () => call<Firework>('POST', '/api/me/fireworks', { as: alice, body: { name: 'a', recipe: recipe() } })),
    );
    expect(all.filter((r) => r.status === 201)).toHaveLength(10);
    expect(all.filter((r) => r.status === 409)).toHaveLength(5);
    const mine = (await me(alice)).fireworks;
    expect(mine).toHaveLength(10);
    expect((await call('DELETE', `/api/me/fireworks/${mine[0]!.id}`, { as: alice })).status).toBe(204);
    expect((await call('POST', '/api/me/fireworks', { as: alice, body: { name: 'a', recipe: recipe() } })).status).toBe(201);
  });

  it('拒絕不合法的配方，超出範圍的數值會被夾住', async () => {
    const post = (body: unknown) => call('POST', '/api/me/fireworks', { as: alice, body });
    expect((await post({ name: 'x', recipe: { v: 1 } })).status).toBe(400);
    expect((await post({ name: '  ', recipe: recipe() })).status).toBe(400);
    const wild = recipe({ height: 99999 });
    Object.assign(wild.layers[0]!, { radius: -5, evil: '<script>' });
    const { body } = await post({ name: 'x', recipe: wild });
    expect(body.recipe.height).toBe(220);
    expect(body.recipe.layers[0].radius).toBe(8);
    expect(body.recipe.layers[0].evil).toBeUndefined();
  });
});

describe('領取', () => {
  it('領取與重複領取只算一次', async () => {
    const f = await create(alice);
    expect((await call('PUT', `/api/me/claims/${f.id}`, { as: bob })).body).toMatchObject({ id: f.id, claims: 1 });
    expect((await call('PUT', `/api/me/claims/${f.id}`, { as: bob })).body).toMatchObject({ claims: 1 });
    expect((await me(bob)).claimed.map((x) => x.id)).toEqual([f.id]);
  });

  it('不能領自己的或不存在的', async () => {
    const f = await create(alice);
    expect((await call('PUT', `/api/me/claims/${f.id}`, { as: alice })).body).toEqual({ error: 'own_firework' });
    expect((await call('PUT', '/api/me/claims/123456789ABC', { as: bob })).status).toBe(404);
  });

  it('最多 100 個', async () => {
    const f = await create(alice);
    const other = await me(bob);
    await env.DB.prepare('UPDATE users SET claim_count = 100 WHERE id = ?').bind(other.id).run();
    expect((await call('PUT', `/api/me/claims/${f.id}`, { as: bob })).body).toEqual({ error: 'limit_reached' });
    await env.DB.prepare('UPDATE users SET claim_count = 99 WHERE id = ?').bind(other.id).run();
    expect((await call('PUT', `/api/me/claims/${f.id}`, { as: bob })).status).toBe(200);
  });

  it('作者刪除後收藏者仍保留，最後一位放棄才真的刪除', async () => {
    const f = await create(alice);
    await call('PUT', `/api/me/claims/${f.id}`, { as: bob });
    await call('DELETE', `/api/me/fireworks/${f.id}`, { as: alice });
    expect((await call('GET', `/api/fireworks/${f.id}`)).status).toBe(404);
    expect((await me(bob)).claimed).toHaveLength(1);
    expect((await call('DELETE', `/api/me/claims/${f.id}`, { as: bob })).status).toBe(204);
    expect(await row(f.id)).toBeNull();
    const again = await create(alice);
    await call('DELETE', `/api/me/fireworks/${again.id}`, { as: alice });
    expect(await row(again.id)).toBeNull();
  });
});

describe('煙火秀', () => {
  it('可以用自己的與領取的煙火，公開頁一次拿到全部配方', async () => {
    const mine = await create(bob, '自己的');
    const theirs = await create(alice, '別人的');
    await call('PUT', `/api/me/claims/${theirs.id}`, { as: bob });
    const show = { v: 1, title: '夏夜', ids: [mine.id, theirs.id], cues: [[5000, 1, 10, 0], [0, 0, 0, 0]] };
    expect((await call('PUT', '/api/me/show', { as: bob, body: show })).status).toBe(200);
    const { body } = await call<PublicUser>('GET', `/api/users/${(await me(bob)).id}`);
    expect(body.show!.cues.map((c) => c[0])).toEqual([0, 5000]);
    expect(body.fireworks.map((f) => f.name).sort()).toEqual(['別人的', '自己的'].sort());
  });

  it('不能用沒領取的煙火', async () => {
    const theirs = await create(alice);
    const show = { v: 1, title: '', ids: [theirs.id], cues: [[0, 0, 0, 0]] };
    expect((await call('PUT', '/api/me/show', { as: bob, body: show })).body).toEqual({ error: 'not_owned' });
  });

  it('拒絕壞掉或太大的資料', async () => {
    const put = (body: unknown) => call('PUT', '/api/me/show', { as: alice, body });
    expect((await put({ v: 1, title: '', ids: [], cues: [[0, 3, 0, 0]] })).status).toBe(400);
    expect((await put({ v: 1, title: '', ids: ["' OR 1=1"], cues: [] })).status).toBe(400);
    expect((await put({ v: 1, title: 'x'.repeat(40000), ids: [], cues: [] })).status).toBe(400);
  });
});
