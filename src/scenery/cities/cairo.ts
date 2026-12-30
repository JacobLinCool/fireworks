import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const SAND: Look = { color: 0xd8ac70, light: 0xffb860, power: 0.42 };
const PALE: Look = { color: 0xe8cfa0, light: 0xffd898, power: 0.5 };
const STONE: Look = { color: 0xc8a070, light: 0xffb468, power: 0.42 };
const MARBLE: Look = { color: 0xdcd0b8, light: 0xffe0b0, power: 0.46 };
const LEAD: Look = { color: 0xb8c4cc, light: 0xd0f0e8, power: 0.42 };

/** 金字塔：一層層石塊往上收。casing 大於 0 時，頂端保留一截光滑的外層石灰岩 */
function pyramid(g: Pen, base: number, h: number, layers: number, power: number, casing = 0) {
  const stop = Math.round(layers * (1 - casing));
  for (let i = 0; i < stop; i++) {
    const w = base * (1 - i / layers);
    const jitter = () => (g.random() - 0.5) * base * 0.006;
    // 光從下往上打，越高越暗
    g.in({ at: [jitter(), 0, jitter()] }, (s) => s.box([w, h / layers + 0.3, w], [0, (h * i) / layers, 0], { color: i % 3 ? 0xcfa468 : 0xb88c54, light: 0xffb254, power: power * (1 - (i / layers) * 0.55), wash: 'even' }));
  }
  if (!casing) return;
  const y = (h * stop) / layers;
  const w = base * casing * 1.05;
  const cap: Look = { color: 0xf0dfc0, light: 0xffe2b0, power: power * 0.85, wash: 'even' };
  g.cylinder(w / Math.SQRT2, 0, h - y + 1, [0, y, 0], cap, 4);
  // 外層下緣剝落得參差不齊
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (let i = 0; i < 11; i++) {
        const drop = 2 + s.random() * h * 0.045;
        const x = ((i + 0.5) / 11 - 0.5) * w;
        s.mesh(new THREE.PlaneGeometry(w / 11, drop), cap, [x, y - drop / 2 + 0.6, w / 2 + 1.2 + drop * 0.45]);
      }
    });
}

