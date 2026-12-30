import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const STONE: Look = { color: 0xd2c4aa, light: 0xffc878, power: 0.46 };
const EDGE: Look = { color: 0xeee0c4, light: 0xffd898, power: 0.72 };
const LEAD: Look = { color: 0x98a4b0, light: 0xc8d6e4, power: 0.42 };
const GOLD: Look = { color: 0xffd070, light: 0xffc850, power: 1.1, wash: 'even' };
const GLOW: Look = { color: 0xe0a050, light: 0xffb850, power: 0.85, wash: 'even' };

/** 圓頂表面。段數比 kit 的 dome 少，小圓頂很多時省三角形 */
const cap = (g: Pen, r: number, at: Vec3, look: Look, h: number, sides: number) => {
  const rows = r > 9 ? 6 : 3;
  g.lathe(Array.from({ length: rows + 1 }, (_, i): Point => [Math.cos((i / rows) * Math.PI * 0.5) * r, Math.sin((i / rows) * Math.PI * 0.5) * h]), at, look, sides);
};

/** 鄂圖曼圓頂：開一圈小窗的鼓座、鉛灰圓頂與金色頂飾 */
function dome(g: Pen, r: number, at: Vec3, o: { drum?: number; h?: number; windows?: number } = {}) {
  const drum = o.drum ?? r * 0.32;
  const h = o.h ?? r * 0.78;
  const sides = r > 12 ? 24 : r > 6 ? 16 : r > 4 ? 10 : 8;
  g.in({ at }, (s) => {
    s.cylinder(r, r, drum, [0, 0, 0], STONE, sides);
    const n = o.windows ?? 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      s.in({ at: [Math.sin(a) * r, 0, Math.cos(a) * r], turn: (a * 180) / Math.PI }, (w) => {
        w.box([(r * 3.3) / n, drum * 0.66, 0.5], [0, drum * 0.14, 0], GLOW);
      });
    }
    s.cylinder(r * 1.05, r * 1.05, drum * 0.16, [0, drum * 0.94, 0], EDGE, sides);
    cap(s, r, [0, drum * 1.08, 0], LEAD, h, sides);
    if (r > 4) {
      s.cylinder(r * 0.035, r * 0.02, r * 0.4, [0, drum + h, 0], GOLD, 5);
      if (r > 9) s.ball(r * 0.06, [0, drum + h + r * 0.14, 0], GOLD, 6);
    }
  });
}

/** 宣禮塔：細長塔身、鐘乳石托起的環形陽台、鉛灰尖錐頂 */
function minaret(g: Pen, x: number, z: number, h: number, balconies: number[], look: Look = STONE, r = 1.75) {
  g.in({ at: [x, 0, z] }, (s) => {
    s.box([r * 3, h * 0.2, r * 3], [0, 0, 0], look);
    s.cylinder(r * 1.9, r, h * 0.05, [0, h * 0.2, 0], look, 8);
    s.cylinder(r, r * 0.8, h * 0.6, [0, h * 0.2, 0], { ...look, power: 0.62 }, 10);
    for (const b of balconies) {
      s.cylinder(r * 0.95, r * 1.75, h * 0.03, [0, h * (b - 0.03), 0], EDGE, 10);
      s.cylinder(r * 1.8, r * 1.8, h * 0.017, [0, h * b, 0], EDGE, 10);
      s.lamps([[0, h * (b + 0.012), r * 2]], 0xffd080, 2.4);
    }
    s.cylinder(r * 1.05, 0.12, h * 0.19, [0, h * 0.8, 0], { ...LEAD, power: 0.6 }, 12);
    s.cylinder(0.2, 0.08, h * 0.035, [0, h * 0.985, 0], GOLD, 5);
  });
}

