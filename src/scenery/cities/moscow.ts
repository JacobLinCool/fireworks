import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const BRICK: Look = { color: 0xb04a34, light: 0xff8a5c, power: 0.42 };
const BRICKLIT: Look = { color: 0xc45a40, light: 0xff9a68, power: 0.6 };
const WHITE: Look = { color: 0xf0e6d6, light: 0xffe4bc, power: 0.44 };
const TEAL: Look = { color: 0x3f8a70, light: 0x70e0b4, power: 0.36 };
const GOLD: Look = { color: 0xffc848, light: 0xffc040, power: 1, wash: 'even' };
const GLOW: Look = { color: 0x5a3018, light: 0xffb050, power: 0.7, wash: 'even' };
const DARK: Look = { color: 0x2c1a18, light: 0xff9a50, power: 0.1, wash: 'even' };
const SNOW: Look = { color: 0xdfe6f0, light: 0xd8e4ff, power: 0.2, wash: 'even' };

const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);

const ONION: Point[] = [[0.68, 0], [0.88, 0.07], [0.985, 0.16], [1, 0.26], [0.94, 0.37], [0.8, 0.48], [0.61, 0.58], [0.42, 0.68], [0.26, 0.77], [0.14, 0.86], [0.06, 0.94], [0.03, 1]];
interface Skin { colors: number[]; n: number; twist?: number; pattern: 'stripe' | 'diamond'; bump?: number; rows?: number }

/** 洋蔥頂：表面切成小格，依花紋上不同顏色。stripe 是（可扭轉的）條紋，diamond 是凸起的菱形小角錐，一圈一色 */
function onion(g: Pen, r: number, at: Vec3, o: Skin) {
  const { colors, n, twist = 0, pattern, bump = 0 } = o;
  const m = o.rows ?? (pattern === 'stripe' ? 12 : 11);
  const tall = r * 2.2;
  const profile = (t: number): Point => {
    const p = t * (ONION.length - 1);
    const i = Math.min(ONION.length - 2, Math.floor(p));
    const [a, b] = [ONION[i]!, ONION[i + 1]!];
    return [(a[0] + (b[0] - a[0]) * (p - i)) * r, (a[1] + (b[1] - a[1]) * (p - i)) * tall];
  };
  const point = (i: number, j: number, out = 0): Vec3 => {
    const [q, y] = profile(j / m);
    const a = ((i + twist * (j / m) * n + (pattern === 'stripe' ? 0 : (j % 2) * 0.5)) / n) * Math.PI * 2;
    const k = q * (1 + out);
    return [Math.sin(a) * k, y, Math.cos(a) * k];
  };
  const pos: number[][] = colors.map(() => []);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      if (pattern === 'stripe') {
        // 每一道條紋中間鼓起，像南瓜瓣
        const c = i % colors.length;
        const mid = (k: number): Vec3 => point(i + 0.5, k, bump);
        const [a, b, d, e] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
        pos[c]!.push(...a, ...mid(j), ...d, ...d, ...mid(j), ...mid(j + 1), ...mid(j), ...b, ...mid(j + 1), ...mid(j + 1), ...b, ...e);
      } else {
        // 上下兩圈錯開半格，三角形交錯成菱紋
        const odd = j % 2;
        const [a, b, d, e] = [point(i, j), point(i + 1, j), point(i + odd, j + 1), point(i + 1 + odd, j + 1)];
        // 上下兩個三角形共用水平的邊 pq，合成一個菱形；角錐的尖端就在這條邊的中點
        const half = (ring: number, p: Vec3, q: Vec3, s: Vec3) => {
          const f = (1 + bump) / 2;
          const z: Vec3 = [(p[0] + q[0]) * f, (p[1] + q[1]) / 2, (p[2] + q[2]) * f];
          pos[ring % colors.length]!.push(...q, ...s, ...z, ...s, ...p, ...z);
        };
        half(j, a, b, d);
        half(j + 1, e, d, b);
      }
    }
  pos.forEach((p, i) => g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), { color: colors[i]!, light: colors[i]!, power: colors[i]! > 0xe80000 && pattern === 'stripe' ? 0.36 : 0.6, wash: 'even' }, at));
  const top = at[1] + tall;
  g.cylinder(r * 0.07, r * 0.03, r * 0.24, [at[0], top - r * 0.08, at[2]], GOLD, 6);
  g.ball(r * 0.11, [at[0], top + r * 0.2, at[2]], GOLD, 7);
  // 金色十字
  g.box([r * 0.055, r * 0.95, r * 0.055], [at[0], top + r * 0.22, at[2]], GOLD);
  g.box([r * 0.42, r * 0.055, r * 0.055], [at[0], top + r * 0.86, at[2]], GOLD);
  g.box([r * 0.24, r * 0.05, r * 0.05], [at[0], top + r * 1, at[2]], GOLD);
}

