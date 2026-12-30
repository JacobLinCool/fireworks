import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import app from '../worker/index';

const page = '<!doctype html><title>放煙火</title><body></body>';
const headers = { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=31536000, immutable' };
const get = (path: string) =>
  app.request(path, {}, { ...env, ASSETS: { fetch: async () => new Response(page, { headers }) } as unknown as Fetcher });

it('頁面路徑回首頁，不存在的 JS 回不可快取的 404', async () => {
  for (const path of ['/studio', '/studio/abc', '/box', '/show']) {
    const res = await get(path);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
  }
  const missing = await get('/assets/index-old.js');
  expect(missing.status).toBe(404);
  expect(missing.headers.get('Content-Type')).not.toContain('html');
  expect(missing.headers.get('Cache-Control')).toBe('no-store');
  expect((await get('/nowhere')).status).toBe(404);
  expect((await get('/api/nowhere')).headers.get('Content-Type')).toContain('json');
});