/** 藍色清真寺：中央大圓頂往四面層層落下半圓頂，外圍六座宣禮塔 */
function blueMosque(g: Pen) {
  // 主殿外牆：兩層拱窗與垛柱
  g.box([58, 15, 56], [0, 0, 0], STONE);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      const z = turn % 180 ? 29 : 28;
      if (turn !== 180) s.arcade(turn % 180 ? 50 : 52, 7, 1.6, 11, [0, 0.4, z + 3.4], EDGE, { open: 0.7, rise: 0.8, pointed: true });
      s.box([50, 6.6, 0.4], [0, 0.4, z + 0.4], { ...GLOW, power: 0.6 });
      s.box([53, 0.8, 5], [0, 7.4, z + 2], EDGE);
      for (let i = 0; turn !== 180 && i < 10; i++) s.extrude([[-1, 0], [1, 0], [1, 2.8], [0, 4], [-1, 2.8]], 0.4, [-23 + i * 5.1, 9.2, z + 0.2], GLOW);
      s.box([57, 0.8, 1.4], [0, 14.6, z], EDGE);
      // 第二層：半圓頂下方的平台與三座小半圓頂
      s.box([36, 7, 10], [0, 15, 20.4], STONE);
      for (let i = 0; turn !== 180 && i < 9; i++) s.box([1.8, 3.4, 0.4], [-14 + i * 3.5, 16.6, 25.5], GLOW);
      s.box([37, 0.7, 11], [0, 21.6, 20.6], EDGE);
      for (const x of turn === 180 ? [] : [-12, 0, 12]) dome(s, 5.2, [x, 21.4, x ? 18 : 20.4], { drum: 1.4, h: 3.6 });
      // 大半圓頂
      s.cylinder(12.4, 12.4, 4.4, [0, 22.4, 11.5], STONE, 24);
      for (let i = 0; turn !== 180 && i < 9; i++) {
        const a = (-72 + i * 18) * (Math.PI / 180);
        s.in({ at: [Math.sin(a) * 12.5, 23, 11.5 + Math.cos(a) * 12.5], turn: -72 + i * 18 }, (w) => w.box([1.9, 2.8, 0.4], [0, 0, 0], GLOW));
      }
      s.cylinder(12.9, 12.9, 0.7, [0, 26.6, 11.5], EDGE, 24);
      cap(s, 12.3, [0, 27.2, 11.5], LEAD, 7.4, 24);
      // 撐住大圓頂的八角塔柱
      s.cylinder(2.7, 2.7, 33, [12.8, 0, 12.8], STONE, 8);
      s.cylinder(3, 3, 0.7, [12.8, 33, 12.8], EDGE, 8);
      cap(s, 2.8, [12.8, 33.7, 12.8], LEAD, 3, 10);
      // 四角的小圓頂
      dome(s, 5.6, [21, 15, 20.5], { drum: 4.6, h: 4.4, windows: 8 });
    });
  g.box([25, 34, 25], [0, 0, 0], STONE);
  dome(g, 12.4, [0, 33.4, 0], { drum: 4.6, h: 9.4, windows: 26 });
  // 背後的中庭，圍著一圈小圓頂
  g.in({ at: [0, 0, -58] }, (s) => {
    s.box([60, 10, 52], [0, 0, 0], STONE);
    for (let i = 0; i < 9; i++) for (const x of [-27]) dome(s, 2.7, [x, 10, -23 + i * 5.8], { drum: 0.7 });
  });
  const three = [0.44, 0.585, 0.725];
  for (const x of [-31.5, 31.5]) for (const z of [29.5, -30]) minaret(g, x, z, 68, three);
  for (const x of [-32, 32]) minaret(g, x, -84, 62, [0.5, 0.69]);
  // 前面的外庭圍牆與街道
  g.box([128, 3.4, 1.6], [0, -1, 47], { ...STONE, power: 0.4 });
  for (let i = 0; i < 17; i++) g.box([1.8, 1.4, 2], [-62 + i * 7.75, 2.4, 47], EDGE);
}