/** 一圈半圓形的裝飾山牆 */
function kokoshniks(g: Pen, r: number, y: number, n: number, w: number, fill: Look = BRICKLIT, rim: Look = WHITE) {
  for (let i = 0; i < n; i++) {
    if (Math.cos((i / n) * Math.PI * 2) < -0.5) continue; // 背面永遠看不到
    g.in({ at: [0, y, 0], turn: (i / n) * 360 }, (s) => {
      const arc = Array.from({ length: 7 }, (_, k): Point => [Math.cos((k / 6) * Math.PI) * w * 0.5, Math.sin((k / 6) * Math.PI) * w * 0.56]);
      // 白色大半圓在後，彩色小半圓在前，露出來的一圈就是白邊
      s.extrude(arc, 0.7, [0, 0, r], rim);
      s.mesh(new THREE.ShapeGeometry(new THREE.Shape(arc.map(([x, q]) => new THREE.Vector2(x * 0.82, q * 0.82)))), fill, [0, 0, r + 0.42]);
      s.mesh(new THREE.CircleGeometry(w * 0.13, 6), rim, [0, w * 0.2, r + 0.5]);
    });
  }
}

/** 有洋蔥頂的一座塔樓：八角塔身、白色人字飾、半圓山牆與圓鼓座 */
function tower(g: Pen, at: Vec3, o: { r: number; body: number; drum: number; dome: number; skin: Skin }) {
  g.in({ at }, (t) => {
    const { r, body, drum, dome } = o;
    t.cylinder(r, r * 0.97, body, [0, 0, 0], BRICK, 8);
    for (const y of [0.02, 0.62, 0.97]) t.cylinder(r * 1.08, r * 1.08, 0.5, [0, body * y, 0], WHITE, 8);
    for (const i of [0, 1, 2, 6, 7])
      t.in({ turn: i * 45 }, (s) => {
        const z = r * 0.94;
        // 白色尖角線條與細窗
        for (const d of [-1, 1]) s.bar([d * r * 0.3, body * 0.08, z], [0, body * 0.58, z], 0.13, WHITE, 3);
        panel(s, r * 0.15, body * 0.28, [0, body * 0.12, z + 0.05], GLOW);
        panel(s, r * 0.3, body * 0.22, [0, body * 0.68, z + 0.05], DARK);
        s.in({ turn: 22.5 }, (c) => c.box([0.45, body, 0.45], [0, 0, r], WHITE));
      });
    kokoshniks(t, r * 0.88, body, 8, r * 0.76);
    kokoshniks(t, r * 0.72, body + r * 0.32, 8, r * 0.56, TEAL);
    const q = dome * 0.68;
    t.cylinder(q * 1.02, q, drum, [0, body, 0], BRICKLIT, 12);
    for (let i = 0; i < 8; i++) t.in({ turn: i * 45 }, (s) => { panel(s, q * 0.24, drum * 0.42, [0, body + drum * 0.4, q * 1.04], i % 2 ? DARK : GLOW); s.in({ turn: 22.5 }, (c) => c.box([0.28, drum * 0.5, 0.3], [0, body + drum * 0.38, q], WHITE)); });
    t.cylinder(q * 1.12, q * 1.16, 0.45, [0, body + drum - 0.9, 0], WHITE, 14);
    t.cylinder(q * 1.14, q * 1.1, 0.5, [0, body + drum - 0.4, 0], GOLD, 14);
    onion(t, dome, [0, body + drum, 0], o.skin);
  });
}

