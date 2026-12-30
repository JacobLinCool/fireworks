import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const WALL: Look = { color: 0xdcae68, light: 0xffb868, power: 0.36 };
const BRICK: Look = { color: 0xa03c26, light: 0xff7448, power: 0.42 };
const TRIM: Look = { color: 0xf0cf8a, light: 0xffd49a, power: 0.52, wash: 'even' };
const COPPER: Look = { color: 0x6f9c88, light: 0xb4e6d0, power: 0.34 };
const RIB: Look = { color: 0x9cc8b4, light: 0xd4ffe8, power: 0.55, wash: 'even' };
const GLASS: Look = { color: 0x9a8a58, light: 0xffe2a0, power: 0.5, wash: 'even' };
const DARK: Look = { color: 0x3a2a20 };
const CLOCK: Look = { color: 0xffffff, light: 0xfff4d8, power: 1.2, wash: 'even' };

const arch = (cx: number, base: number, half: number, spring: number, n = 14): Point[] => [
  [cx - half, base],
  [cx + half, base],
  ...Array.from({ length: n + 1 }, (_, i): Point => [cx + Math.cos((i / n) * Math.PI) * half, spring + Math.sin((i / n) * Math.PI) * half]),
];

/** 有肋條的銅綠圓頂，頂端是燈籠亭與尖桿 */
function copperDome(g: Pen, r: number, h: number, at: Vec3, spike: number) {
  const curve = Array.from({ length: 9 }, (_, i): Point => [r * Math.cos((i / 8) * 1.42) ** 0.82, h * Math.sin((i / 8) * 1.42)]);
  g.in({ at }, (s) => {
    s.lathe(curve, [0, 0, 0], COPPER, 32);
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * Math.PI * 2;
      s.tube(curve.map(([q, y]): Vec3 => [Math.cos(a) * q * 1.01, y, Math.sin(a) * q * 1.01]), r * 0.018, RIB, { sides: 3 });
    }
    const top = curve.at(-1)!;
    s.cylinder(top[0] * 1.15, top[0], h * 0.08, [0, top[1] - 1, 0], RIB, 12);
    s.cylinder(top[0] * 0.62, top[0] * 0.62, h * 0.18, [0, top[1], 0], { ...GLASS, power: 0.7 }, 10);
    s.dome(top[0] * 0.8, [0, top[1] + h * 0.18, 0], COPPER, h * 0.13, 12);
    s.cylinder(r * 0.03, r * 0.012, spike, [0, top[1] + h * 0.3, 0], RIB, 5);
    s.ball(r * 0.05, [0, top[1] + h * 0.3 + spike * 0.4, 0], TRIM, 6);
  });
}

function clock(g: Pen, r: number, at: Vec3) {
  g.in({ at, lean: 90 }, (s) => {
    s.cylinder(r * 1.25, r * 1.25, 1, [0, 0, 0], { ...TRIM, power: 0.4 }, 24);
    s.cylinder(r, r, 1, [0, 1, 0], CLOCK, 24);
  });
  g.bar([at[0], at[1], at[2] + 2.6], [at[0], at[1] + r * 0.8, at[2] + 2.6], r * 0.06, DARK);
  g.bar([at[0], at[1], at[2] + 2.6], [at[0] + r * 0.5, at[1] - r * 0.25, at[2] + 2.6], r * 0.07, DARK);
}