/** 聖索菲亞：扁而寬的大圓頂、粗大的扶壁、粉紅灰泥牆，四座宣禮塔粗細不同 */
function hagiaSophia(g: Pen) {
  const pink: Look = { color: 0xd8a088, light: 0xffb080, power: 0.45 };
  const low: Look = { ...pink, power: 0.34 };
  g.box([74, 19, 78], [0, 0, -2], low);
  for (let i = 0; i < 11; i++) for (const y of [4, 12]) g.extrude([[-1.4, 0], [1.4, 0], [1.4, 3.4], [0, 4.8], [-1.4, 3.4]], 0.5, [-32 + i * 6.4, y, 37.2], GLOW);
  g.box([75, 1, 80], [0, 19, -2], EDGE);
  g.box([36, 40, 40], [0, 0, 0], pink);
  // 南北兩面的大拱與拱窗牆
  for (const s of [-1, 1]) {
    g.in({ at: [0, 19, s * 20.4], turn: s > 0 ? 0 : 180 }, (e) => {
      e.arcade(37, 22, 4, 1, [0, 0, 0], pink, { open: 0.8, rise: 0.88 });
      e.box([30, 19, 0.6], [0, 0, -1.2], { ...pink, color: 0xc87860, power: 0.4 });
      for (const [y, n] of [[2, 7], [9, 5]] as const) for (let i = 0; i < n; i++) e.box([2, 4.4, 0.5], [(i - (n - 1) / 2) * 3.9, y, -0.6], GLOW);
      for (const x of [-21, 21]) {
        e.box([7.6, 21, 17], [x, 0, 4], pink);
        e.in({ at: [x, 21, 4], turn: 90 }, (r) => r.gable(18, 3, 8.6, [0, 0, 0], LEAD));
        cap(e, 3, [x, 23, -3], LEAD, 3, 10);
      }
    });
    // 東西兩側的大半圓頂與小半圓頂
    g.cylinder(16, 16, 8, [s * 18, 19, 0], pink, 24);
    g.cylinder(16.4, 16.4, 0.9, [s * 18, 27, 0], EDGE, 24);
    cap(g, 15.8, [s * 18, 27.8, 0], LEAD, 10.4, 24);
    for (const z of [-13, 13]) {
      g.cylinder(7.4, 7.4, 5, [s * 26, 18, z], pink, 16);
      cap(g, 7.4, [s * 26, 23, z], LEAD, 5.6, 16);
    }
  }
  // 四十扇窗環繞的主圓頂
  g.cylinder(17.4, 17.4, 3, [0, 40, 0], pink, 32);
  g.cylinder(15.6, 15.6, 4.4, [0, 43, 0], GLOW, 40);
  for (let i = 0; i < 24; i++) g.in({ turn: i * 15 }, (s) => s.box([1.5, 4.6, 2.4], [0, 43, 15.8], pink));
  g.cylinder(17, 17, 0.7, [0, 47.4, 0], EDGE, 32);
  g.lathe([[16.6, 0], [16, 2.4], [13.6, 5.4], [9.4, 8.2], [4.6, 9.8], [0, 10.3]], [0, 48, 0], LEAD, 32);
  g.cylinder(0.5, 0.2, 5.4, [0, 58, 0], GOLD, 6);
  g.ball(0.9, [0, 60, 0], GOLD, 8);
  // 前面的陵墓與鐘形圓頂
  for (const [x, r] of [[-29, 7], [-8, 7.6], [13, 6.4]] as const) {
    g.cylinder(r * 1.04, r * 1.04, 9, [x, 0, 52], { ...STONE, power: 0.36 }, 8);
    for (let i = 0; i < 8; i++) g.in({ at: [x, 0, 52], turn: i * 45 + 22.5 }, (s) => s.box([1.6, 3.6, 0.5], [0, 3, r * 0.96], GLOW));
    cap(g, r * 0.98, [x, 9, 52], LEAD, r * 0.74, 16);
  }
  const brick: Look = { color: 0xc06a4c, light: 0xff9468, power: 0.55 };
  minaret(g, 44, 42, 60, [0.7], brick, 2.3);
  minaret(g, -44, 42, 60, [0.7], STONE, 2.9);
  minaret(g, 44, -44, 60, [0.7], STONE, 2.9);
  minaret(g, -44, -44, 60, [0.7], STONE, 2.2);
}