/** 聖瓦西里主教座堂。各塔的位置與高低依照片量出來 */
function stBasil(g: Pen) {
  // 底層的拱廊與綠色斜頂
  g.box([37, 8, 27], [1.6, 0, -8], BRICK);
  for (const [x, z, w, turn] of [[1.6, 5.7, 37, 0], [-17, -8, 27, -90], [20.2, -8, 27, 90]] as const)
    g.in({ at: [x, 0, z], turn }, (s) => {
      panel(s, w - 1, 6.4, [0, 1, 0.1], GLOW);
      s.arcade(w, 4.2, 1, Math.round(w / 3.4), [0, 0, 0.6], BRICKLIT, { open: 0.5, rise: 0.78 });
      s.arcade(w, 4.2, 1, Math.round(w / 2.6), [0, 4.4, 0.6], WHITE, { open: 0.62, rise: 0.8, base: 0.8 });
      s.box([w + 0.6, 0.4, 1.7], [0, 4.2, 0.6], WHITE);
      s.box([w + 0.6, 0.5, 1.8], [0, 8.5, 0.6], WHITE);
      s.extrude([[-w / 2, 0], [w / 2, 0], [w / 2 - 2.4, 1], [-w / 2 + 2.4, 1]], 2.4, [0, 9, -0.6], TEAL);
    });
  g.box([32, 3.4, 22], [1.6, 8, -8], TEAL);

  tower(g, [-7.6, 8, 1.4], { r: 4.4, body: 15, drum: 7, dome: 4.3, skin: { colors: [0x0a5cb4, 0xf0f4fa], n: 20, twist: 0.09, pattern: 'stripe', bump: 0.05 } });
  tower(g, [-16, 8, -8], { r: 4.4, body: 13.4, drum: 7.4, dome: 4.6, skin: { colors: [0x2f7a4a, 0xf0e6c0], n: 18, twist: 0.42, pattern: 'stripe', bump: 0.07 } });
  tower(g, [13.2, 8, -5], { r: 4.8, body: 16.6, drum: 6.8, dome: 3.9, skin: { colors: [0xc02c28, 0x2f8048], n: 15, pattern: 'diamond', bump: 0.14 } });
  tower(g, [4.9, 8, 2.6], { r: 3.3, body: 9, drum: 6.4, dome: 3.6, skin: { colors: [0xe8b838, 0x2f7a40], n: 14, pattern: 'diamond', bump: 0.08 } });
  tower(g, [-12.6, 8, 3], { r: 2.7, body: 8.4, drum: 6, dome: 2.6, skin: { colors: [0x245450, 0x6a9a90], n: 16, twist: 0.2, pattern: 'stripe', bump: 0.05 } });
  tower(g, [10.2, 8, -15], { r: 3.6, body: 16, drum: 7, dome: 3.2, skin: { colors: [0xe8943a, 0x3f8a5c], n: 16, rows: 9, twist: -0.3, pattern: 'stripe', bump: 0.06 } });
  tower(g, [-7, 8, -18], { r: 3.8, body: 15, drum: 7, dome: 3.7, skin: { colors: [0xc83a40, 0xf4ead4], n: 16, rows: 9, twist: 0.3, pattern: 'stripe', bump: 0.05 } });
  tower(g, [18.4, 8, 0], { r: 2.2, body: 6.4, drum: 5, dome: 2, skin: { colors: [0x3f9a62, 0xe8d060], n: 12, pattern: 'diamond', bump: 0.1 } });

  // 中央主塔：層層半圓山牆往上收，最上面是八角帳篷頂與金色小圓頂
  g.in({ at: [0, 8, -8] }, (c) => {
    c.cylinder(6.6, 6.4, 20, [0, 0, 0], BRICK, 8);
    for (const y of [6, 13.6, 19.6]) c.cylinder(7, 7, 0.6, [0, y, 0], WHITE, 8);
    for (let i = 0; i < 8; i++)
      c.in({ turn: i * 45 }, (s) => {
        panel(s, 1.2, 4, [0, 14.6, 6.25], GLOW);
        s.extrude([[-1.4, 0], [1.4, 0], [0, 1.8]], 0.4, [0, 18, 6.3], WHITE);
        for (const x of [-1.5, 1.5]) panel(s, 1, 3.4, [x, 7.6, 6.3], GLOW);
        s.in({ turn: 22.5 }, (k) => { for (let y = 0; y < 10; y++) k.box([1, 0.95, 0.6], [0, y * 2, 6.5], y % 2 ? WHITE : BRICKLIT); });
      });
    kokoshniks(c, 6.2, 20.4, 8, 4.8);
    c.cylinder(6.1, 5.7, 6.4, [0, 20, 0], BRICK, 8);
    kokoshniks(c, 5.8, 23, 16, 2.4, TEAL);
    kokoshniks(c, 5.6, 25.2, 8, 4.3);
    c.cylinder(5.7, 5.3, 6.4, [0, 26.4, 0], BRICK, 8);
    kokoshniks(c, 5.35, 28.6, 16, 2.1);
    kokoshniks(c, 5.2, 30.6, 8, 3.6, TEAL);
    c.cylinder(6.2, 5.9, 1.3, [0, 33, 0], WHITE, 8);
    kokoshniks(c, 4.7, 34.2, 16, 1.9, TEAL);
    c.cylinder(4.6, 1.35, 12, [0, 34.4, 0], { color: 0xa83c2a, light: 0xff6c44, power: 0.42, wash: 'even' }, 8);
    for (let i = 0; i < 8; i++)
      c.in({ turn: i * 45 + 22.5 }, (s) => {
        s.bar([0, 34.4, 4.6], [0, 46.4, 1.4], 0.2, WHITE, 3);
        // 帳篷頂上的彩色瓷磚
        s.in({ turn: 22.5 }, (k) => { for (let y = 0; y < 4; y++) k.ball(0.32 - y * 0.03, [0, 36.4 + y * 2.5, 3.8 - y * 0.63], y % 2 ? GOLD : TEAL, 5); });
      });
    c.cylinder(1.9, 1.7, 0.6, [0, 46.2, 0], WHITE, 8);
    c.cylinder(1.35, 1.3, 4.4, [0, 46.6, 0], BRICKLIT, 8);
    for (let i = 0; i < 8; i++) c.in({ turn: i * 45 }, (s) => panel(s, 0.4, 2, [0, 48, 1.32], WHITE));
    c.cylinder(1.6, 1.7, 0.5, [0, 50.8, 0], WHITE, 8);
    onion(c, 2.1, [0, 51.2, 0], { colors: [0xffc848, 0xf0b030], n: 12, pattern: 'stripe', bump: 0.03 });
  });
  // 正面的階梯門廊：兩座深綠的尖錐頂
  for (const [x, z] of [[6.4, 9.4], [10.4, 7.6]] as const) {
    g.arcade(4.6, 9.4, 4.4, 1, [x, 0, z], BRICKLIT, { open: 0.62, rise: 0.8 });
    g.box([5.2, 0.6, 5], [x, 9.4, z], WHITE);
    g.cylinder(3.3, 0, 6.6, [x, 10, z], { color: 0x3a6a58, light: 0x78c8a4, power: 0.4 }, 4);
    g.ball(0.26, [x, 16.8, z], GOLD, 5);
  }
  // 右後方的鐘塔
  g.in({ at: [22, 0, -14] }, (b) => {
    b.box([6, 13, 6], [0, 0, 0], BRICK);
    b.box([6.6, 0.5, 6.6], [0, 12.8, 0], WHITE);
    for (let i = 0; i < 8; i++) b.in({ turn: i * 45 }, (s) => s.box([0.7, 5, 0.7], [0, 13.2, 2.5], WHITE));
    b.cylinder(3.4, 0.4, 10, [0, 18.2, 0], TEAL, 8);
    onion(b, 0.9, [0, 28, 0], { colors: [0xffc848], n: 8, pattern: 'stripe', rows: 7 });
  });
  // 廣場上的青銅雙人像
  g.box([4, 3, 3], [-7.6, 0, 12], { color: 0x8a6a60, light: 0xffc8a0, power: 0.4 });
  const bronze: Look = { color: 0x5a7a68, light: 0xc8e8c8, power: 0.36 };
  g.lathe([[0.7, 0], [0.5, 1.6], [0.6, 2.6], [0.2, 3.2]], [-8.4, 3, 12], bronze, 6);
  g.ball(0.35, [-8.4, 6.5, 12], bronze, 5);
  g.bar([-8.4, 5.6, 12], [-9.2, 7.4, 12], 0.2, bronze);
  g.lathe([[1.2, 0], [0.8, 1.2], [0.6, 2], [0.2, 2.5]], [-6.8, 3, 12], bronze, 6);
}

