import { env } from 'cloudflare:workers';
import { importJWK, SignJWT } from 'jose';
import type { Recipe } from '../shared/recipe';
import app from '../worker/index';

const key = await importJWK(JSON.parse(env.TEST_KEY), 'RS256');

export const token = (uid: string, over: { aud?: string; provider?: string; exp?: string } = {}) =>
  new SignJWT({ firebase: { sign_in_provider: over.provider ?? 'google.com' } })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .setSubject(uid)
    .setIssuer(`https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`)
    .setAudience(over.aud ?? env.FIREBASE_PROJECT_ID)
    .setIssuedAt()
    .setExpirationTime(over.exp ?? '1h')
    .sign(key);

export async function call<T = any>(method: string, path: string, opts: { as?: string; body?: unknown; token?: string } = {}) {
  const headers: Record<string, string> = {};
  const bearer = opts.token ?? (opts.as && (await token(opts.as)));
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const res = await app.request(
    path,
    { method, headers, ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }) },
    env,
  );
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: (text ? JSON.parse(text) : null) as T };
}

export const recipe = (over: Partial<Recipe> = {}): Recipe => ({
  v: 1,
  height: 120,
  tail: 0xffcc88,
  layers: [
    {
      shape: 'sphere', count: 100, radius: 40, life: 2, fall: 0.5, trail: 0.5, size: 1, glitter: 0,
      strobe: 0, split: false, delay: 0, tilt: 0, colors: [0xff0000, 0xffffff],
    },
  ],
  ...over,
});
