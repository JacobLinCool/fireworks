// 介面標題字型：只保留標題與品牌會用到的字，讓中文字型小到可以預先載入。
// 需要 uv（https://docs.astral.sh/uv/）。改動標題文字後重新執行 pnpm font。
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOURCE = 'https://github.com/google/fonts/raw/main/ofl/delagothicone/DelaGothicOne-Regular.ttf';
// 簡體中文與韓文的標題使用系統字型（見 app.css），不必放進來
const SKIP = ['index.ts', 'zh-CN.ts', 'ko.ts'];
const dicts = await Promise.all(
  readdirSync('src/locales').filter((f) => !SKIP.includes(f)).map(async (f) => (await import(`../src/locales/${f}`)).default),
);
// 標題的鍵都以 h. 開頭。拉丁字母整組保留，標題改字時通常不必重新產生
const headings = dicts.flatMap((d) => Object.entries(d).filter(([k]) => k.startsWith('h.')).map(([, v]) => v)).join('');
const latin = Array.from({ length: 0x17f - 0x20 }, (_, i) => String.fromCodePoint(0x20 + i)).join('') + '’“”«»–—…';
const chars = [...new Set((headings + latin).match(/[^\p{C}]/gu))].sort().join('');

const dir = mkdtempSync(join(tmpdir(), 'font-'));
const ttf = join(dir, 'font.ttf');
writeFileSync(ttf, Buffer.from(await (await fetch(SOURCE)).arrayBuffer()));
execFileSync('uvx', ['--from', 'fonttools[woff]', 'pyftsubset', ttf, `--text=${chars}`, '--flavor=woff2', '--output-file=public/display.woff2'], {
  stdio: 'inherit',
});
console.log(`${[...chars].length} 字，${(readFileSync('public/display.woff2').length / 1024).toFixed(1)} KB`);
