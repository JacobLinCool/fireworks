import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAINBOW = [0xff3048, 0xff8a28, 0xffe038, 0x48e860, 0x38c8ff, 0x5068ff, 0xb050ff];
const HALF = 200;

/** 橋面的高度：兩端貼近水面，中央高高拱起 */
const deck = (x: number) => 12 + 92 * (1 - (x / HALF) ** 2) ** 0.92;

/** 西瀛虹橋：一道長拱，下面由兩座橘紅色橋墩撐起三個圓拱，夜裡亮成彩虹 */
function rainbowBridge(g: Pen) {
  const n = 48;
  const xs = Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 * HALF - HALF);
  const piers = [-62, 118];
  const steel: Look = { color: 0x3a78c8, light: 0x4aa0ff, power: 0.6, wash: 'even' };
  // 七色燈帶沿著橋側一層層疊起來
  RAINBOW.forEach((c, i) => {
    for (const z of [-11, 11]) g.tube(xs.map((x): Vec3 => [x, deck(x) + 9 - i * 2.7, z * (1 + i * 0.012)]), 1.25, { color: c, light: c, power: 1.05, wash: 'even' }, { sides: 4 });
  });
  g.extrude([...xs.map((x): Point => [x, deck(x) - 4]), ...xs.map((x): Point => [x, deck(x) - 1]).reverse()], 21, [0, 0, 0], { color: 0xd8e8f4, light: 0xa8d0ff, power: 0.4, wash: 'even' });
  for (let i = 0; i <= n; i++) for (const z of [-11, 11]) g.bar([xs[i]!, deck(xs[i]!) - 8, z], [xs[i]!, deck(xs[i]!) + 9, z], 0.45, steel, 3);
  g.lamps(xs.filter((_, i) => i % 2 === 0).map((x): Vec3 => [x, deck(x) + 14, 11]), 0xfff4e0, 2.6);
  // 下層的三個拱與之間的三角桁架，顏色由左到右漸變
  const spans: [number, number, number][] = [[-186, piers[0]!, 8], [piers[0]!, piers[1]!, 10], [piers[1]!, 192, 6]];
  spans.forEach(([a, b, parts], si) => {
    const low = (t: number) => {
      const x = a + (b - a) * t;
      // 拱底從橋墩腳升起，最高處貼近橋面
      const foot = si === 0 ? 8 + t * 14 : si === 1 ? 22 : 22 - t * 14;
      const peak = deck((a + b) / 2) - (si === 1 ? 17 : 15);
      return Math.min(deck(x) - 10, foot + (peak - foot) * Math.sin(t * Math.PI) ** 0.78);
    };
    const m = parts * 2;
    for (const z of [-10, 10]) {
      for (let i = 0; i < m; i++) {
        const [t, u] = [i / m, (i + 1) / m];
        const [x, y] = [a + (b - a) * t, a + (b - a) * u];
        const c = RAINBOW[Math.min(6, Math.floor(((x + HALF) / (2 * HALF)) * 7))]!;
        const look: Look = { color: c, light: c, power: 0.75, wash: 'even' };
        g.bar([x, low(t), z], [y, low(u), z], 2, look);
        if (i) g.bar([x, low(t), z], [x, deck(x) - 8, z], 0.8, look, 3);
        if (deck(x) - low(t) > 16) g.bar([x, deck(x) - 8, z], [y, low(u), z], 0.7, look, 3);
      }
    }
    for (let i = 1; i < m; i += 2) g.bar([a + ((b - a) * i) / m, low(i / m), -10], [a + ((b - a) * i) / m, low(i / m), 10], 0.8, steel, 3);
  });
  const orange: Look = { color: 0xe85830, light: 0xff7038, power: 0.75 };
  for (const x of piers) { g.cylinder(11, 13, deck(x) - 8, [x, 0, 0], orange, 4); g.box([24, 5, 34], [x, -1, 0], { color: 0xa8a49c, light: 0xff9a60, power: 0.35 }); }
  for (const s of [-1, 1]) g.extrude([[s * 176, -2], [s * 232, -2], [s * 232, 8], [s * 200, 12], [s * 184, 22]], 24, [0, 0, 0], { color: 0xc8ccd0, light: 0x80b8ff, power: 0.45 });
}