/** 五角紅星 */
function star(g: Pen, r: number, at: Vec3) {
  g.extrude(Array.from({ length: 10 }, (_, i): Point => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const k = i % 2 ? 0.42 : 1; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; }), r * 0.25, at, { color: 0xff3a30, light: 0xff2a20, power: 1.5, wash: 'even' });
}

const ROOF: Look = { color: 0x3f8462, light: 0x80e0a8, power: 0.36 };

/** 救世主塔：方形磚塔、白石花飾、四面大鐘、八角綠尖頂與紅星 */
function spasskaya(g: Pen) {
  g.box([15, 33, 13], [0, 0, 0], BRICK);
  g.box([17, 22, 4], [0, 0, 8], BRICK);
  g.arcade(8, 14, 1, 1, [0, 0, 10.4], WHITE, { open: 0.64, rise: 0.84 });
  panel(g, 5, 11, [0, 0, 10.5], GLOW);
  for (let i = 0; i < 8; i++) g.box([1.3, 2.4, 0.8], [-7.6 + i * 2.17, 22, 9.6], BRICKLIT);
  g.box([15.8, 0.7, 13.8], [0, 24, 0], WHITE);
  for (const x of [-4, 0, 4]) panel(g, 1.3, 3, [x, 28, 6.6], GLOW);
  g.box([16.4, 1.2, 14.4], [0, 32.6, 0], WHITE);
  // 白石欄杆與四角小尖塔
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      const z = turn % 180 ? 7.9 : 6.9;
      const w = turn % 180 ? 13 : 15;
      s.arcade(w, 3.6, 0.6, 6, [0, 33.8, z], WHITE, { open: 0.6, rise: 0.8 });
      for (let i = 0; i <= 4; i++) s.cylinder(0.45, 0, 3, [-w / 2 + (i * w) / 4, 37.4, z], WHITE, 4);
      s.in({ at: [w / 2, 33.8, z] }, (c) => { c.cylinder(0.9, 0.8, 4.6, [0, 0, 0], WHITE, 6); c.cylinder(1, 0, 6, [0, 4.6, 0], ROOF, 6); });
      // 鐘面
      const f = turn % 180 ? 5.5 : 5.2;
      s.mesh(new THREE.CircleGeometry(3.3, 24), GOLD, [0, 43.6, f]);
      s.mesh(new THREE.CircleGeometry(2.75, 24), { color: 0x141a20, light: 0x7090c0, power: 0.05, wash: 'even' }, [0, 43.6, f + 0.12]);
      for (let i = 0; i < 12; i++) s.in({ at: [0, 43.6, f + 0.2], tilt: i * 30 }, (m) => m.box([0.22, 0.6, 0.1], [0, 1.9, 0], GOLD));
      s.in({ at: [0, 43.6, f + 0.25], tilt: 18 }, (m) => m.box([0.28, 2.2, 0.1], [0, 0, 0], GOLD));
      s.in({ at: [0, 43.6, f + 0.25], tilt: -96 }, (m) => m.box([0.32, 1.6, 0.1], [0, 0, 0], GOLD));
    });
  g.box([10.8, 15, 10.2], [0, 33.6, 0], BRICKLIT);
  for (const x of [-5.4, 5.4]) for (const z of [-5.1, 5.1]) { g.box([1.2, 15, 1.2], [x, 33.6, z], WHITE); g.cylinder(0.9, 0, 4.4, [x, 48.6, z], WHITE, 4); }
  g.box([12, 0.9, 11.4], [0, 48, 0], WHITE);
  g.cylinder(4.3, 4.1, 3.4, [0, 48.8, 0], BRICKLIT, 8);
  // 開放式的鐘樓
  g.cylinder(2.2, 2.2, 5.6, [0, 52, 0], GLOW, 8);
  for (let i = 0; i < 8; i++) g.in({ turn: i * 45 }, (s) => { s.in({ turn: 22.5 }, (c) => c.box([0.9, 6, 0.9], [0, 51.8, 3.9], WHITE)); s.extrude([[-1.7, 0], [1.7, 0], [0, 2.2]], 0.5, [0, 57.6, 3.8], WHITE); });
  g.cylinder(4.5, 4.5, 0.6, [0, 57.4, 0], WHITE, 8);
  g.cylinder(4, 0.45, 13, [0, 58, 0], ROOF, 8);
  for (let i = 0; i < 8; i++) g.in({ turn: i * 45 + 22.5 }, (s) => s.bar([0, 58, 4], [0, 70.6, 0.5], 0.16, { color: 0xb8e8c8, light: 0xc8ffd8, power: 0.5, wash: 'even' }, 3));
  g.ball(0.55, [0, 71.2, 0], GOLD, 6);
  star(g, 1.9, [0, 73.4, 0]);
  g.lamps([[0, 73.4, 0.6]], 0xff3020, 5);
}