/** 加拉達塔：石砌圓塔、上層拱窗迴廊與高聳的圓錐頂 */
function galata(g: Pen) {
  const wall: Look = { color: 0xc4b498, light: 0xffc070, power: 0.55 };
  g.cylinder(8.6, 8, 40, [0, 0, 0], wall, 20);
  for (const y of [12, 22, 31]) {
    g.cylinder(8.7, 8.7, 0.6, [0, y, 0], EDGE, 28);
    for (let i = 0; i < 8; i++) g.in({ turn: i * 45 + y * 4 }, (s) => s.box([0.9, 2.6, 0.6], [0, y + 3, 8.1], GLOW));
  }
  g.cylinder(8.2, 9.4, 2, [0, 38.6, 0], EDGE, 28);
  g.cylinder(7.6, 7.6, 7, [0, 40.6, 0], { ...GLOW, power: 0.7 }, 20);
  for (let i = 0; i < 11; i++) g.in({ turn: (i * 360) / 11 }, (s) => s.in({ at: [0, 40.6, 8.6] }, (a) => a.arcade(5, 7, 1, 1, [0, 0, 0], wall, { open: 0.56, rise: 0.8 })));
  g.cylinder(9.8, 9.8, 0.9, [0, 47.6, 0], EDGE, 28);
  g.cylinder(7.2, 7.2, 4.6, [0, 48.4, 0], wall, 24);
  for (let i = 0; i < 12; i++) g.in({ turn: i * 30 }, (s) => s.box([1.5, 2.8, 0.5], [0, 49.2, 7.1], GLOW));
  for (let i = 0; i < 20; i++) g.in({ turn: i * 18 }, (s) => s.box([0.35, 1.4, 0.35], [0, 48.4, 9.4], EDGE));
  g.cylinder(8.3, 8.3, 0.6, [0, 53, 0], EDGE, 24);
  g.cylinder(8, 0.4, 15, [0, 53.6, 0], { color: 0x7488a4, light: 0xa8c8f0, power: 0.5 }, 24);
  g.cylinder(0.35, 0.12, 4.4, [0, 68, 0], GOLD, 5);
}

/** 博斯普魯斯大橋：兩座門形鋼塔，主纜與斜吊索掛滿變色燈 */
function bosphorus(g: Pen) {
  const steel: Look = { color: 0xd84060, light: 0xff3a5c, power: 0.7, wash: 'even' };
  const deckY = 44;
  const top = 132;
  const half = 150;
  for (const s of [-1, 1]) {
    for (const z of [-11, 11]) g.cylinder(4, 3, top, [s * half, 0, z], steel, 4);
    for (const y of [38, 82, 124]) g.box([5, 5, 22], [s * half, y, 0], steel);
    g.lamps([[s * half, top + 4, 0]], 0xff3b2a, 7, true);
    g.box([22, 8, 36], [s * half, -3, 0], { color: 0x8a8a94, light: 0xffb0c0, power: 0.3 });
  }
  g.box([half * 2 + 230, 3.2, 25], [0, deckY, 0], { color: 0x9aa0b8, light: 0x7a60ff, power: 0.62, wash: 'even' });
  g.string([-half - 110, deckY + 7, 12], [half + 110, deckY + 7, 12], 48, 0xffe2b0, 2.4);
  for (const s of [-1, 1]) for (const x of [185, 220, 252]) g.cylinder(3, 3, deckY, [s * x, 0, 0], { color: 0x8a90a4, light: 0x7a60ff, power: 0.3 }, 6);
  const colors = [0xff3a70, 0xe040ff, 0x7a58ff, 0x3aa0ff];
  for (const z of [-12, 12]) {
    const y = (x: number) => deckY + 5 + (top - deckY - 5) * (x / half) ** 2;
    const pts = Array.from({ length: 33 }, (_, i): Vec3 => [-half + (i * half) / 16, y(-half + (i * half) / 16), z]);
    g.tube(pts, 0.9, { color: 0xc8a0ff, light: 0xb060ff, power: 0.8, wash: 'even' });
    for (const s of [-1, 1]) g.bar([s * half, top, z], [s * (half + 112), deckY, z], 0.9, { color: 0xc8a0ff, light: 0xb060ff, power: 0.8, wash: 'even' });
    // 這座橋的吊索是斜的，兩兩成 V 字
    for (let i = 1; i < 32; i++) {
      const p = pts[i]!;
      for (const d of [-4.7, 4.7]) if (Math.abs(p[0]) < half - 4) g.bar(p, [p[0] + d, deckY + 2, z], 0.42, { color: 0xc090ff, light: colors[i % 4]!, power: 0.55, wash: 'even' }, 3);
    }
    if (z > 0)
      for (let i = 0; i < 65; i++) {
        const x = -half + (i * half) / 32;
        g.lamps([[x, y(x) + 1, z]], colors[Math.floor(Math.abs(i - 32) / 8) % 4]!, 5);
      }
  }
}