/** 獅身人面像：法老的頭與頭巾、風化成一層層的胸口、伏臥的獅身與前伸的雙掌 */
function sphinx(g: Pen) {
  const body: Look = { color: 0xc89a60, light: 0xffb45c, power: 0.5 };
  const face: Look = { color: 0xd8ac74, light: 0xffc070, power: 0.5, wash: 'even' };
  // 獅身：側面輪廓往左右拉出厚度，中段略低、臀部隆起
  g.in({ turn: -90 }, (s) => {
    const side: Point[] = [[8, 0], [9, 12], [2, 12.6], [-8, 11.4], [-22, 10.8], [-30, 12], [-37, 12.4], [-42, 10], [-44, 5], [-44, 0]];
    s.extrude(side, 15, [0, 0, 0], body);
    s.extrude(side.map(([x, y]): Point => [x * 0.98, y * 0.76]), 18, [0, 0, 0], { ...body, color: 0xb0824c });
    s.extrude(side.map(([x, y]): Point => [x * 0.99, y * 0.36]), 20.6, [0, 0, 0], body);
  });
  for (const x of [-1, 1]) {
    g.in({ at: [x * 7.5, 0, -34], scale: [0.5, 0.9, 1.15] }, (s) => s.dome(9.5, [0, 0, 0], body, 9.5, 12)); // 後腿
    // 前掌：長長的方形，前端圓鈍並分出腳趾
    g.box([5, 4.2, 26], [x * 6.6, 0, 20], body);
    g.box([3.6, 5.4, 20], [x * 6.6, 0, 17], { ...body, color: 0xb0824c });
    for (const t of [-1.7, 0, 1.7]) g.ball(1.55, [x * 6.6 + t, 1.7, 33.4], body, 8);
    g.box([1.6, 2.4, 60], [x * 10.4, 0, -10], { ...body, color: 0xb0824c });
  }
  // 胸口：岩層軟硬不同，風化出一圈圈凹槽
  const strata: Point[] = [[10.4, 0], [10.6, 2], [9.6, 2.6], [9.8, 4.6], [8.9, 5.2], [9.1, 7.2], [8.1, 7.8], [8.2, 9.6], [7.2, 10.2], [6.9, 11.6], [5.8, 12.2], [5.2, 13.4], [4, 14.2], [3.6, 15]];
  g.in({ at: [0, 0, 4.4], scale: [0.95, 1, 0.82] }, (s) => s.lathe(strata, [0, 0, 0], body, 14));
  g.box([3, 7, 1], [0, 0, 13.6], { ...PALE, power: 0.35 }); // 兩掌之間的石碑
  // 頭巾：頂部圓平，兩側往下張開成三角形，垂在肩上
  const nemes: Point[] = [[-4.4, 14.6], [-5.6, 12.6], [-8.8, 12.8], [-8.5, 14.6], [-7.6, 17.6], [-6.4, 20.6], [-5, 22.6], [-2.6, 23.6], [2.6, 23.6], [5, 22.6], [6.4, 20.6], [7.6, 17.6], [8.5, 14.6], [8.8, 12.8], [5.6, 12.6], [4.4, 14.6]];
  g.extrude(nemes, 3.4, [0, 0, 4.8], { ...body, power: 0.42 });
  g.extrude(nemes.map(([x, y]): Point => [x * 0.82, 18 + (y - 18) * 0.94]), 8, [0, 0, 2.4], body);
  const groove: Look = { color: 0x94683a, light: 0xd88c40, power: 0.24, wash: 'even' };
  for (let i = 0; i < 7; i++) for (const x of [-1, 1]) g.box([2.9 - i * 0.22, 0.3, 0.4], [x * (7 - i * 0.24), 13.6 + i * 1.02, 6.45], groove);
  // 臉：寬額、方下巴，眼睛深陷，鼻子已經缺損
  const carved: Look = { color: 0x7c5834, light: 0xb87840, power: 0.17, wash: 'even' };
  // 頭巾蓋住額頭以上，臉才不會像一張貼上去的面具
  g.in({ at: [0, 21.4, 5.2], scale: [1, 1, 0.82] }, (s) => s.dome(4.9, [0, 0, 0], body, 2.5, 20));
  g.in({ at: [0, 17.7, 5.8], scale: [0.96, 0.9, 0.78] }, (s) => s.ball(4.7, [0, 0, 0], face, 18));
  g.in({ at: [0, 13.6, 5.9], scale: [1, 1, 0.8] }, (s) => s.cylinder(3.1, 4.5, 4.8, [0, 0, 0], face, 12));
  g.in({ at: [0, 20.7, 5.2], scale: [1, 1, 0.82] }, (s) => s.cylinder(4.9, 4.6, 0.9, [0, 0, 0], { ...body, power: 0.62 }, 20));
  for (const x of [-1, 1]) {
    g.in({ at: [x * 1.85, 18.45, 8.95], scale: [1.25, 0.46, 0.5] }, (s) => s.ball(0.8, [0, 0, 0], carved, 8));
    g.in({ at: [x * 1.9, 19.1, 8.95], turn: x * 24 }, (s) => s.box([2.7, 0.5, 0.9], [0, 0, 0], { ...body, power: 0.34, wash: 'even' }));
    g.box([0.9, 2.8, 1.8], [x * 5, 17.2, 5.6], face);
  }
  g.extrude([[-1.05, 16.5], [1.05, 16.5], [0.5, 19], [-0.5, 19]], 0.6, [0, 0, 9.35], { ...face, power: 0.38 });
  g.in({ at: [0, 15.3, 9.05], scale: [1.9, 0.26, 0.5] }, (s) => s.ball(0.8, [0, 0, 0], carved, 8));
}