/** 圍牆上較小的塔樓 */
function wallTower(g: Pen, round = false) {
  const sides = round ? 14 : 4;
  g.cylinder(round ? 6.4 : 8.4, round ? 5.8 : 7.8, 22, [0, 0, 0], BRICK, sides);
  g.cylinder(round ? 6.8 : 9, round ? 6.8 : 9, 1, [0, 21.4, 0], WHITE, sides);
  for (let i = 0; i < 12; i++) g.in({ turn: i * 30 }, (s) => s.box([1.3, 2.2, 0.8], [0, 22.4, round ? 6 : 5.6], BRICKLIT));
  g.cylinder(round ? 4.4 : 5.6, round ? 4.2 : 5.2, 7, [0, 22, 0], BRICKLIT, sides);
  g.cylinder(round ? 5 : 6.4, 0.4, 16, [0, 29, 0], ROOF, round ? 10 : 4);
  if (round) star(g, 1.5, [0, 47, 0]);
  else g.ball(0.5, [0, 45.4, 0], GOLD, 5);
  for (const y of [9, 16]) panel(g, 1.2, 2.6, [0, y, round ? 6.5 : 6.1], GLOW);
}

/** 伊凡大帝鐘樓與聖母升天大教堂的金色圓頂 */
function goldenDomes(g: Pen) {
  const stone: Look = { color: 0xf4f0e4, light: 0xffefd0, power: 0.56 };
  const gold: Skin = { colors: [0xffc848, 0xf4b838], n: 10, pattern: 'stripe', bump: 0.02, rows: 8 };
  g.cylinder(8, 7.4, 24, [0, 0, 0], stone, 8);
  g.cylinder(6.6, 6.2, 18, [0, 24, 0], stone, 8);
  g.cylinder(5, 4.8, 14, [0, 42, 0], stone, 8);
  for (const [y, r] of [[24, 8.4], [42, 7], [55.6, 5.4]] as const) g.cylinder(r, r, 1, [0, y, 0], WHITE, 8);
  for (const [y, r, h] of [[14, 7.6, 7], [33, 6.1, 7], [47.6, 4.7, 6]] as const) for (let i = 0; i < 8; i++) g.in({ turn: i * 45 }, (s) => panel(s, 1.6, h, [0, y, r + 0.2], GLOW));
  onion(g, 5.2, [0, 57, 0], gold);
  g.box([26, 26, 12], [-20, 0, 0], stone);
  for (let i = 0; i < 4; i++) panel(g, 3, 9, [-29 + i * 6, 13, 6.1], GLOW);
  g.cylinder(3.4, 3.2, 6, [-20, 26, 0], stone, 10);
  onion(g, 4, [-20, 32, 0], gold);
  g.in({ at: [30, 0, 4] }, (c) => {
    c.box([30, 24, 22], [0, 0, 0], stone);
    for (let i = 0; i < 4; i++) { c.in({ at: [-11.2 + i * 7.5, 24, 10.6] }, (s) => s.extrude(Array.from({ length: 8 }, (_, k): Point => [Math.cos((k / 7) * Math.PI) * 3.7, Math.sin((k / 7) * Math.PI) * 3.7]), 1.2, [0, 0, 0], WHITE)); panel(c, 1.1, 8, [-11.2 + i * 7.5, 10, 11.1], GLOW); }
    for (const [x, z, r] of [[0, 0, 4], [-9.4, 6, 2.9], [9.4, 6, 2.9], [-9.4, -6, 2.9], [9.4, -6, 2.9]] as const) {
      c.cylinder(r * 0.74, r * 0.7, 8, [x, 25, z], stone, 10);
      for (let i = 0; i < 6; i++) c.in({ at: [x, 25, z], turn: i * 60 }, (s) => panel(s, 0.6, 4.6, [0, 2, r * 0.76], GLOW));
      onion(c, r, [x, 33, z], gold);
    }
  });
}

