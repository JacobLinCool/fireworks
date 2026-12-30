import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

const GOOGLE_JWKS = new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

// 公鑰快取在 isolate 記憶體，驗證 token 平常不需要任何網路請求
let keys: JWTVerifyGetKey | undefined;
const getKeys = (env: Env) =>
  // DEV_JWKS 只存在於 .dev.vars 與測試設定，正式環境不會有
  (keys ??= env.DEV_JWKS ? createLocalJWKSet(JSON.parse(env.DEV_JWKS)) : createRemoteJWKSet(GOOGLE_JWKS));

function toId(bytes: Uint8Array): string {
  let n = 0n;
  for (const b of bytes.subarray(0, 12)) n = (n << 8n) | BigInt(b);
  let out = '';
  for (let i = 0; i < 12; i++, n /= 58n) out += ALPHABET[Number(n % 58n)];
  return out;
}

export const randomId = () => toId(crypto.getRandomValues(new Uint8Array(12)));

/** 公開 id 由 Firebase uid 雜湊而來：不用查資料庫就能對應，也不會洩漏 uid。 */
export async function publicId(uid: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fireworks:${uid}`));
  return toId(new Uint8Array(hash));
}

export async function authenticate(header: string | undefined, env: Env): Promise<{ id: string; uid: string } | null> {
  const token = header?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKeys(env), {
      algorithms: ['RS256'],
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      requiredClaims: ['sub', 'exp', 'iat'],
    });
    // Firebase 專案與其他產品共用，這裡只接受 Google 登入
    const provider = (payload.firebase as { sign_in_provider?: string } | undefined)?.sign_in_provider;
    if (!payload.sub || provider !== 'google.com') return null;
    return { id: await publicId(payload.sub), uid: payload.sub };
  } catch (e) {
    // 抓不到公鑰是我們的問題，不該讓使用者看到「未登入」
    if (e instanceof Error && 'code' in e && String(e.code).startsWith('ERR_J')) return null;
    throw e;
  }
}