/** 弗林德斯街車站的轉角入口：巨大拱門、三角山牆、時鐘與中央圓頂 */
function corner(g: Pen) {
  // 中央的大拱
  g.extrude([[-52, 0], [52, 0], [52, 120], [-52, 120]], 14, [0, 0, 44], WALL, [arch(0, 0.1, 26, 30, 18)]);
  g.box([100, 118, 40], [0, 0, 16], DARK);
  g.extrude(arch(0, 26, 25, 30, 18), 1, [0, 0, 41], GLASS);
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    g.bar([0, 30, 43], [Math.cos(a) * 26, 30 + Math.sin(a) * 26, 43], 0.7, DARK);
  }
  g.tube(Array.from({ length: 13 }, (_, i): Vec3 => [Math.cos((i / 12) * Math.PI) * 14, 30 + Math.sin((i / 12) * Math.PI) * 14, 43]), 0.6, DARK);
  g.box([52, 24, 1], [0, 0, 39], { color: 0x4d5a40, light: 0xffe0a0, power: 0.5, wash: 'down' });
  g.box([54, 3, 9], [0, 24, 48], { color: 0x2f6a4c, light: 0x5cd08c, power: 0.6, wash: 'even' });
  for (const r of [28.5, 33]) g.tube(Array.from({ length: 19 }, (_, i): Vec3 => [Math.cos((i / 18) * Math.PI) * r, 30 + Math.sin((i / 18) * Math.PI) * r, 51.5]), 1.3, TRIM);
  for (const s of [-1, 1]) {
    // 兩側圓角的墩柱
    g.cylinder(8, 8, 112, [s * 46, 0, 48], { ...WALL, power: 0.6 }, 14);
    g.box([19, 4, 20], [s * 46, 78, 48], TRIM);
    g.box([19, 4, 20], [s * 46, 112, 48], TRIM);
    g.dome(8, [s * 46, 116, 48], TRIM, 7, 10);
  }
  g.box([76, 2, 4], [0, 70, 52], TRIM);
  for (let i = 0; i < 5; i++) {
    g.box([8.5, 15, 1], [-24 + i * 12, 75, 51.6], GLASS);
    g.box([1.6, 18, 3], [-30 + i * 12, 73, 52], TRIM);
  }
  g.box([1.6, 18, 3], [30, 73, 52], TRIM);
  g.box([80, 3, 5], [0, 93, 52], TRIM);
  // 山牆
  g.extrude([[-58, 112], [58, 112], [0, 141]], 16, [0, 0, 46], { ...WALL, power: 0.5 });
  g.box([120, 4, 20], [0, 109, 46], TRIM);
  for (const s of [-1, 1]) g.bar([s * 60, 113, 55], [0, 143, 55], 2, TRIM);
  clock(g, 6.4, [0, 122.5, 54.4]);

  // 兩翼：底層拱門、二樓雙窗、三樓拱窗
  for (const s of [-1, 1])
    g.in({ at: [s * 86, 0, 26] }, (w) => {
      w.box([68, 104, 50], [0, 0, 0], WALL);
      for (const x of [-20, 0, 20]) {
        // 窗戶四周露出紅磚
        for (const y of [41, 70]) w.box([16.5, 26, 0.8], [x, y, 25.1], { ...BRICK, wash: 'even' });
        w.extrude(arch(x, 0, 7, 19, 8), 1, [0, 0, 25.6], GLASS);
        w.box([4, 16, 1], [x - 4, 45, 25.5], GLASS);
        w.box([4, 16, 1], [x + 4, 45, 25.5], GLASS);
        w.extrude(arch(x, 72, 6.5, 84, 8), 1, [0, 0, 25.6], { ...GLASS, power: 0.7 });
        w.tube(arch(x, 72, 8, 84, 8).slice(1).map(([a, b]): Vec3 => [a, b, 26.5]), 0.9, TRIM, { sides: 3 });
      }
      for (const x of [-31, -10, 10, 31]) w.cylinder(2.6, 2.4, 62, [x, 38, 26.5], { ...TRIM, power: 0.5 }, 8);
      w.box([71, 3, 53], [0, 34, 0], TRIM);
      w.box([73, 5, 55], [0, 100, 0], TRIM);
      w.box([70, 7, 52], [0, 105, 0], { ...WALL, power: 0.3 });
      w.cylinder(21, 21, 9, [0, 110, 0], WALL, 16);
      copperDome(w, 21, 19, [0, 119, 0], 14);
      for (const x of [-32, 32]) w.lathe([[2.5, 0], [2.5, 6], [3.6, 7], [0.4, 18]], [x, 110, 24], TRIM, 6);
    });

  // 鼓座與大圓頂
  g.cylinder(48, 48, 26, [0, 112, -4], WALL, 32);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    g.in({ at: [Math.cos(a) * 48, 122, -4 + Math.sin(a) * 48], turn: 90 - (a * 180) / Math.PI }, (s) => s.box([7, 9, 1.5], [0, 0, 0], GLASS));
  }
  g.cylinder(50, 50, 4, [0, 137, -4], TRIM, 32);
  copperDome(g, 46, 45, [0, 141, -4], 42);
}