/** 開羅塔：交叉的格條像蓮花莖往上收，頂端再微微張開 */
function cairoTower(g: Pen) {
  const h = 214;
  const radius = (t: number) => 19 - 8.5 * t + 4.5 * Math.max(0, (t - 0.86) / 0.14) ** 2;
  const core: Look = { color: 0x5a4a5c, light: 0xb890d8, power: 0.2, wash: 'even' };
  g.lathe(Array.from({ length: 9 }, (_, i): Point => [radius(i / 8) * 0.84, 18 + (i / 8) * h]), [0, 0, 0], core, 20);
  const n = 16;
  const rows = 20;
  for (let i = 0; i < rows; i++) {
    const t = i / rows;
    const look: Look = { color: 0xf0d8b8, light: t < 0.35 ? 0xf0e4ff : t < 0.7 ? 0xd8b8ff : 0xb880ff, power: 0.8, wash: 'even' };
    const p = (row: number, k: number): Vec3 => {
      const a = ((k + (row % 2) / 2) / n) * Math.PI * 2;
      const q = radius(row / rows);
      return [Math.cos(a) * q, 18 + (row / rows) * h, Math.sin(a) * q];
    };
    for (let k = 0; k < n; k++) {
      g.bar(p(i, k), p(i + 1, k), 0.85, look, 3);
      g.bar(p(i, k), p(i + 1, k + (i % 2 ? 1 : -1)), 0.85, look, 3);
    }
  }
  // 蓮瓣狀的頂端與圓筒觀景樓層
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    g.bar([Math.cos(a) * 15, 230, Math.sin(a) * 15], [Math.cos(a) * 18, 240, Math.sin(a) * 18], 0.9, { color: 0xf0d8b8, light: 0xd8a0ff, power: 1, wash: 'even' }, 4);
  }
  g.cylinder(11.5, 11.5, 20, [0, 230, 0], { color: 0x8a6448, light: 0xffb060, power: 0.5, windows: { color: 0xffe0a0, on: 0.9, size: [4, 5], power: 0.9 } }, 20);
  g.dome(11.5, [0, 250, 0], { color: 0xd8b890, light: 0xffc890, power: 0.5 }, 9, 18);
  g.cylinder(2.4, 2, 9, [0, 258, 0], PALE, 8);
  g.ball(3, [0, 269, 0], { ...PALE, power: 1, wash: 'even' }, 10);
  g.cylinder(1.3, 0.5, 34, [0, 270, 0], { color: 0xf0e8f0, light: 0xf4e8ff, power: 0.8, wash: 'even' }, 6);
  g.lamps([[0, 306, 0]], 0xff3b2a, 7, true);
  g.box([54, 22, 40], [0, 0, 0], { color: 0xc09070, light: 0xffb880, power: 0.42 });
  g.box([34, 17, 1.5], [0, 0, 20.4], { color: 0x2c4448, light: 0xa8e0d8, power: 0.35, wash: 'down' });
}

/** 馬木路克式宣禮塔：方形、八角、圓形三段，中間有露臺，頂上是球莖與新月 */
function minaret(g: Pen, h: number, look = STONE) {
  const r = h * 0.075;
  g.cylinder(r * 1.45, r * 1.35, h * 0.42, [0, 0, 0], look, 4);
  const balcony = (y: number, q: number) => {
    g.cylinder(q * 0.95, q * 1.45, h * 0.025, [0, y - h * 0.025, 0], look, 8);
    g.cylinder(q * 1.5, q * 1.5, h * 0.022, [0, y, 0], { ...PALE, power: 0.8, wash: 'even' }, 8);
  };
  g.cylinder(r * 0.95, r * 0.9, h * 0.26, [0, h * 0.42, 0], look, 8);
  balcony(h * 0.43, r * 0.95);
  g.cylinder(r * 0.68, r * 0.62, h * 0.16, [0, h * 0.68, 0], look, 10);
  balcony(h * 0.68, r * 0.8);
  balcony(h * 0.84, r * 0.6);
  g.cylinder(r * 0.4, r * 0.36, h * 0.05, [0, h * 0.86, 0], look, 8);
  g.lathe([[r * 0.36, 0], [r * 0.6, h * 0.025], [r * 0.5, h * 0.05], [r * 0.14, h * 0.08], [r * 0.06, h * 0.12]], [0, h * 0.9, 0], PALE, 10);
}