/** 莫斯科國立大學主樓：層層退縮的塔樓與頂端金星，兩側有配樓 */
function university(g: Pen) {
  const stone: Look = { color: 0xe0ceac, light: 0xffd898, power: 0.4, windows: { color: 0xffd080, on: 0.5, size: [5, 6], power: 0.6 } };
  const plain: Look = { ...stone, power: 0.6, windows: undefined };
  const spire = (s: Pen, k: number) => {
    s.cylinder(7 * k, 6 * k, 9 * k, [0, 0, 0], plain, 8);
    s.cylinder(4.6 * k, 3.6 * k, 9 * k, [0, 9 * k, 0], plain, 8);
    s.cylinder(1.8 * k, 0.5 * k, 26 * k, [0, 18 * k, 0], GOLD, 6);
  };
  g.box([64, 118, 40], [0, 0, 0], stone);
  for (const x of [-26, 26]) { g.box([13, 126, 34], [x, 0, 2], stone); g.cylinder(4, 0, 12, [x, 126, 10], plain, 4); }
  g.box([46, 32, 32], [0, 118, 0], stone);
  g.box([32, 22, 26], [0, 150, 0], stone);
  for (const [x, y, z] of [[-20, 150, 13], [20, 150, 13], [-14, 172, 11], [14, 172, 11]] as const) g.cylinder(2.4, 0, 12, [x, y, z], plain, 4);
  g.in({ at: [0, 172, 0], scale: 1.15 }, (s) => spire(s, 1.15));
  star(g, 4.4, [0, 232, 0]);
  for (const s of [-1, 1]) {
    g.box([74, 44, 24], [s * 66, 0, -6], stone);
    g.box([40, 76, 34], [s * 118, 0, 10], stone);
    g.box([22, 14, 22], [s * 118, 76, 10], plain);
    g.mesh(new THREE.CircleGeometry(5, 18), GOLD, [s * 118, 83, 21.4]);
    g.in({ at: [s * 118, 90, 10] }, (t) => spire(t, 0.62));
    g.box([54, 48, 22], [s * 158, 0, -14], stone);
  }
  g.lamps([[0, 240, 0]], 0xff3b2a, 7, true);
}