/** 沿著街道延伸的長樓：紅磚牆外是一整排黃色拱，盡頭是鐘塔 */
function wing(g: Pen) {
  const l = 250;
  const n = 12;
  g.in({ at: [l / 2, 0, 0] }, (s) => {
    s.box([l, 92, 34], [0, 0, -4], BRICK);
    s.box([l, 20, 1], [0, 2, 14], { color: 0x6a5434, light: 0xffc070, power: 0.35, wash: 'down' });
    s.box([l, 2, 16], [0, 23, 20], { color: 0x3c5548, light: 0xffd890, power: 0.35, wash: 'even' });
    s.arcade(l, 64, 6, n, [0, 28, 15], WALL, { open: 0.76, rise: 0.86 });
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + (l / n) * (i + 0.5);
      for (const y of [33, 50]) for (const dx of [-2.8, 2.8]) s.box([4, 11, 1], [x + dx, y, 13.6], { ...GLASS, power: i % 4 === 1 ? 0.25 : 0.8 });
      s.extrude(arch(x, 67, 4.5, 70, 6), 1, [0, 0, 13.6], { ...GLASS, power: i % 3 === 1 ? 0.3 : 0.8 });
      s.box([1.6, 22, 1.6], [x - l / n / 2, 1, 26], { ...TRIM, power: 0.4 });
      s.box([12, 13, 1], [x, 3, 15], { ...GLASS, power: i % 3 ? 0.8 : 0.35 });
      s.box([3.4, 66, 3], [x - l / n / 2, 28, 18.5], TRIM);
    }
    s.box([l + 4, 4, 42], [0, 91, -2], TRIM);
    s.box([l, 6, 36], [0, 95, -2], { ...WALL, power: 0.3 });
    for (const x of [-50, 55]) {
      s.box([42, 22, 30], [x, 95, 0], WALL);
      s.gable(48, 14, 36, [x, 117, 0], COPPER);
      s.extrude(arch(x, 100, 7, 106, 8), 1, [0, 0, 15.6], GLASS);
    }
  });
  g.in({ at: [l + 14, 0, 4] }, (t) => {
    t.box([36, 122, 36], [0, 0, 0], WALL);
    for (const x of [-18, 18]) for (const z of [-18, 18]) t.box([6, 126, 6], [x, 0, z], { ...TRIM, power: 0.45 });
    t.box([44, 4, 44], [0, 122, 0], TRIM);
    t.box([32, 30, 32], [0, 126, 0], { ...WALL, power: 0.6 });
    clock(t, 11, [0, 141, 16]);
    t.in({ turn: -90 }, (q) => clock(q, 11, [0, 141, 16]));
    t.box([40, 4, 40], [0, 156, 0], TRIM);
    t.box([22, 22, 22], [0, 160, 0], { ...GLASS, power: 0.5 });
    for (const x of [-12, 12]) for (const z of [-12, 12]) t.cylinder(2.6, 2.6, 22, [x, 160, z], TRIM, 6);
    t.box([32, 3, 32], [0, 182, 0], TRIM);
    copperDome(t, 14, 15, [0, 185, 0], 20);
  });
}

function station(g: Pen) {
  g.in({ at: [118, 0, 22], turn: 24 }, wing);
  g.in({ at: [-118, 0, 22], turn: -58 }, (s) => {
    // 往王子橋的短翼與月臺雨棚
    s.box([110, 46, 30], [-55, 0, -8], { ...BRICK, windows: { color: 0xffe0a0, on: 0.8, size: [8, 14], power: 0.7 } });
    s.box([116, 4, 40], [-55, 46, -6], TRIM);
  });
  corner(g);
}

