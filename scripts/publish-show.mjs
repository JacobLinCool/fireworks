// 發布官方的煙火秀：建立一個沒有人能登入的使用者，放進 shows/ 裡編好的煙火與編排。
//   node scripts/publish-show.mjs 2026-2027            → 本機資料庫
//   node scripts/publish-show.mjs 2026-2027 --remote   → 正式站
// 所有 id 都由名稱算出，所以重複執行只會更新同一場秀，網址不變。
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const [slug, flag] = process.argv.slice(2);
if (!/^[\w-]+$/.test(slug ?? '') || (flag && flag !== '--remote')) throw new Error('用法：node scripts/publish-show.mjs <shows 裡的檔名> [--remote]');
const source = (await import(`../shows/${slug}.mjs`)).default;

// 和伺服器用同一套檢查，手寫的資料不會繞過限制
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { parseRecipe, cleanName, LIMITS } = await vite.ssrLoadModule('/shared/recipe.ts');
const { parseShow } = await vite.ssrLoadModule('/shared/show.ts');
const { publicId } = await vite.ssrLoadModule('/worker/auth.ts');
await vite.close();

// Google 登入的 uid 只有英數字，不會有冒號，所以沒有人能登入這個使用者
const uid = `system:${slug}`;
const user = await publicId(uid);
const works = await Promise.all(
  Object.entries(source.fireworks).map(async ([name, raw], i) => {
    const recipe = parseRecipe(raw);
    if (!recipe || cleanName(name) !== name) throw new Error(`煙火「${name}」不合格式`);
    return { id: await publicId(`${uid}:${i}`), name, recipe };
  }),
);
if (works.length > LIMITS.fireworks) throw new Error(`最多 ${LIMITS.fireworks} 個煙火`);
const show = parseShow({ v: 1, title: source.title, place: source.place, weather: source.weather, ids: works.map((w) => w.id), cues: source.cues }, cleanName);
if (!show || show.cues.length !== source.cues.length || show.place !== source.place || show.weather !== source.weather) throw new Error('編排不合格式');

const q = (v) => (typeof v === 'number' ? v : `'${v.replaceAll("'", "''")}'`);
const now = Date.now();
const sql = [
  `INSERT INTO users (id, uid, name, created_at) VALUES (${[user, uid, source.name, now].map(q)}) ON CONFLICT (id) DO UPDATE SET name = excluded.name;`,
  ...works.map(
    (w, i) =>
      `INSERT INTO fireworks (id, owner_id, name, recipe, created_at) VALUES (${[w.id, user, w.name, JSON.stringify(w.recipe), now + i].map(q)}) ON CONFLICT (id) DO UPDATE SET name = excluded.name, recipe = excluded.recipe;`,
  ),
  `UPDATE users SET show = ${q(JSON.stringify(show))} WHERE id = ${q(user)};`,
].join('\n');

const dir = mkdtempSync(join(tmpdir(), 'show-'));
try {
  writeFileSync(join(dir, 'show.sql'), sql);
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', flag ?? '--local', '--yes', '--file', join(dir, 'show.sql')], { stdio: ['ignore', 'ignore', 'inherit'] });
} finally {
  rmSync(dir, { recursive: true });
}
console.log(`「${source.name}」已發布：${works.length} 個煙火，${show.cues.length} 發 → /user/${user}`);