/** 莫斯科城的玻璃高樓群 */
function towers(g: Pen) {
  const glass = (color: number, light: number): Look => ({ color, light, power: 0.18, wash: 'down', windows: { color: 0xf0f0ff, on: 0.42, size: [6, 6], power: 0.6 } });
  g.extrude([[-20, 0], [20, 0], [16, 268], [-6, 300]], 30, [-90, 0, 0], glass(0x4a6a8a, 0x5aa0e0));
  g.box([34, 210, 34], [-42, 0, 20], glass(0x6a5a4a, 0xe0a060));
  g.box([32, 246, 32], [-4, 0, -10], glass(0x6a5a4a, 0xe0a060));
  // 扭轉的高樓：每層轉一點
  for (let i = 0; i < 16; i++) g.in({ at: [46, i * 15, 16], turn: i * 7 }, (s) => s.box([28, 15.2, 28], [0, 0, 0], glass(0x9a5a3c, 0xffa060)));
  g.box([40, 312, 28], [98, 0, -10], glass(0xb08850, 0xffc870));
  g.box([30, 176, 30], [142, 0, 10], glass(0x4a6a8a, 0x5aa0e0));
  g.lamps([[-100, 304, 0], [-42, 214, 20], [-4, 250, -10], [46, 244, 16], [98, 316, -10], [142, 180, 10]], 0xff3b2a, 7, true);
}

/** 紅場旁的百貨長樓：立面輪廓綴滿燈泡 */
function arcadeStore(g: Pen) {
  const wall: Look = { color: 0xd8c4a0, light: 0xffd088, power: 0.36 };
  g.box([228, 27, 34], [0, 0, 0], wall);
  for (const [y, n] of [[1, 19], [10, 19], [18.6, 19]] as const) {
    panel(g, 226, 7, [0, y, 17.2], { ...GLOW, power: 0.55 });
    g.arcade(228, 8.6, 1.2, n, [0, y - 0.6, 18], wall, { open: 0.6, rise: 0.8 });
  }
  for (const [x, w, h] of [[0, 34, 38], [-104, 22, 34], [104, 22, 34], [-52, 16, 32], [52, 16, 32]] as const) {
    g.box([w, h, 38], [x, 0, 1], wall);
    panel(g, w * 0.42, h * 0.5, [x, 2, 20.2], GLOW);
    g.box([w + 1.4, 1.2, 39.4], [x, h, 1], WHITE);
    g.string([x - w / 2, h + 1.6, 21], [x + w / 2, h + 1.6, 21], Math.round(w / 3), 0xffe2a0, 1.9);
    for (const d of [-1, 1]) g.string([x + (d * w) / 2, 2, 21], [x + (d * w) / 2, h, 21], 10, 0xffe2a0, 1.7);
  }
  for (const x of [-13, 13]) { g.box([9, 9, 9], [x, 38, 12], wall); g.cylinder(6.6, 1.4, 15, [x, 47, 12], SNOW, 4); g.bar([x, 60, 12], [x, 69, 12], 0.3, GOLD); }
  for (const y of [9.6, 18.4, 27.4]) g.string([-114, y, 19.4], [114, y, 19.4], 66, 0xffe2a0, 1.7);
  g.mesh(new THREE.CylinderGeometry(16, 16, 200, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0), { ...SNOW, power: 0.12 }, [0, 24, -4]);
}