/** 藝術中心尖塔：像芭蕾舞裙的格構裙擺，往上收成細長的桅杆 */
function spire(g: Pen) {
  const h = 250;
  const radius = (t: number) => 4.5 + 17 * (1 - t) ** 1.5 + 50 * Math.max(0, 1 - t / 0.3) ** 2.2;
  const hue = [0xff7ad0, 0xb06cff, 0x7a78ff, 0x6aa0ff, 0x9fd0ff, 0xffffff];
  // 四隻腳用較粗的管子，一路接到桅杆
  const row = (k: number, i: number) => i < 9 && k % 3 === 0;
  g.cylinder(74, 70, 16, [0, 0, 0], { color: 0x9a8f80, light: 0xffcf90, power: 0.45, windows: { on: 0.8, size: [8, 9], power: 0.8 } }, 28);
  g.cylinder(76, 76, 3, [0, 16, 0], { color: 0xc8b89a, light: 0xffe0a8, power: 0.7, wash: 'even' }, 28);
  const rows = 20;
  const n = 12;
  const ys = Array.from({ length: rows + 1 }, (_, i) => (i / rows) ** 1.35);
  for (let i = 0; i < rows; i++) {
    const look: Look = { color: 0xd8d4e8, light: hue[Math.min(5, Math.floor((i / rows) * 6))]!, power: 0.95 - 0.45 * (i / rows), wash: 'even' };
    const p = (row: number, k: number): Vec3 => {
      const a = ((k + (row % 2) / 2) / n) * Math.PI * 2;
      const t = ys[row]!;
      // 裙擺的下緣一高一低，像布料的摺邊
      const wave = row === 0 ? (k % 3 === 0 ? -14 : 10) : 0;
      return [Math.cos(a) * radius(t), 22 + t * h + wave, Math.sin(a) * radius(t)];
    };
    for (let k = 0; k < n; k++) {
      const o = i % 2 ? 1 : 0;
      g.bar(p(i, k), p(i + 1, k), row(k, i) ? 1.7 : 0.75, look, 3);
      g.bar(p(i, k), p(i + 1, k - 1 + o * 2), 0.75, look, 3);
      g.bar(p(i + 1, k), p(i + 1, k + 1), 0.55, look, 3);
    }
  }
  g.cylinder(4.5, 1, 58, [0, 272, 0], { color: 0xe8e8ff, light: 0xffffff, power: 0.75, wash: 'even' }, 8);
  g.lamps([[0, 332, 0]], 0xff3b2a, 7, true);
}

/** 尤利卡大樓：藍綠玻璃與一道道白色橫線，右側矮一截，頂端十層包金色玻璃 */
function eureka(g: Pen) {
  const glass: Look = { color: 0x2f7898, light: 0x3c94b8, power: 0.2, wash: 'even', windows: { color: 0xfff0d0, on: 0.3, size: [4.6, 4.2], power: 0.6 } };
  const deep: Look = { ...glass, color: 0x24506c, light: 0x2c6a90 };
  const gold: Look = { color: 0xe8b030, light: 0xffb828, power: 0.8, wash: 'even' };
  const line: Look = { color: 0xd8e4ec, light: 0xd0e8ff, power: 0.4, wash: 'even' };
  const slab = (x: number, z: number, w: number, d: number, y: number, h: number, look: Look) => g.box([w, h, d], [x, y, z], look);
  slab(-3, -6, 48, 40, 0, 246, glass);
  slab(17, 4, 26, 44, 0, 176, glass);
  slab(-18, 4, 18, 44, 0, 140, glass);
  slab(1, 8, 14, 30, 0, 166, deep);
  slab(-3, -6, 50, 42, 246, 36, gold);
  slab(-20, 15.2, 15, 1, 240, 34, deep);
  g.extrude([[8, 206], [22, 206], [22, 248], [14, 248]], 3, [0, 0, 15], gold);
  g.box([3, 24, 3], [20, 226, 17], { color: 0xc02030, light: 0xff3030, power: 0.8, wash: 'even' });
  g.cylinder(13, 13, 5, [-3, 282, -6], deep, 16);
  for (let y = 10; y < 246; y += 12) {
    g.box([48.6, 1.3, 1], [-3, y, 14.4], line);
    if (y < 176) g.box([26.6, 1.3, 1], [17, y, 26.4], line);
    if (y < 140) g.box([18.6, 1.3, 1], [-18, y, 26.4], line);
  }
  g.lamps([[-20, 288, 0], [14, 288, 0]], 0xff3b2a, 6, true);
}