export default city({
  sky: { horizon: 0x2b3a6a },
  echo: 'mountains',
  build(k) {
    const ground = { color: 0x35343a };
    k.land({ from: -12.8, to: 39, ...ground });
    k.land({ from: 59.5, to: 340, ...ground });
    k.land({ from: 36, to: 62, r: 1650, ...ground }); // 海峽往北的對岸
    k.land({ from: -22, to: -11, r: 1500, ...ground }); // 金角灣深處
    k.hills({ r: 2300, height: 260, seed: 9, color: 0x2a315a });
    k.hills({ from: 34, to: 64, r: 1680, height: 170, seed: 6, color: 0x2e3a48, lights: 60 });
    // 舊城的山丘：清真寺蓋在稜線上
    k.at({ bearing: 0, r: 1085 }, (g) => g.in({ scale: [1.5, 1, 0.62] }, (s) => s.cylinder(270, 215, 30, [0, 0, 0], { color: 0x3f4a3c, light: 0xffb060, power: 0.05 }, 40)));
    k.at({ bearing: -1.5, r: 1062, y: 30, turn: 11, scale: 3.2 }, blueMosque);
    k.at({ bearing: 25, r: 1065, y: 24, turn: -16, scale: 2 }, hagiaSophia);
    k.hills({ r: 885, depth: 230, ridge: [[-60, 10], [-50, 54], [-41, 86], [-33, 104], [-28, 92], [-23, 34], [-21, 4]], rough: 0.01, color: 0x3c4038 });
    k.at({ bearing: -32, r: 1100, y: 92, turn: 0, scale: 2.3 }, galata);
    k.at({ bearing: 49.2, r: 985, turn: -4 }, bosphorus);
    k.hills({ r: 885, depth: 260, ridge: [[60, 4], [64, 60], [71, 104], [80, 84], [88, 108], [96, 60], [102, 4]], rough: 0.02, color: 0x38443c });

    // 山坡上一階一階的紅瓦房子，越往上越高
    const colors = [0xd8b088, 0xc88a68, 0xe0c8a8, 0xc8a0a0, 0xb87058, 0xd8c890];
    const slope = (from: number, to: number, rows: number, count: number, height: (b: number, t: number) => number, depth: number, skip?: Point, power = 0.17, inset = 0) => {
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < count; i++) {
          const b = from + ((to - from) * (i + 0.5 + (j % 2) * 0.5 + (k.random() - 0.5) * 0.4)) / count;
          const t = j / rows;
          if (b > to - inset * j) continue; // 山坡盡頭一階一階往內收
          if (skip && b > skip[0] && b < skip[1] && t > 0.55) continue;
          const w = 17 + k.random() * 9;
          const h = 15 + k.random() * 12;
          k.at({ bearing: b, r: 893 + depth * t + k.random() * 14, y: height(b, t), turn: (k.random() - 0.5) * 24 }, (g) => {
            g.box([w, h + 14, 16], [0, -14, 0], { color: colors[Math.floor(k.random() * colors.length)]!, light: 0xffa860, power, windows: { color: 0xffcb80, on: 0.42, size: [4.8, 5.4], power: 0.8 } });
            g.cylinder(w * 0.76, w * 0.16, 5.4, [0, h, 0], { color: 0x9a4a34, light: 0xff8a58, power: 0.1, wash: 'even' }, 4);
          });
        }
    };
    const ridge = (points: Point[]) => (b: number, t: number) => {
      const i = Math.max(1, points.findIndex((p) => p[0] >= b));
      const [p, q] = [points[i - 1]!, points[i] ?? points.at(-1)!];
      return 3 + (p[1] + ((q[1] - p[1]) * (b - p[0])) / Math.max(0.1, q[0] - p[0])) * t ** 0.85;
    };
    slope(-57, -23, 5, 24, ridge([[-60, 8], [-50, 52], [-41, 84], [-33, 100], [-28, 88], [-23, 34], [-21, 4]]), 220, [-34.4, -29.6]);
    slope(61.5, 95, 4, 24, ridge([[60, 4], [64, 54], [71, 98], [80, 80], [88, 102], [96, 56]]), 230, undefined, 0.3, 3.4);
    k.trees({ from: 63, to: 95, count: 26, r: [900, 1020], y: 24, kind: 'cypress', size: [30, 46], color: 0x2e5240, light: 0xffb860, power: 0.12 });
    slope(-12, 38, 2, 34, (_, t) => 4 + t * 22, 60);
    k.blocks({ from: -100, to: -56, count: 34, r: [900, 1080], height: [22, 52], width: [22, 36], colors, light: 0xffa860, power: 0.13, roof: 'hip', roofColor: 0x8a4632, windows: { color: 0xffcb80, on: 0.42, size: [5, 5.6] } });
    k.blocks({ from: 14, to: 40, count: 18, r: [1190, 1330], height: [26, 60], width: [22, 38], colors, light: 0xffa860, power: 0.1, roof: 'hip', roofColor: 0x8a4632, clear: [[18, 32]] });
    // 新城的商業高樓在金角灣對岸後方
    k.blocks({ from: -66, to: -40, count: 14, r: [1500, 1700], height: [120, 270], width: [30, 46], bias: 1.2, windows: { color: 0xe4ecff, on: 0.45, power: 0.6 }, beacon: true });
    k.blocks({ from: -21, to: -12, count: 9, r: [1510, 1600], height: [30, 60], width: [26, 40], colors, light: 0xffa860, power: 0.12, roof: 'hip', roofColor: 0x8a4632, clear: [[-19, -15]] });
    k.blocks({ from: 100, to: 260, count: 54, height: [18, 48], width: [22, 40], colors, light: 0xffa860, power: 0.1, roof: 'hip', roofColor: 0x8a4632 });
    // 遠方天際線上較小的清真寺
    for (const [b, r, y, s] of [[-17, 1530, 5, 1.7], [77, 1130, 84, 0.95], [-74, 1100, 5, 1.25]] as const)
      k.at({ bearing: b, r, y, scale: s }, (g) => {
        g.box([34, 16, 34], [0, 0, 0], STONE);
        for (let i = 0; i < 6; i++) g.box([2, 6, 0.5], [-13.5 + i * 5.4, 5, 17.2], GLOW);
        for (const [x, z] of [[0, 10], [10, 0], [-10, 0]] as const) dome(g, 8, [x, 16, z], { drum: 2, h: 5 });
        dome(g, 11, [0, 20, 0], { drum: 5, windows: 16 });
        for (const x of [-20, 20]) minaret(g, x, 0, 56, [0.62]);
      });
    // 金角灣口的加拉達大橋，低矮
    k.at({ bearing: -17, r: 905 }, (g) => {
      g.box([160, 3, 18], [0, 13, 0], { color: 0x9a9080, light: 0xffc070, power: 0.4, wash: 'even' });
      for (let i = 0; i < 9; i++) g.box([12, 8, 14], [-70 + i * 17.5, 4, 0], GLOW);
      g.string([-80, 20, 9], [80, 20, 9], 22, 0xffd090, 3);
    });
    k.trees({ from: -11, to: 12, count: 30, r: [935, 960], y: 26, size: [12, 20], color: 0x33543c, light: 0xffb860, power: 0.12 });
    k.trees({ from: 15, to: 34, count: 16, r: [958, 975], y: 22, size: [12, 18], color: 0x33543c, light: 0xffb860, power: 0.12 });
    k.trees({ from: -56, to: -24, count: 18, r: [886, 1010], y: 14, kind: 'cypress', size: [18, 30], color: 0x2a4a38 });
    k.trees({ from: 100, to: 260, count: 8 });
    k.quay({ from: -12.5, to: 38.5 });
    k.quay({ from: 60, to: 339 });
    // 往返海峽的渡輪
    for (const [b, r, t, s] of [[13, 760, 14, 1], [-24, 720, -28, 0.9], [42, 740, 30, 1], [-52, 770, 8, 0.9]] as const)
      k.at({ bearing: b, r, turn: t, scale: s }, (g) => {
        g.extrude([[-31, 5], [-27, 0], [27, 0], [32, 6]], 10, [0, 0, 0], { color: 0xe8ecf4, light: 0xffe8c8, power: 0.4 });
        g.box([48, 4.4, 9], [0, 5, 0], { color: 0xe8ecf4, light: 0xffe0a8, power: 0.3, windows: { color: 0xffe0a0, on: 0.95, size: [3.4, 4], power: 0.9 } });
        g.box([32, 3.6, 8], [-1, 9.4, 0], { color: 0xe8ecf4, light: 0xffe0a8, power: 0.3, windows: { color: 0xffe0a0, on: 0.95, size: [3.4, 4], power: 0.9 } });
        g.cylinder(1.8, 1.6, 6, [-3, 13, 0], { color: 0xd8b040, light: 0xffc850, power: 0.5 }, 8);
      });
  },
});