/** 澎湖跨海大橋：橋頭的白色半圓拱門，後面是貼著海面的長橋 */
function crossSea(g: Pen) {
  const white: Look = { color: 0xf4f2ec, light: 0xffecd0, power: 0.7 };
  const conc: Look = { color: 0xa8acb0, light: 0xffd8a8, power: 0.32, wash: 'even' };
  const arch = (k: number, thick: number) => Array.from({ length: 25 }, (_, i): Point => { const a = (i / 24) * Math.PI; const r = 60 + thick * (0.5 + 0.7 * Math.abs(Math.cos(a))); return [Math.cos(a) * (k ? r : 60) * 1.06, Math.sin(a) * (k ? r : 60)]; });
  g.extrude([...arch(0, 9), ...arch(1, 9).reverse()], 9, [0, 6, 6], white);
  for (const s of [-1, 1]) { g.box([38, 21, 20], [s * 84, 0, 6], { color: 0xb0a89c, light: 0xffd8a8, power: 0.42 }); g.box([42, 3, 24], [s * 84, 21, 6], white); }
  // 穿過拱門的引道，接上往後延伸的橋身，一孔接一孔
  g.in({ turn: 90 }, (s) => s.extrude([[-78, 1], [20, 1], [20, 19], [-14, 19], [-78, 3]], 48, [0, 0, 0], conc));
  for (let i = 0; i < 15; i++) {
    const z = -20 - i * 60;
    g.box([48, 5, 58.5], [0, 14, z - 30], conc);
    for (const x of [-17, 17]) g.box([7, 16, 7], [x, -2, z], conc);
    g.box([48, 3, 6], [0, 11.5, z], conc);
    for (const x of [-23, 23]) { g.box([1.4, 4, 58], [x, 19, z - 30], white); g.lamps([[x, 32, z - 20]], 0xffd090, 5); g.bar([x, 19, z - 20], [x, 32, z - 20], 0.6, conc, 3); }
  }
}

/** 玄武岩石柱：一根根六角柱排成直立的岩壁，頂上是平的，像桶盤嶼那樣的方山。前排的柱子崩落得高低不齊 */
function basalt(g: Pen) {
  const tones: Look[] = [
    { color: 0x78706a, light: 0xffcc98, power: 0.28 },
    { color: 0x8c8278, light: 0xffd0a0, power: 0.32 },
    { color: 0x5e5a58, light: 0xffc090, power: 0.22 },
  ];
  const size = 4.7;
  for (let row = 0; row < 5; row++)
    for (let i = -20; i <= 20; i++) {
      const x = (i + (row % 2) * 0.5) * size * 1.74;
      const z = -row * size * 1.5;
      const t = x / 165;
      const edge = Math.min(1, Math.max(0, (1.02 - Math.abs(t + 0.02)) * 5)) ** 0.7;
      // 後三排是完整的岩壁，前兩排只剩零星的斷柱
      const wall = (86 + 7 * Math.sin(t * 2.6) + 4 * Math.sin(i * 0.33)) * edge;
      const broken = Math.sin(i * 0.52 + row * 0.7) + 0.5 * Math.sin(i * 1.3);
      const h = row > 1 ? wall - (row === 2 ? g.random() * 9 : 0) : broken > 0.35 - row * 0.5 ? wall * (0.2 + row * 0.3 + g.random() * 0.14) : 0;
      if (h < 7) continue;
      g.cylinder(size * 1.02, size * 0.96, h, [x, -3, z], tones[(i * i + row + (g.random() < 0.3 ? 1 : 0)) % 3]!, 6);
      // 岩頂蓋著薄薄的草土
      if (row > 2 && h > 40) g.cylinder(size * 1.1, size, 3, [x, h - 3, z], { color: 0x506a44, light: 0xb8c880, power: 0.14, wash: 'even' }, 6);
    }
  // 崩落在海邊的柱頭
  for (let i = 0; i < 40; i++) g.cylinder(size * 0.9, size * 0.9, 3 + g.random() * 8, [(g.random() - 0.5) * 330, -2, 8 + g.random() * 30], tones[2], 6);
}

/** 雙心石滬：玄武岩與珊瑚礁砌成的兩個相連心形，低低露出水面 */
function twinHearts(g: Pen) {
  const heart = (k: number, dx: number, dz: number): Vec3[] =>
    Array.from({ length: 40 }, (_, i): Vec3 => {
      const a = (i / 40) * Math.PI * 2;
      return [dx + 16 * Math.sin(a) ** 3 * k, 1.5, dz - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k];
    });
  const stone: Look = { color: 0xa8b0b0, light: 0x68d8f0, power: 0.75, wash: 'even' };
  for (const h of [heart(3.9, 0, -58), heart(3, 6, 46)]) {
    g.tube(h, 3, stone, { closed: true });
    g.lamps(h.filter((_, i) => i % 4 === 0).map(([x, , z]) => [x, 5, z] as const), 0x70e0ff, 2.4);
  }
  // 往外伸出的導魚石堤
  g.tube([[54, 1.5, -86], [84, 1.5, -70], [112, 1.5, -34]], 2.6, stone, { smooth: true });
}

function boat(g: Pen) {
  g.extrude([[-17, 6], [21, 10], [15, 0], [-14, 0]], 9, [0, 0, 0], { color: 0xf0f4f8, light: 0xd8f0ff, power: 0.45, wash: 'even' });
  g.box([10, 9, 7], [-6, 6, 0], { color: 0xf4f4f0, light: 0xffe8c0, power: 0.7 });
  g.box([36, 1.4, 9.4], [2, 6, 0], { color: 0x3888d0, light: 0x50a8ff, power: 0.7, wash: 'even' });
  g.bar([4, 8, 0], [4, 21, 0], 0.6, { color: 0xd8d8d8, light: 0xffffff, power: 0.4 });
  // 集魚燈
  g.string([-14, 18, 0], [17, 16, 0], 9, 0xe8fff4, 2.8);
}