/** 柯林斯街上頂著尖塔與桅杆的高樓 */
function mastTower(g: Pen, h: number, light: number) {
  const wall: Look = { color: 0x5c5a68, windows: { color: 0xffe6c0, on: 0.45, size: [4.6, 4.6] } };
  g.box([44, h, 44], [0, 0, 0], wall);
  g.box([30, h + 16, 48], [0, 0, 0], wall);
  g.box([30, 18, 30], [0, h + 16, 0], { ...wall, light, power: 0.5 });
  g.cylinder(20, 5, 24, [0, h + 34, 0], { color: 0x8a90a0, light, power: 0.7 }, 4);
  g.cylinder(2, 0.8, 46, [0, h + 58, 0], { color: 0xe0e4ea, light: 0xffffff, power: 0.8, wash: 'even' }, 6);
  g.lamps([[0, h + 106, 0]], 0xff3b2a, 6, true);
}

/** 街上的路面電車：下綠上黃的老式車廂 */
function tram(g: Pen) {
  g.box([34, 5, 7], [0, 1, 0], { color: 0x1f6a44, light: 0x58d090, power: 0.4, wash: 'even' });
  g.box([33, 4.4, 6.8], [0, 6, 0], { color: 0xd8c890, light: 0xffe4a8, power: 0.45, wash: 'even', windows: { color: 0xfff0c8, on: 1, size: [4.2, 4.4], power: 0.6 } });
  g.box([31, 1.4, 6], [0, 10.4, 0], { color: 0xb8b09a, light: 0xffe0b0, power: 0.25 });
  g.lamps([[-17.5, 4, 3.6], [17.5, 4, 3.6]], 0xfff0c8, 2.4);
}

/** 王子橋：三道鑄鐵拱、青石橋墩，欄杆上是三球燈柱 */
function princesBridge(g: Pen) {
  const stone: Look = { color: 0x7c7f8c, light: 0xffd8a8, power: 0.42 };
  const iron: Look = { color: 0xb8c0cc, light: 0xffdcb0, power: 0.45, wash: 'even' };
  const half = 105;
  const span = 62;
  g.box([half * 2 + 30, 3, 26], [0, 23, 0], { ...stone, power: 0.35 });
  for (const z of [-11, 0, 11])
    for (const c of [-1, 0, 1]) {
      const y = (t: number) => 4 + 15 * (1 - (t * 2 - 1) ** 2);
      const p = (t: number, top = false): Vec3 => [c * 70 + (t - 0.5) * span, top ? 23 : y(t), z];
      for (let i = 0; i < 10; i++) {
        g.bar(p(i / 10), p((i + 1) / 10), 1.3, iron);
        if (z) g.bar(p(i / 10), p(i / 10, true), 0.6, iron, 3);
      }
    }
  for (const x of [-105, -35, 35, 105]) {
    g.box([8, 25, 32], [x, -2, 0], stone);
    g.cylinder(4.5, 4.5, 24, [x, -2, 16], { ...stone, power: 0.6 }, 10);
  }
  g.box([half * 2 + 30, 2.4, 1.2], [0, 27, 13], { color: 0xb0a890, light: 0xffdca8, power: 0.7, wash: 'even' });
  g.in({ at: [34, 26, 2] }, tram);
  for (let i = 0; i <= 8; i++) {
    const x = -112 + i * 28;
    g.bar([x, 26, 13], [x, 37, 13], 0.7, stone);
    g.lamps([[x - 2.5, 37, 13], [x + 2.5, 37, 13], [x, 40, 13]], 0xffe2ae, 3);
  }
}

