// 2026 → 2027 跨年秀。零點固定在第 60 秒：23:59:00 按下播放，「7」就在 00:00:00 綻放
const M = 60, G = 0xffc21f, W = 0xf2f4ff, R = 0xff2a1f, P = 0xff4d8d, B = 0x2f62ff, C = 0x1fc7d9, O = 0xe8963c, V = 0xa044ff, E = 0x2fe06a;
const L = (o) => ({ shape: 'sphere', count: 160, radius: 45, life: 2, fall: 0.5, trail: 0.35, size: 1, glitter: 0, strobe: 0, split: false, delay: 0, tilt: 0, colors: [R, G], ...o });
const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 25 }, (_, i) => { const t = (a + (b - a) * i / 24) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
// 每個字畫在 0–1 的方格裡，y 向下
const GLYPH = { 0: arc(.5, .5, .5, .5, -90, 270), 1: [[.2, .2], [.55, 0], [.55, 1]], 2: [...arc(.5, .29, .47, .29, -170, 35), [0, 1], [1, 1]], 3: [...arc(.45, .26, .45, .26, -160, 90), ...arc(.45, .75, .52, .25, -90, 160)], 6: [[.8, 0], ...arc(.5, .68, .5, .32, 200, 560)], 7: [[0, 0], [1, 0], [.35, 1]] };
const glyph = (d, x, y, w, h) => { const p = GLYPH[d].map(([a, b]) => [x + a * w, y + b * h]); const len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])); const all = len.reduce((a, b) => a + b); const out = []; for (let i = 0; i < 80; i++) { let t = all * i / 79, s = 0; while (s < len.length - 1 && t > len[s]) t -= len[s++]; const k = Math.min(1, t / len[s]); out.push(Math.round(p[s][0] + (p[s + 1][0] - p[s][0]) * k), Math.round(p[s][1] + (p[s + 1][1] - p[s][1]) * k)); } return out; };
const year = (d, slot, o) => L({ shape: 'draw', count: 150, radius: 100, fall: 0, trail: 0.05, size: 1.5, points: glyph(d, 1 + slot * 26, 33, 20, 34), ...o });
const count = (d, delay, colors) => L({ shape: 'draw', count: 130, radius: 36, fall: 0, life: 1.1, trail: 0.05, size: 1.5, delay, points: glyph(d, 22, 5, 56, 90), colors });
const r = (height, tail, ...layers) => ({ v: 1, height, tail, layers });
const works = {
  '倒數三二一': r(205, W, count(3, 0, [W, C]), count(2, 1, [W, G]), count(1, 2, [W, R])),
  '年份 202': r(112, G, year(2, 0, { life: 4.6, colors: [W, G] }), year(0, 1, { life: 4.6, colors: [W, G] }), year(2, 2, { life: 4.6, colors: [W, G] })),
  '舊年的 6': r(112, O, year(6, 3, { life: 3, colors: [C, B] })),
  '新年的 7': r(112, R, year(7, 3, { life: 4.6, size: 1.9, colors: [G, R] })),
  '秒針': r(95, W, L({ count: 60, radius: 24, life: 0.9, trail: 0.2, size: 1.3, colors: [W, G] })),
  '金色垂柳': r(175, O, L({ count: 150, radius: 62, life: 4.4, fall: 0.85, trail: 1.3, size: 0.8, glitter: 0.35, colors: [G, O] })),
  '新年牡丹': r(140, G, L({ count: 210, radius: 54, life: 2.2, colors: [R, P] }), L({ count: 60, radius: 24, trail: 0.15, colors: [G, W] })),
  '港灣藍環': r(150, C, L({ count: 130, radius: 26, trail: 0.1, colors: [B, C] }), L({ shape: 'ring', count: 90, radius: 58, tilt: 24, trail: 0.45, colors: [W, V] })),
  '湖面金扇': r(62, G, L({ shape: 'fountain', count: 28, radius: 62, life: 2.4, fall: 0.9, trail: 1, size: 1.9, glitter: 0.7, colors: [G, O] })),
  '白雪閃光': r(190, E, L({ count: 190, radius: 60, life: 3.4, fall: 0.35, trail: 0.05, strobe: 1, size: 1.1, colors: [E, W] })),
};
const names = Object.keys(works); const [N321, N202, N6, N7, tick, willow, peony, ring, fan, snow] = names.map((_, i) => i);
const cues = []; const at = (t, i, x, z = 0) => cues.push([Math.round((t - 1.1 - works[names[i]].height / 95) * 1000), i, x, z]); // t = 綻放的秒數
const pair = (t, i, x, z) => { at(t, i, -x, z); at(t, i, x, z); };
// 一、告別：安靜，一次只看一件事
at(4, N202, 0); at(4, N6, 0); at(10, willow, 0, -60); at(14, ring, -110, -30); at(17, ring, 110, -30); pair(21, willow, 150, -60);
at(26, peony, -70); at(28, peony, 70); at(30, peony, 0, -60); pair(33, ring, 170, -40); pair(36, fan, 90, 20); pair(38, fan, 190, 0); at(41, snow, 0, -80); pair(43.5, willow, 190, -80);
// 二、倒數：每秒一對，從兩側往中間收
for (let n = 10; n >= 4; n--) pair(M - n, tick, 40 + (n - 4) * 34, 20);
at(M - 3, N321, 0); at(M - 3, N202, 0); at(M - 3, N6, 0);
// 三、零點：6 變成 7，兩側金扇托住年份，中間留白讓人讀字
at(M, N202, 0); at(M, N7, 0); [130, 185, 240].forEach((x, i) => pair(M + i * 0.25, fan, x, 10)); pair(M + 0.1, willow, 220, -80); pair(M + 1.6, peony, 230, -40); pair(M + 2.6, snow, 215, -90);
// 四、慶祝：滿場、左右來回掃，再一層高一層低往中間收
[0, 95, 190].forEach((x, i) => (x ? pair(M + 5 + i * 0.3, peony, x, -40) : at(M + 5, peony, 0, -40))); [50, 145, 240].forEach((x, i) => { pair(M + 5.6 + i * 0.3, fan, x, 20); pair(M + 6.4 + i * 0.3, snow, x, -100); });
for (let k = 0; k < 11; k++) at(M + 9 + k * 0.24, fan, (k - 5) * 48, 30);
for (let k = 0; k < 11; k++) { at(M + 12 + k * 0.24, k % 2 ? ring : peony, (5 - k) * 46, -40); at(M + 12.3 + k * 0.24, fan, (5 - k) * 46, 30); }
for (let k = 0; k < 7; k++) { pair(M + 16 + k * 0.65, k % 2 ? peony : ring, 230 - k * 34, -50); pair(M + 16.3 + k * 0.65, fan, 240 - k * 34, 20); }
pair(M + 21, willow, 70, -90); pair(M + 21.3, willow, 210, -90);
// 五、許願：慢下來，讓夜空暗一次
at(M + 24, snow, 0, -80); pair(M + 28, willow, 120, -80); at(M + 32, ring, 0, -30); pair(M + 35, snow, 160, -90);
// 六、終場：越來越密，最後兩排金柳蓋滿湖面
for (let k = 0; k < 22; k++) { const s = k % 2 ? 1 : -1; at(M + 40 + k * 0.42 - k * k * 0.004, [peony, ring, fan, snow][k % 4], s * (30 + (k * 67) % 210), -20 - (k * 31) % 80); }
for (let k = 0; k < 26; k++) at(M + 47.5 + k * 0.16, [peony, fan, snow, ring, fan][k % 5], ((k * 7) % 26 - 12.5) * 19, 30 - ((k * 37) % 120));
[-220, -110, 0, 110, 220].forEach((x) => at(M + 53, willow, x, -50)); [-165, -55, 55, 165].forEach((x) => { at(M + 53.3, fan, x, 30); at(M + 54.2, willow, x, -80); });
cues.sort((a, b) => a[0] - b[0]);

export default { name: '2026-2027', title: '2026 → 2027 跨年', place: 'taipei', weather: 'clear', fireworks: works, cues };