/** 薩拉丁城堡與穆罕默德阿里清真寺：大圓頂、四面半圓頂，兩座極細的鉛筆形宣禮塔 */
function citadel(g: Pen) {
  // 土丘與城牆
  g.in({ scale: [1, 1, 0.55] }, (s) => s.cylinder(196, 158, 34, [0, 0, 0], { color: 0x8a6a48, light: 0xffa850, power: 0.14 }, 24));
  const wall: Look = { color: 0xb89060, light: 0xffac58, power: 0.4 };
  for (let i = 0; i < 12; i++) {
    const at = (k: number): Vec3 => {
      const a = Math.PI * (0.04 + (k / 12) * 0.92);
      return [Math.cos(a) * 166, 20, Math.sin(a) * 94];
    };
    const [p, q] = [at(i), at(i + 1)];
    const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
    g.in({ at: [(p[0] + q[0]) / 2, 20, (p[2] + q[2]) / 2], turn: (-Math.atan2(q[2] - p[2], q[0] - p[0]) * 180) / Math.PI }, (s) => {
      s.box([l, 24, 5], [0, 0, 0], wall);
      for (let k = 0; k < 7; k++) s.box([l / 15, 3, 5], [(k / 7 - 0.43) * l, 24, 0], wall);
    });
    if (i % 2 === 0) {
      g.cylinder(9, 8.4, 30, p, wall, 12);
      g.cylinder(9.4, 9.4, 3, [p[0], 50, p[2]], { ...PALE, power: 0.4 }, 12);
    }
  }
  g.in({ at: [14, 36, 0], scale: 1.75 }, (m) => {
    const hall: Look = { ...MARBLE, windows: { color: 0xffe0a0, on: 0.5, size: [6.5, 11], power: 0.7 } };
    m.box([54, 24, 54], [0, 0, 0], hall);
    m.box([56, 1.6, 56], [0, 24, 0], PALE);
    m.box([30, 12, 30], [0, 24, 0], MARBLE);
    // 正面的大拱
    m.extrude([[-13, 0], [13, 0], ...Array.from({ length: 13 }, (_, i): Point => [Math.cos((i / 12) * Math.PI) * 13, 18 + Math.sin((i / 12) * Math.PI) * 10])], 4, [0, 0, 28], { ...MARBLE, power: 0.6 });
    m.extrude([[-9.5, 0], [9.5, 0], ...Array.from({ length: 13 }, (_, i): Point => [Math.cos((i / 12) * Math.PI) * 9.5, 17 + Math.sin((i / 12) * Math.PI) * 7])], 1, [0, 0, 30.4], { color: 0x9a7848, light: 0xffc878, power: 0.75, wash: 'even', windows: { color: 0xfff0c0, on: 0.6, size: [4.7, 6], power: 0.5 } });
    for (const [x, z] of [[0, 15], [0, -15], [15, 0], [-15, 0]] as const) {
      m.cylinder(12, 12, 2.4, [x, 24.5, z], MARBLE, 20);
      m.dome(11.6, [x, 26.8, z], LEAD, 9.4, 20);
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      m.cylinder(5.4, 5.4, 3, [x * 20, 25, z * 20], MARBLE, 14);
      m.dome(5.2, [x * 20, 28, z * 20], LEAD, 4.8, 14);
      m.cylinder(2.1, 2, 17, [x * 15.4, 29, z * 15.4], MARBLE, 8);
      m.dome(2.4, [x * 15.4, 46, z * 15.4], LEAD, 3.6, 8);
      m.cylinder(0.3, 0.2, 3.4, [x * 15.4, 49.4, z * 15.4], PALE, 4);
    }
    m.cylinder(12.4, 12, 6, [0, 36, 0], { ...MARBLE, windows: { color: 0xffe8b0, on: 1, size: [3.6, 5], power: 0.9 } }, 28);
    m.cylinder(12.8, 12.8, 0.9, [0, 42, 0], PALE, 28);
    m.dome(12.2, [0, 42.8, 0], LEAD, 11.4, 28);
    m.cylinder(0.5, 0.3, 6, [0, 54, 0], PALE, 5);
    // 左側的庭院：迴廊上一排小圓頂
    m.box([52, 11, 50], [-54, 0, 0], { ...MARBLE, power: 0.3 });
    m.arcade(52, 12.4, 3, 8, [-54, 0, 26], MARBLE, { open: 0.66 });
    for (let i = 0; i < 8; i++) m.dome(2.8, [-54 - 22.7 + i * 6.5, 12.4, 22.4], LEAD, 2.4, 10);
    m.box([8, 22, 8], [-54, 11, -16], MARBLE);
    m.cylinder(5, 1, 8, [-54, 33, -16], LEAD, 8);
    for (const x of [-29.5, 29.5]) {
      m.box([6.4, 26, 6.4], [x, 0, 27], MARBLE);
      m.cylinder(2.5, 2.2, 45, [x, 26, 27], { ...MARBLE, power: 0.7 }, 12);
      for (const y of [43, 57]) {
        m.cylinder(2.4, 3.6, 1.6, [x, y - 1.6, 27], MARBLE, 12);
        m.cylinder(3.7, 3.7, 1.3, [x, y, 27], { ...PALE, power: 0.9, wash: 'even' }, 12);
      }
      m.cylinder(2.3, 0.1, 15, [x, 71, 27], { ...LEAD, power: 0.6 }, 12);
      m.lamps([[x, 87.4, 27]], 0xd8ffe8, 3);
    }
  });
}