/** 聖保羅座堂：三座哥德式尖塔 */
function cathedral(g: Pen) {
  const s: Look = { color: 0xa8865c, light: 0xffc070, power: 0.42 };
  g.box([44, 34, 90], [0, 0, 0], s);
  g.in({ turn: 90 }, (q) => q.gable(92, 24, 48, [0, 34, 0], { color: 0x4a4650 }));
  // 正立面的山牆與玫瑰窗
  g.extrude([[-16, 0], [16, 0], [16, 46], [0, 66], [-16, 46]], 8, [0, 0, 44], { ...s, power: 0.55 });
  g.extrude([[-5, 0], [5, 0], [5, 12], [0, 20], [-5, 12]], 1, [0, 0, 48.6], { color: 0x5a3a20, light: 0xffc060, power: 0.9, wash: 'even' });
  g.in({ at: [0, 38, 48.4], lean: 90 }, (q) => q.cylinder(8, 8, 1, [0, 0, 0], { color: 0x9a7ab0, light: 0xffd0a0, power: 0.7, wash: 'even' }, 16));
  const tower = (x: number, z: number, w: number, h: number, top: number) => {
    g.box([w, h, w], [x, 0, z], { ...s, windows: { on: 0.35, size: [7, 16], power: 0.6 } });
    g.cylinder(w * 0.5, 0, top, [x, h, z], { ...s, power: 0.55 }, 8);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.cylinder(2.4, 0, 16, [x + (a * w) / 2.2, h, z + (b * w) / 2.2], s, 4);
  };
  tower(-24, 46, 18, 56, 40);
  tower(24, 46, 18, 56, 40);
  tower(0, -10, 26, 72, 84);
}

export default city({
  sky: { horizon: 0x2a3f6c },
  echo: 'skyline',
  build(k) {
    k.land({ from: -15, to: 333, color: 0x2a303e, light: 0xffc27a, power: 0.05 });
    k.at({ bearing: -5.5, r: 1040, y: 5, scale: 0.92 }, station);
    k.at({ bearing: -21.5, r: 905, turn: 4, scale: 1.02 }, princesBridge);
    for (const bearing of [-3, 7]) k.at({ bearing, r: 903, y: 5 }, tram);
    k.at({ bearing: -37, r: 990, y: 5, scale: 1.05 }, spire);
    k.at({ bearing: -48, r: 1120, y: 5, scale: 1.12 }, eureka);
    k.at({ bearing: 24.5, r: 990, y: 5, turn: 12, scale: 1.15 }, cathedral);
    k.at({ bearing: 36, r: 1170, y: 5 }, (g) => mastTower(g, 190, 0xffc070));
    k.at({ bearing: 44, r: 1190, y: 5 }, (g) => mastTower(g, 214, 0x9fd0ff));
    const glass = { colors: [0x33496a, 0x40506c, 0x2c3e58, 0x54586c], windows: { color: 0xffe8c4, on: 0.42 } };
    // 右邊是市中心，左邊是南岸的住宅高樓
    k.blocks({ from: 17, to: 72, count: 44, r: [1080, 1330], height: [70, 270], bias: 1.3, clear: [[-12, 17], [20, 29], [34, 38], [42, 46]], beacon: true, ...glass });
    k.blocks({ from: 16, to: 96, count: 36, r: [890, 990], height: [26, 74], clear: [[19, 31]], colors: [0x8a7458, 0x6c5a50, 0x57586a], light: 0xffb870, power: 0.12, windows: { on: 0.5, size: [6, 6] } });
    k.blocks({ from: -98, to: -39, count: 36, r: [960, 1300], height: [50, 230], bias: 1.5, clear: [[-53, -30]], beacon: true, ...glass });
    k.blocks({ from: -34, to: 24, count: 36, r: [1420, 1650], height: [40, 100], ...glass });
    k.blocks({ from: 96, to: 262, count: 66, height: [16, 60], colors: [0x6a5a50, 0x54505c, 0x464e60] });
    k.trees({ from: -98, to: -28, count: 46, r: [884, 905], size: [12, 22] });
    k.trees({ from: 14, to: 262, count: 90, size: [11, 20] });
    k.quay({ from: -10, to: 330 });
  },
});