export default city({
  sky: { horizon: 0x2c3e6c },
  echo: 'skyline',
  build(k) {
    // 雪地：地面、屋頂與樹梢都是淺藍白色
    k.land({ color: 0xaab6ca, light: 0x90a8d8, power: 0.05 });
    k.at({ bearing: 0, r: 962, y: 5, turn: -4, scale: 4.7 }, stBasil);
    k.at({ bearing: 19.5, r: 975, y: 5, scale: 3.1, turn: 6 }, spasskaya);
    // 克里姆林宮的紅牆，燕尾形的城垛
    const wall = (from: number, to: number, r: number) => {
      const n = Math.round((to - from) / 1.9);
      for (let i = 0; i < n; i++) {
        const w = ((to - from) / n / 180) * Math.PI * r;
        k.at({ bearing: from + ((to - from) * (i + 0.5)) / n, r, y: 5 }, (g) => {
          g.box([w + 0.6, 30, 12], [0, 0, 0], BRICK);
          g.box([w + 0.6, 1.4, 13], [0, 28.6, 0], BRICKLIT);
          for (let j = 0; j < 4; j++) g.extrude([[-2.6, 0], [2.6, 0], [2.6, 8], [0, 5.6], [-2.6, 8]], 2.4, [(j - 1.5) * (w / 4), 30, 5], BRICKLIT);
        });
      }
    };
    wall(22.6, 66, 968);
    for (const [bearing, scale, round] of [[31.5, 2.2, false], [40.5, 2.3, false], [50, 2.5, false], [66.5, 2.6, true]] as const) k.at({ bearing, r: 962, y: 5, scale }, (g) => wallTower(g, round));
    // 牆內：元老院圓頂、鐘樓金頂與大克里姆林宮
    k.at({ bearing: 28, r: 1070, y: 8, scale: 1.7 }, (g) => {
      const yellow: Look = { color: 0xe8d090, light: 0xffd880, power: 0.45, windows: { on: 0.6, size: [5, 7], power: 0.7 } };
      g.box([88, 30, 30], [0, 0, 0], yellow);
      g.box([90, 1.6, 32], [0, 30, 0], WHITE);
      g.cylinder(13, 12.6, 12, [0, 30, 0], { ...yellow, windows: undefined }, 20);
      for (let i = 0; i < 14; i++) g.in({ turn: i * 25.7 }, (s) => s.cylinder(0.8, 0.7, 11, [0, 31, 13], WHITE, 6));
      g.dome(13.4, [0, 42, 0], ROOF, 9, 20);
      g.bar([0, 50, 0], [0, 64, 0], 0.4, WHITE);
      g.extrude([[0, 0], [9, 0.6], [9, 5.4], [0, 5]], 0.3, [0, 58, 0], { color: 0xd8dce8, light: 0xffffff, power: 0.4, wash: 'even' });
    });
    k.at({ bearing: 43.5, r: 1090, y: 8, scale: 2.3 }, goldenDomes);
    k.at({ bearing: 57.5, r: 1090, y: 8, scale: 1.7 }, (g) => {
      const cream: Look = { color: 0xf0e0b0, light: 0xffe0a0, power: 0.5 };
      g.box([124, 32, 34], [0, 0, 0], cream);
      for (const y of [3, 13, 23]) for (let i = 0; i < 20; i++) panel(g, 3, 6.6, [-57 + i * 6, y, 17.2], GLOW);
      for (let i = 0; i <= 20; i++) g.box([1, 32, 0.8], [-60 + i * 6, 0, 17.2], WHITE);
      g.box([126, 1.4, 36], [0, 32, 0], WHITE);
      g.cylinder(22, 14, 9, [0, 33.4, 0], ROOF, 4);
      for (let i = 0; i < 5; i++) g.extrude([[-2.6, 0], [2.6, 0], [2.6, 3], [0, 5.6], [-2.6, 3]], 1, [-12 + i * 6, 33, 17], WHITE);
    });
    k.at({ bearing: -22, r: 965, y: 5, turn: 5, scale: 1.12 }, arcadeStore);
    k.at({ bearing: -43.5, r: 1260, y: 6, scale: 1.22 }, university);
    k.at({ bearing: -71, r: 1240, y: 5, scale: 1.05 }, towers);

    const paint = [0xc8b490, 0xb8a078, 0xd0a888, 0xa89880, 0xc0b8a8];
    const snowRoof = 0xf4f8ff;
    k.blocks({ from: -96, to: 96, count: 84, r: [940, 1180], height: [24, 46], width: [30, 54], bias: 1.2, colors: paint, roof: 'hip', roofColor: snowRoof, light: 0xffc890, power: 0.15, windows: { on: 0.42, size: [5.6, 7], power: 0.75 }, clear: [[-10, 13], [-31, -13], [14.5, 70], [-80, -62], [-53, -34]] });
    k.blocks({ from: -34, to: 26, count: 40, r: [1220, 1420], height: [36, 74], width: [36, 60], bias: 1.4, colors: paint, roof: 'hip', roofColor: snowRoof, light: 0xffc890, power: 0.1, windows: { on: 0.4, size: [7, 7] }, clear: [[-6, 7]] });
    k.blocks({ from: 66, to: 100, count: 22, r: [1160, 1400], height: [60, 130], width: [30, 50], colors: [0x8a90a0, 0x9a9aa8], windows: { on: 0.42, size: [6, 6] }, beacon: true });
    k.blocks({ from: -60, to: -26, count: 16, r: [980, 1080], height: [18, 30], width: [34, 56], colors: paint, roof: 'hip', roofColor: snowRoof, light: 0xffc890, power: 0.14, clear: [[-31, -13]] });
    k.blocks({ from: 96, to: 264, count: 60, height: [26, 64], width: [30, 52], colors: paint, roof: 'hip', roofColor: snowRoof });
    // 覆雪的雲杉
    k.trees({ from: 23, to: 66, count: 30, r: [925, 945], size: [15, 24], kind: 'pine', color: 0x5a8088, light: 0xc0d8f0, power: 0.1 });
    k.trees({ from: -62, to: -32, count: 24, r: [885, 940], size: [14, 24], kind: 'pine', color: 0x6a8c96, light: 0xc0d8f0, power: 0.08 });
    k.trees({ from: 70, to: 290, count: 30, size: [16, 26], kind: 'pine', color: 0x5a7a86 });
    k.quay({ step: 1.8 });
  },
});
