// 介面標題字型：只保留標題與品牌會用到的字，讓中文字型小到可以預先載入。
// 需要 uv（https://docs.astral.sh/uv/）。改動標題文字後重新執行 pnpm font。
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOURCE = 'https://github.com/google/fonts/raw/main/ofl/delagothicone/DelaGothicOne-Regular.ttf';
const svelte = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.svelte'));
const text = svelte
  .map((f) => readFileSync(join('src', f), 'utf8'))
  .flatMap((s) => [...s.matchAll(/<h[12][^>]*>([\s\S]*?)<\/h[12]>|title="([^"]+)"|class="logo"[^>]*>([^<]+)/g)].map((m) => m.slice(1).join('')))
  .join('');
const chars = [...new Set(text.match(/[\p{Script=Han}，。？！「」]/gu))].sort().join('') + '0123456789';

const dir = mkdtempSync(join(tmpdir(), 'font-'));
const ttf = join(dir, 'font.ttf');
writeFileSync(ttf, Buffer.from(await (await fetch(SOURCE)).arrayBuffer()));
execFileSync('uvx', ['--from', 'fonttools[woff]', 'pyftsubset', ttf, `--text=${chars}`, '--flavor=woff2', '--output-file=public/display.woff2'], {
  stdio: 'inherit',
});
console.log(`${[...chars].length} 字，${(readFileSync('public/display.woff2').length / 1024).toFixed(1)} KB：${chars}`);
