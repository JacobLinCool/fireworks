import { Hono, type Context } from 'hono';
import type { ErrorCode } from '../shared/api';
import { isPlace } from '../shared/places';
import { cleanName, parseRecipe } from '../shared/recipe';
import { isId, parseShow } from '../shared/show';
import { authenticate } from './auth';
import * as db from './db';
import { sharePage } from './share';
import { weatherOf } from './weather';

type App = { Bindings: Env; Variables: { me: { id: string; uid: string } } };

const MAX_BODY = 32 * 1024;
/**
 * 公開資料由 Workers Cache 直接回應，不會執行 Worker，也不會碰到 D1。
 * 同一份資料每 30 秒最多重新讀取一次，不管有多少人在看。
 */
const PUBLIC_CACHE = 'public, max-age=10, s-maxage=30, stale-while-revalidate=30';

const fail = (c: Context, status: 400 | 401 | 403 | 404 | 409 | 429 | 500, error: ErrorCode) =>
  c.json({ error }, status, { 'Cache-Control': 'no-store' });

async function readJson(c: Context): Promise<Record<string, unknown> | null> {
  if (Number(c.req.header('Content-Length') ?? 0) > MAX_BODY) return null;
  const text = await c.req.text();
  if (text.length > MAX_BODY) return null;
  try {
    const v: unknown = JSON.parse(text);
    return typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const app = new Hono<App>();

app.onError((e, c) => {
  console.error(e);
  return fail(c, 500, 'internal');
});

// ── 公開、可快取 ─────────────────────────────

app.get('/api/fireworks/:id', async (c) => {
  const id = c.req.param('id');
  const firework = isId(id) ? await db.getFirework(c.env.DB, id) : null;
  return firework ? c.json(firework, 200, { 'Cache-Control': PUBLIC_CACHE }) : fail(c, 404, 'not_found');
});

app.get('/api/users/:id', async (c) => {
  const id = c.req.param('id');
  const user = isId(id) ? await db.getUser(c.env.DB, id) : null;
  return user ? c.json(user, 200, { 'Cache-Control': PUBLIC_CACHE }) : fail(c, 404, 'not_found');
});

app.get('/api/weather/:place', async (c) => {
  const place = c.req.param('place');
  if (!isPlace(place) || place === 'lake') return fail(c, 404, 'not_found');
  const weather = await weatherOf(c.env.DB, place);
  return c.json(weather, 200, { 'Cache-Control': weather ? 'public, max-age=300, s-maxage=300' : 'public, max-age=60, s-maxage=60' });
});

// 預覽文字用英文：快取只看網址，無法依讀者的語言回應不同內容
app.get('/firework/:id', async (c) => {
  const id = c.req.param('id');
  const f = isId(id) ? await db.getFirework(c.env.DB, id) : null;
  return sharePage(c.req.raw, c.env.ASSETS, f && { title: f.name, description: `A firework by ${f.by.name}. Open it to watch it bloom, and collect it if you like it.`, data: f });
});

app.get('/user/:id', async (c) => {
  const id = c.req.param('id');
  const u = isId(id) ? await db.getUser(c.env.DB, id) : null;
  return sharePage(
    c.req.raw,
    c.env.ASSETS,
    u && {
      title: u.show?.title || `Fireworks by ${u.name}`,
      description: `${u.name} invites you to a fireworks show in 3D. Watch from the shore or fly right through it.`,
      data: u,
    },
  );
});

// ── 需要登入 ────────────────────────────────

const me = new Hono<App>();

me.use(async (c, next) => {
  // 快取鍵不含 Authorization，個人資料絕對不能被快取
  c.header('Cache-Control', 'no-store');
  const user = await authenticate(c.req.header('Authorization'), c.env);
  if (!user) return fail(c, 401, 'unauthorized');
  if (c.req.method !== 'GET' && !(await c.env.WRITES.limit({ key: user.id })).success) return fail(c, 429, 'rate_limited');
  c.set('me', user);
  await next();
});

me.get('/', async (c) => c.json(await db.getMe(c.env.DB, c.get('me'))));

me.put('/', async (c) => {
  const name = cleanName((await readJson(c))?.name);
  if (!name) return fail(c, 400, 'bad_request');
  return (await db.rename(c.env.DB, c.get('me').id, name)) ? c.json({ name }) : fail(c, 404, 'not_found');
});

me.put('/show', async (c) => {
  const show = parseShow(await readJson(c), cleanName);
  if (!show) return fail(c, 400, 'bad_request');
  return (await db.saveShow(c.env.DB, c.get('me').id, show)) ? c.json(show) : fail(c, 403, 'not_owned');
});

me.post('/fireworks', async (c) => {
  const body = await readJson(c);
  const name = cleanName(body?.name);
  const recipe = parseRecipe(body?.recipe);
  if (!name || !recipe) return fail(c, 400, 'bad_request');
  const firework = await db.addFirework(c.env.DB, c.get('me').id, name, recipe);
  return firework ? c.json(firework, 201) : fail(c, 409, 'limit_reached');
});

me.put('/fireworks/:id', async (c) => {
  const body = await readJson(c);
  const name = cleanName(body?.name);
  const recipe = parseRecipe(body?.recipe);
  const id = c.req.param('id');
  if (!isId(id) || !name || !recipe) return fail(c, 400, 'bad_request');
  return (await db.updateFirework(c.env.DB, c.get('me').id, id, name, recipe)) ? c.json({ name, recipe }) : fail(c, 404, 'not_found');
});

me.delete('/fireworks/:id', async (c) => {
  const id = c.req.param('id');
  const done = isId(id) && (await db.retireFirework(c.env.DB, c.get('me').id, id));
  return done ? c.body(null, 204) : fail(c, 404, 'not_found');
});

me.put('/claims/:id', async (c) => {
  const id = c.req.param('id');
  const result = isId(id) ? await db.claim(c.env.DB, c.get('me').id, id) : 'not_found';
  if (typeof result === 'object') return c.json(result);
  return fail(c, result === 'not_found' ? 404 : 409, result);
});

me.delete('/claims/:id', async (c) => {
  const id = c.req.param('id');
  if (!isId(id)) return fail(c, 404, 'not_found');
  await db.unclaim(c.env.DB, c.get('me').id, id);
  return c.body(null, 204);
});

app.route('/api/me', me);

// ── 其他路徑 ────────────────────────────────

app.all('/api/*', (c) => fail(c, 404, 'not_found'));
app.get('/assets/*', (c) => c.text('Not found', 404, { 'Cache-Control': 'no-store' }));
app.get('*', async (c) => {
  const page = await c.env.ASSETS.fetch(new URL('/', c.req.url));
  const known = /^\/(studio(\/[^/]+)?|box|show)\/?$/.test(c.req.path);
  const res = new Response(page.body, { status: known ? 200 : 404, headers: page.headers });
  res.headers.set('Cache-Control', 'no-cache');
  return res;
});
app.all('*', (c) => fail(c, 404, 'not_found'));

export default app;