/** 尼羅河的三角帆船：一根長斜桁撐起一面高高的大帆 */
function felucca(g: Pen) {
  const hull: Look = { color: 0xe8e0d0, light: 0xffd8a0, power: 0.4, wash: 'even' };
  g.extrude([[-8, 2.4], [-6.6, 0], [5.6, 0], [8.6, 3]], 3.6, [0, 0, 0], hull);
  g.box([13, 0.7, 3.8], [0, 1.9, 0], { color: 0xb04028, light: 0xff7040, power: 0.4, wash: 'even' });
  g.bar([-2.6, 2, 0], [-2.6, 12.5, 0], 0.4, hull);
  const yard: Point[] = [[-8, 3.4], [8.4, 24]];
  g.bar([yard[0]![0], yard[0]![1], 0], [yard[1]![0], yard[1]![1], 0], 0.36, hull);
  g.extrude([[-7.6, 3.6], [6.8, 5.2], [7.5, 11], [8.3, 23.6]], 0.3, [0, 0, 0.3], { color: 0xf0e4cc, light: 0xffdca8, power: 0.5 });
  g.lamps([[-6, 4.6, 2], [5, 4.6, 2]], 0xffc070, 2.4);
}

/** 沙漠：從岸邊緩緩升高的起伏沙地，帶一點遺跡投射燈的餘光 */
function desert(k: Pen, from: number, to: number) {
  const nx = 40;
  const nz = 7;
  const point = (i: number, j: number) => {
    const b = ((from + ((to - from) * i) / nx) * Math.PI) / 180;
    const r = 874 + (j / nz) ** 1.3 * 700;
    const edge = Math.min(1, i / 6, (nx - i) / 6);
    const y = 5.2 + edge * (0.8 + j * 1.6 + (j ? Math.sin(i * 0.8 + j * 1.9) * 1.6 + Math.sin(i * 0.37 - j) * 2 : 0));
    return [Math.sin(b) * r, y, -Math.cos(b) * r];
  };
  const pos: number[] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
      for (const p of [a, b, c, c, b, d]) pos.push(...p);
    }
  k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xc09a60, light: 0xffc070, power: 0.12, wash: 'even' });
}

