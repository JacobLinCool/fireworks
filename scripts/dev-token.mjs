// 本機開發用的登入 token，不必真的開 Google 登入視窗。
//   pnpm token alice   → 印出一行程式碼，貼到瀏覽器 console 就會以 alice 登入
// 公鑰寫進 .dev.vars（不進版本控制），正式環境不會有這個設定。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { exportJWK, generateKeyPair, importJWK, SignJWT } from 'jose';

const KEY = '.dev/key.json';
const PROJECT = 'stratoxphere-platform';
if (!existsSync(KEY) || !existsSync('.dev.vars')) {
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  mkdirSync('.dev', { recursive: true });
  writeFileSync(KEY, JSON.stringify(await exportJWK(privateKey)), { mode: 0o600 });
  const jwks = { keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256', kid: 'dev' }] };
  writeFileSync('.dev.vars', `DEV_JWKS='${JSON.stringify(jwks)}'\n`);
  console.error('已建立 .dev.vars，請重新啟動 pnpm dev');
}
const uid = process.argv[2] ?? 'dev';
const token = await new SignJWT({ firebase: { sign_in_provider: 'google.com' } })
  .setProtectedHeader({ alg: 'RS256', kid: 'dev' })
  .setSubject(uid)
  .setIssuer(`https://securetoken.google.com/${PROJECT}`)
  .setAudience(PROJECT)
  .setIssuedAt()
  .setExpirationTime('30d')
  .sign(await importJWK(JSON.parse(readFileSync(KEY, 'utf8')), 'RS256'));
console.log(process.argv.includes('--raw') ? token : `localStorage.setItem('dev-token', '${token}'); location.reload()`);