export default city({
  sky: { horizon: 0x26466e },
  echo: 'open',
  build(k) {
    // 澎湖沒有高山，只有低平的方山島，海面到處都看得到
    const land = { color: 0x3c4438 };
    k.land({ from: 37, to: 118, ...land });
    k.land({ from: 118, to: 246, ...land });
    k.land({ from: 246, to: 330, r: (b) => (b > 322 ? 1000 + (b - 322) * 60 : 1000), ...land });
    k.hills({ r: 2300, ridge: [[-36, 2], [-30, 42], [-14, 46], [-8, 38], [-4, 2]], seed: 3, color: 0x2a4460, lights: 16 });
    k.hills({ r: 2150, ridge: [[2, 2], [6, 36], [18, 44], [30, 40], [44, 36], [50, 2]], seed: 8, color: 0x2a4460, lights: 40 });
    k.at({ bearing: -1, r: 965, turn: 5, scale: 1.12 }, rainbowBridge);
    // 虹橋兩端接著的防波堤
    k.at({ bearing: -1, r: 965, turn: 5 }, (g) => {
      for (const s of [-1, 1]) { g.box([170, 8, 20], [s * 340, -1, 0], { color: 0x8c8c88, light: 0xffd8a8, power: 0.2, wash: 'even' }); g.string([s * 270, 16, 0], [s * 420, 16, 0], 7, 0xffd090, 4.5); }
    });
    k.at({ bearing: 34, r: 960, turn: 24, scale: 1.12 }, crossSea);
    k.at({ bearing: 34, r: 938 }, (g) => g.lathe([[150, -3], [138, 3], [100, 6], [0, 6]], [0, 0, 20], { color: 0x5a5848, light: 0xffd8a0, power: 0.12, wash: 'even' }, 26));
    k.at({ bearing: -34, r: 965, turn: 4, scale: 1.1 }, basalt);
    k.at({ bearing: -20, r: 690, turn: -6 }, (g) => g.in({ scale: [1.3, 1, 1.75] }, twinHearts));
    for (const [b, r, t] of [[-44, 760, 20], [-52, 830, -14], [17, 700, 10], [27, 640, -20], [58, 800, 12], [-68, 780, 24]] as const) k.at({ bearing: b, r, turn: t }, boat);
    // 漁村：平頂或矮斜頂的石屋，牆是咾咕石的灰白色
    const village = { height: [9, 24] as const, width: [18, 34] as const, colors: [0xc8c0b0, 0xa8a49c, 0x8fa0a8, 0xb89880], windows: { color: 0xffd098, on: 0.5 }, light: 0xffd0a0, power: 0.1 };
    k.blocks({ from: 42, to: 118, count: 90, r: [890, 1130], ...village });
    k.blocks({ from: 246, to: 316, count: 80, r: [1020, 1240], ...village });
    k.blocks({ from: 118, to: 246, count: 60, ...village });
    k.at({ bearing: -58, r: 1040, y: 5 }, (g) => { // 觀音亭：一座小廟，橘紅瓦頂
      g.box([70, 20, 30], [0, 0, 0], { color: 0xa83828, light: 0xff9a50, power: 0.6, windows: { color: 0xffd080, on: 0.9, size: [8, 14] } });
      g.eaves(92, 16, 48, [0, 20, 0], { color: 0xd88030, light: 0xffa040, power: 0.5, wash: 'even' }, { ridge: 0.8, lift: 6 });
    });
    k.at({ bearing: 64, r: 960, y: 5 }, (g) => { // 風力發電機
      for (const x of [-190, -60, 70, 200]) { g.cylinder(3, 1.8, 86, [x, 0, -40], { color: 0xf0f4f8, light: 0xd0e8ff, power: 0.4 }, 8); for (let i = 0; i < 3; i++) { const a = i * 2.094 + x; g.bar([x, 86, -36], [x + Math.cos(a) * 34, 86 + Math.sin(a) * 34, -36], 1.3, { color: 0xf0f4f8, light: 0xd0e8ff, power: 0.35, wash: 'even' }); } g.lamps([[x, 90, -36]], 0xff3b2a, 5, true); }
    });
    k.trees({ from: 40, to: 118, count: 70, size: [9, 18], kind: 'pine', color: 0x2f5444 });
    k.trees({ from: 246, to: 316, count: 60, r: [1015, 1060], size: [10, 20], kind: 'pine', color: 0x2f5444 });
    k.trees({ from: 118, to: 246, count: 50 });
    k.quay({ from: 38, to: 245 });
    k.quay({ from: 247, to: 320, r: 1002, step: 2.4 });
  },
});