export default city({
  sky: { horizon: 0x34406a, zenith: 0x0a0e2a },
  echo: 'open',
  build(k) {
    k.land({ from: -30, to: 27, color: 0x7a5c3c, light: 0xffb060, power: 0.08 });
    k.land({ from: 27, to: 330, color: 0x3a3430, light: 0xffb060, power: 0.06 });
    k.hills({ from: -48, to: 48, r: 1750, height: 70, seed: 17, color: 0x4a3c3c });
    k.hills({ from: 48, to: 312, r: 2300, height: 110, seed: 6, color: 0x3a3448 });
    desert(k, -30, 27);
    // 三座金字塔方向一致，由右前往左後排開；中間那座地勢較高，看起來最高
    const axis = 17;
    k.at({ bearing: 11, r: 1190, y: 4, turn: 11 + axis }, (g) => pyramid(g, 268, 170, 40, 0.5));
    k.at({ bearing: -5.8, r: 1350, y: 16, turn: -5.8 + axis }, (g) => pyramid(g, 276, 185, 40, 0.46, 0.24));
    k.at({ bearing: -20, r: 1440, y: 14, turn: -20 + axis }, (g) => pyramid(g, 145, 89, 24, 0.44));
    // 王后的小金字塔
    for (const [bearing, r, w] of [[20.8, 1010, 38], [23, 1040, 40], [25.2, 1070, 42], [-25.4, 1340, 38], [-28, 1360, 38]] as const) k.at({ bearing, r, y: 4, turn: bearing + axis }, (g) => pyramid(g, w, w * 0.56, 8, 0.34));
    k.at({ bearing: 2.5, r: 980, y: 5, turn: 26, scale: 3 }, sphinx);
    // 圍住獅身人面像的矮牆、神廟遺跡與散落的石塊
    for (let i = 0; i < 60; i++) {
      const bearing = -27 + k.random() * 52;
      if (bearing > -4 && bearing < 7) continue;
      const s = 4 + k.random() * 11;
      k.at({ bearing, r: 885 + k.random() * 120, y: 5, turn: k.random() * 60 }, (g) => g.box([s * 1.7, s * 0.6, s], [0, 0, 0], { ...SAND, power: 0.24 }));
    }
    k.at({ bearing: -9.5, r: 905, y: 5, turn: 8 }, (g) => {
      for (let i = 0; i < 6; i++) g.box([5, 15, 5], [-32 + i * 13, 0, 0], STONE);
      g.box([72, 4, 6], [0, 15, 0], STONE);
      g.box([80, 9, 6], [0, 0, -18], { ...STONE, power: 0.28 });
    });
    k.at({ bearing: -43, r: 1090, y: 5, scale: 1 }, citadel);
    k.at({ bearing: 37, r: 985, y: 5, scale: 1.06 }, cairoTower);
    // 老開羅的宣禮塔與圓頂
    for (const [bearing, r, h] of [[-57, 960, 92], [-60, 1010, 78], [-68, 940, 86], [-79, 980, 100], [-88, 940, 82], [58, 960, 88], [73, 980, 80]] as const)
      k.at({ bearing, r, y: 5 }, (g) => {
        minaret(g, h);
        g.box([46, 26, 40], [34, 0, 0], { ...STONE, windows: { color: 0xffd890, on: 0.35, size: [7, 11], power: 0.6 } });
        for (let i = 0; i < 8; i++) g.cylinder(2.6, 0, 4.4, [14.5 + i * 5.6, 26, 19], STONE, 4);
        g.cylinder(13, 13, 7, [36, 26, 0], STONE, 16);
        g.lathe([[13, 0], [13.4, 5], [11.6, 11], [7, 17], [0, 21.5]], [36, 33, 0], { ...PALE, power: 0.42 }, 18);
        g.cylinder(0.6, 0.3, 7, [36, 54, 0], PALE, 4);
      });
    // 平頂的土黃色公寓，尼羅河西岸才有飯店高樓
    const mud = { colors: [0x9a7c5c, 0x84694e, 0xa88a68, 0x6c5a4c], light: 0xffb060, power: 0.1, windows: { color: 0xffca84, on: 0.4, size: [5.5, 5] as const } };
    k.blocks({ from: -100, to: -31, count: 70, r: [890, 1300], height: [16, 52], clear: [[-54, -32], [-61, -54], [-69, -64], [-80, -74], [-89, -84]], ...mud });
    k.blocks({ from: 29, to: 100, count: 74, r: [895, 1300], height: [18, 66], clear: [[34, 40], [57, 63], [72, 78]], ...mud });
    k.blocks({ from: 42, to: 70, count: 12, r: [1080, 1250], height: [90, 165], colors: [0x6a6470, 0x7a6c62], windows: { color: 0xffe0b0, on: 0.5 }, beacon: true });
    k.blocks({ from: 100, to: 260, count: 80, height: [16, 46], ...mud });
    const palm = { kind: 'palm' as const, color: 0x5a7a48, light: 0xffc070, power: 0.24, size: [14, 25] as const };
    k.trees({ from: -30, to: 26, count: 22, r: [880, 895], clear: [[-5, 9]], ...palm });
    k.trees({ from: -98, to: -31, count: 32, r: [882, 900], ...palm });
    k.trees({ from: 29, to: 98, count: 32, r: [882, 900], ...palm });
    k.trees({ from: 98, to: 262, count: 40, ...palm });
    for (const [bearing, r, turn] of [[-20, 760, 12], [-13, 815, -14], [19, 740, 10], [27, 820, -8], [-38, 790, 6], [46, 780, -16], [-58, 740, 0], [66, 800, 14], [8, 835, 170]] as const) k.at({ bearing, r, turn }, felucca);
    k.quay({ from: -98, to: -31 });
    k.quay({ from: 29, to: 262 });
    k.quay({ from: -29, to: 27, step: 3.5, y: 8, color: 0xffb060, size: 2.4 });
  },
});
