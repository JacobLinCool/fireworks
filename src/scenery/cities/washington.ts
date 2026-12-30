import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Vec3 } from '../kit';

const MARBLE: Look = { color: 0xf0ece4, light: 0xfff0d8, power: 0.25 };
const TRIM: Look = { ...MARBLE, power: 0.3, wash: 'even' };
const INNER: Look = { color: 0x9a8468, light: 0xffc27a, power: 0.6, wash: 'even' };

/** 華盛頓紀念碑：方尖碑，三分之一高處以上石材顏色略深，周圍一圈國旗 */
function monument(g: Pen) {
  const at = (y: number) => (16.8 - (6.3 * y) / 152) / Math.SQRT2;
  g.cylinder(58, 46, 5, [0, -5, 0], { color: 0x33503c, light: 0xffe0b0, power: 0.12 }, 40);
  g.cylinder(at(0), at(46), 46, [0, 0, 0], { color: 0xf6f2ea, light: 0xfff4e2, power: 0.38, wash: 'even' }, 4);
  g.cylinder(at(46), at(152.4), 106.4, [0, 46, 0], { color: 0xe6ddd0, light: 0xfff0dc, power: 0.38, wash: 'even' }, 4);
  g.cylinder(at(152.4), 0, 16.8, [0, 152.4, 0], { color: 0xf6f2ea, light: 0xfff4e2, power: 0.4, wash: 'even' }, 4);
  // 塔尖每面兩扇小窗，上方是紅色警示燈
  for (const turn of [0, 90, 180, 270]) g.in({ turn }, (s) => {
    for (const x of [-1.6, 1.6]) {
      s.in({ at: [x, 154.6, 5.06], lean: -17 }, (w) => w.box([0.9, 1, 0.3], [0, 0, 0], { color: 0x202028 }));
      s.lamps([[x * 0.8, 157.6, 4.6]], 0xff3b2a, 2.4, true);
    }
  });
  g.box([5, 7, 5], [0, 0, 8], MARBLE);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * 38, Math.sin(a) * 38];
    g.bar([x, 0, z], [x, 9, z], 0.22, { color: 0xffffff, light: 0xffffff, power: 0.7, wash: 'even' }, 4);
    g.box([2.4, 0.75, 0.2], [x + 1.3, 7.9, z], { color: 0xd83a40, light: 0xff5a5a, power: 0.6, wash: 'even' });
    g.box([2.4, 0.75, 0.2], [x + 1.3, 7.1, z], { color: 0xffffff, light: 0xffffff, power: 0.4, wash: 'even' });
    g.box([1.1, 0.9, 0.3], [x + 0.7, 7.8, z], { color: 0x3a5ac0, light: 0x5a80ff, power: 0.6, wash: 'even' });
  }
  g.lamps(Array.from({ length: 20 }, (_, i): Vec3 => [Math.cos((i / 20) * 6.283) * 41, 1, Math.sin((i / 20) * 6.283) * 41]), 0xffe4b8, 2);
}

/** 一排柱子，附上下的石條 */
function columns(g: Pen, x0: number, x1: number, count: number, y: number, h: number, z: number, r: number) {
  for (let i = 0; i < count; i++) {
    const x = count > 1 ? x0 + ((x1 - x0) * i) / (count - 1) : x0;
    g.cylinder(r, r * 0.84, h, [x, y, z], { ...MARBLE, power: 0.4 }, 8);
    g.box([r * 2.5, r * 0.7, r * 2.5], [x, y + h - r * 0.7, z], TRIM);
  }
}

/** 三角楣 */
function pediment(g: Pen, w: number, h: number, d: number, x: number, y: number, z: number) {
  g.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d, [x, y, z], { ...MARBLE, power: 0.4 });
  g.extrude([[-w * 0.42, h * 0.12], [w * 0.42, h * 0.12], [0, h * 0.86]], 0.3, [x, y, z + d / 2 + 0.1], { ...MARBLE, color: 0xc8bca8, power: 0.24 });
  for (const s of [-1, 1]) g.bar([x + (s * w) / 2, y, z + d / 2], [x, y + h, z + d / 2], 0.55, TRIM);
}

/** 國會大廈：中央大圓頂有兩圈列柱，左右是參議院與眾議院兩翼 */
function capitol(g: Pen) {
  // 夜裡大圓頂打白光，兩翼只有較暗的暖光，圓頂才會跳出來
  const wall: Look = { ...MARBLE, light: 0xffc27e, power: 0.17, windows: { color: 0xffd08a, on: 0.55, size: [5, 7.4], power: 0.6 } };
  // 階梯狀的基座與草坡
  g.box([250, 5, 92], [0, -9, 4], { color: 0x3a5540, light: 0xffe0b0, power: 0.12 });
  g.box([236, 5, 74], [0, -4, 0], { ...MARBLE, power: 0.32 });
  g.box([108, 21, 46], [0, 0, 0], wall);
  for (const s of [-1, 1]) {
    g.box([24, 18, 28], [s * 64, 0, -2], wall);
    g.box([44, 21, 58], [s * 93, 0, 0], wall);
    g.box([45.4, 1.4, 59.4], [s * 93, 21, 0], TRIM);
    g.box([20, 8, 6], [s * 93, 0, 31], { ...MARBLE, power: 0.4 });
    columns(g, s * 93 - 17, s * 93 + 17, 10, 8, 11, 32.6, 0.85);
    g.box([38, 7.6, 5], [s * 93, 0, 32], { ...MARBLE, power: 0.4 });
    g.box([38, 2.4, 6], [s * 93, 19, 32], TRIM);
    pediment(g, 38, 6, 6, s * 93, 21.4, 32);
    columns(g, s * 54, s * 75, 6, 7, 9, 13.4, 0.7);
  }
  g.box([109.6, 1.4, 47.6], [0, 21, 0], TRIM);
  g.box([60, 7, 10], [0, 0, 27], { ...MARBLE, power: 0.4 });
  columns(g, -28, 28, 14, 7, 12, 31, 0.9);
  g.box([60, 2.6, 10], [0, 19, 27.6], TRIM);
  pediment(g, 34, 7, 9, 0, 21.6, 28);
  for (let i = 0; i < 6; i++) g.box([48 - i * 1.6, 1.3, 2.4], [0, i * 1.2 - 1.4, 45 - i * 2.4], TRIM);
  // 兩側的淺圓頂
  for (const s of [-1, 1]) {
    g.cylinder(9, 9, 3, [s * 38, 22, 0], MARBLE, 20);
    g.dome(8.4, [s * 38, 25, 0], { ...MARBLE, power: 0.34 }, 4.6);
  }
  // 大圓頂：方座、下層列柱、上層鼓座，再往上是有肋的橢圓頂
  const lit: Look = { color: 0xf8f8f0, light: 0xf6fae8, power: 0.42, wash: 'even' };
  g.box([44, 6, 42], [0, 22, 0], MARBLE);
  g.cylinder(21.5, 20.6, 5, [0, 28, 0], MARBLE, 36);
  g.cylinder(15, 15, 12, [0, 33, 0], INNER, 28);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.cylinder(0.72, 0.62, 11, [Math.cos(a) * 18.8, 33, Math.sin(a) * 18.8], { ...lit, power: 0.5 }, 6);
  }
  g.cylinder(20.4, 20.4, 1.8, [0, 44, 0], lit, 36);
  g.cylinder(16.8, 16.4, 6, [0, 45.8, 0], { ...lit, power: 0.36 }, 36);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.in({ at: [Math.cos(a) * 16.7, 46.6, Math.sin(a) * 16.7], turn: 90 - (a * 180) / Math.PI }, (s) => s.box([1.7, 3.8, 0.4], [0, 0, 0], INNER));
  }
  g.cylinder(17.4, 17.4, 1.2, [0, 51.8, 0], lit, 36);
  const shell: [number, number][] = [[16, 0], [15.6, 3], [14.4, 7], [12.6, 11], [10, 14.6], [7, 17.4], [4.8, 18.6]];
  g.lathe(shell, [0, 53, 0], { ...lit, wash: 'up', power: 0.42 }, 36);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.tube(shell.map(([r, y]): Vec3 => [Math.cos(a) * (r + 0.15), 53 + y, Math.sin(a) * (r + 0.15)]), 0.36, { ...lit, power: 0.52 }, { sides: 3 });
  }
  g.cylinder(5.6, 5.4, 1.4, [0, 71.4, 0], lit, 20);
  g.cylinder(3, 3, 6.4, [0, 72.8, 0], { color: 0xffe0a0, light: 0xffd080, power: 1.1, wash: 'even' }, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.cylinder(0.34, 0.3, 6.4, [Math.cos(a) * 4, 72.8, Math.sin(a) * 4], lit, 5);
  }
  g.lathe([[4.8, 0], [4.6, 1], [2.6, 2.6], [1.6, 4], [1.3, 5]], [0, 79.2, 0], lit, 16);
  g.lathe([[0.9, 0], [1.1, 1.4], [0.8, 3.4], [0.5, 4.6], [0.6, 5.2], [0, 6]], [0, 84.2, 0], { color: 0x7a8a80, light: 0xfff0d0, power: 0.5 }, 8);
}

/** 林肯紀念堂：三十六根柱子圍成的長方形神殿，屋頂上有一層內縮的矮牆 */
function lincoln(g: Pen) {
  for (let i = 0; i < 6; i++) g.box([74 - i * 2.4, 1.1, 54 - i * 2.4], [0, i * 1.1 - 1, 0], { ...MARBLE, power: 0.3, wash: 'even' });
  for (let i = 0; i < 7; i++) g.box([24, 0.9, 1.6], [0, i * 0.82 - 1, 33 - i * 1.5], TRIM);
  const y = 5.4;
  g.box([42, 13, 24], [0, y, -1], { ...INNER, color: 0xc8b89c, power: 0.4 });
  // 正面中央開口裡的坐像
  g.box([13, 12, 0.6], [0, y, 11.2], { color: 0x8a6a40, light: 0xffc070, power: 0.85, wash: 'even' });
  const statue: Look = { color: 0xf0e8d8, light: 0xffeac8, power: 0.26, wash: 'even' };
  g.box([5, 2.4, 1.4], [0, y, 12], statue);
  g.box([4.4, 2.8, 1.4], [0, y + 2.4, 12], statue);
  g.box([2.6, 2.6, 1.2], [0, y + 4.6, 12], statue);
  g.ball(0.8, [0, y + 8, 12], statue, 8);
  for (const s of [-1, 1]) g.box([0.8, 4, 1.4], [s * 2.2, y + 1.6, 12.4], statue);
  // 正面十二根，兩側各八根
  const col = (x: number, z: number) => {
    g.cylinder(1.18, 0.94, 12.6, [x, y, z], { ...MARBLE, power: 0.4 }, 10);
    g.box([2.7, 0.7, 2.7], [x, y + 12.6, z], TRIM);
  };
  for (let i = 0; i < 12; i++) for (const z of [-17, 17]) col(-27.5 + i * 5, z);
  for (let i = 1; i < 7; i++) for (const x of [-27.5, 27.5]) col(x, -17 + i * 4.86);
  g.box([58.6, 2.4, 37.6], [0, y + 13.3, 0], TRIM);
  g.box([60, 1, 39], [0, y + 15.7, 0], { ...TRIM, power: 0.4 });
  // 飾帶上一塊塊的州名位置，只做成圓形花環
  for (let i = 0; i < 19; i++) g.box([1.3, 1.3, 0.3], [-27 + i * 3, y + 13.9, 18.9], { color: 0xc8bca8, light: 0xffe0b0, power: 0.3 });
  g.box([48, 5, 28], [0, y + 16.7, 0], { ...MARBLE, power: 0.28 });
  g.box([49.4, 1, 29.4], [0, y + 21.7, 0], TRIM);
}

/** 傑佛遜紀念堂：圓形列柱與低圓頂，正面有三角楣門廊 */
function jefferson(g: Pen) {
  for (let i = 0; i < 5; i++) g.cylinder(37 - i * 1.8, 37 - i * 1.8, 1.2, [0, i * 1.2 - 1, 0], { ...MARBLE, power: 0.28, wash: 'even' }, 40);
  for (let i = 0; i < 7; i++) g.box([26, 0.9, 1.8], [0, i * 0.85 - 1, 41 - i * 1.7], TRIM);
  const y = 5;
  g.cylinder(17, 17, 13, [0, y, 0], { ...INNER, power: 0.34 }, 28);
  g.box([9, 11.5, 0.6], [0, y, 17], { color: 0x9a6a38, light: 0xffc070, power: 0.95, wash: 'even' });
  g.lathe([[1.6, 0], [1.6, 1.6], [0.9, 1.7], [1, 4], [1.15, 5.6], [0.4, 6.4], [0.6, 7], [0, 7.8]], [0, y, 17.8], { color: 0x3a3028, light: 0xffc890, power: 0.2 }, 8);
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.4) continue;
    g.cylinder(0.98, 0.8, 12.6, [Math.cos(a) * 24, y, Math.sin(a) * 24], { ...MARBLE, power: 0.4 }, 8);
  }
  g.lathe([[22, 0], [25.8, 0], [25.8, 3], [26.6, 3.2], [26.6, 4], [22, 4]], [0, y + 12.6, 0], TRIM, 40);
  g.cylinder(22, 21.6, 4.4, [0, y + 16.6, 0], { ...MARBLE, power: 0.28 }, 40);
  for (let i = 0; i < 3; i++) g.cylinder(21 - i * 1.1, 21 - i * 1.1, 0.8, [0, y + 21 + i * 0.8, 0], TRIM, 40);
  g.dome(18.6, [0, y + 23, 0], { color: 0xf4f0e8, light: 0xfff4e0, power: 0.34 }, 10.5, 36);
  for (const [n, z] of [[8, 33], [4, 28.5]] as const) for (let i = 0; i < n; i++) {
    const x = n === 8 ? -13 + (i * 26) / 7 : [-13, -9.3, 9.3, 13][i]!;
    g.cylinder(0.98, 0.8, 12.6, [x, y, z], { ...MARBLE, power: 0.42 }, 8);
  }
  g.box([29, 4, 14], [0, y + 12.6, 27.4], TRIM);
  pediment(g, 30, 5.6, 13, 0, y + 16.6, 27.6);
}

/** 白宮南面：中央往外凸的半圓柱廊、白色欄杆屋頂 */
function whiteHouse(g: Pen) {
  const wall: Look = { ...MARBLE, power: 0.44, windows: undefined };
  const pane: Look = { color: 0x8a6a40, light: 0xffd088, power: 0.85, wash: 'even' };
  g.box([52, 17, 26], [0, 0, 0], wall);
  g.box([53.4, 1, 27.4], [0, 15.4, 0], TRIM);
  for (let i = 0; i < 27; i++) g.box([0.7, 1.8, 0.5], [-26 + i * 2, 17, 13], TRIM);
  g.box([53, 0.5, 0.8], [0, 18.8, 13], TRIM);
  g.box([40, 3.4, 16], [0, 17, -2], { ...MARBLE, power: 0.3 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const [y, h] of [[1.2, 2.6], [5, 4], [11, 3]] as const) g.box([1.7, h, 0.3], [s * (10.6 + i * 4.2), y, 13.1], pane);
  g.cylinder(8.6, 8.6, 16, [0, 0, 11], wall, 20);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.18 + 0.16 * i);
    for (const [y, h] of [[5, 4], [11, 3]] as const) g.in({ at: [Math.cos(a) * 8.6, y, 11 + Math.sin(a) * 8.6], turn: 90 - (a * 180) / Math.PI }, (s) => s.box([1.6, h, 0.3], [0, 0, 0], pane));
  }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.06 + 0.176 * i);
    g.cylinder(0.72, 0.6, 12, [Math.cos(a) * 11, 3.4, 11 + Math.sin(a) * 11], { ...MARBLE, power: 0.7 }, 8);
  }
  g.cylinder(12, 12, 3.4, [0, 0, 11], { ...MARBLE, power: 0.4 }, 24);
  g.cylinder(12, 12, 0.7, [0, 9.2, 11], TRIM, 24);
  g.cylinder(12.2, 12.2, 1.6, [0, 15.4, 11], TRIM, 24);
  g.bar([0, 20, 0], [0, 31, 0], 0.28, { color: 0xffffff, light: 0xffffff, power: 0.8, wash: 'even' });
  for (let i = 0; i < 5; i++) g.box([5, 0.62, 0.2], [2.6, 27.6 + i * 0.62, 0], { color: i % 2 ? 0xffffff : 0xd83a40, light: i % 2 ? 0xffffff : 0xff5a5a, power: 0.5, wash: 'even' });
  g.box([2.2, 1.7, 0.4], [1.2, 29, 0], { color: 0x3a5ac0, light: 0x5a80ff, power: 0.5, wash: 'even' });
}

/** 史密森尼城堡：紅砂岩的不對稱塔樓 */
function castle(g: Pen) {
  const red: Look = { color: 0xa0503c, light: 0xff9a68, power: 0.42, windows: { color: 0xffd890, on: 0.5, size: [6, 9], power: 0.7 } };
  const roof: Look = { color: 0x4a4048, light: 0xffb088, power: 0.12 };
  g.box([110, 20, 24], [0, 0, 0], red);
  g.gable(112, 9, 26, [0, 20, 0], roof);
  for (const [x, z, w, h, tip] of [[-8, 14, 11, 44, 0], [9, 14, 9, 34, 13], [-56, 4, 13, 30, 10], [56, 4, 14, 28, 0], [30, -10, 8, 40, 12], [-30, 12, 7, 27, 9]] as const) {
    g.box([w, h, w], [x, 0, z], red);
    if (tip) g.cylinder(w * 0.74, 0, tip, [x, h, z], roof, 4);
    else for (const dx of [-1, 0, 1]) g.box([w * 0.22, 3, w], [x + dx * w * 0.38, h, z], red);
  }
}

/** 聯邦機關大樓：低矮、方正的淺色石樓，樓高不超過國會 */
function offices(k: Kit, from: number, to: number, count: number, r: readonly [number, number], clear: [number, number][]) {
  const rand = k.random;
  for (let i = 0; i < count; i++) {
    const b = from + ((to - from) * (i + 0.2 + rand() * 0.6)) / count;
    const d = r[0] + (r[1] - r[0]) * rand();
    const [w, h] = [50 + rand() * 44, 22 + rand() * 20];
    const m = (w / d) * 32;
    if (clear.some(([p, q]) => b + m > p && b - m < q)) continue;
    const stone: Look = { color: [0xd0c6b4, 0xb8ac9a, 0xc4b8a8, 0xa08a78][i % 4]!, light: 0xffd8a8, power: 0.15, windows: { color: 0xffdca0, on: 0.42, size: [5, 5.4], power: 0.7 } };
    k.at({ bearing: b, r: d, y: 4, turn: (rand() - 0.5) * 10 }, (g) => {
      g.box([w, h, 30], [0, 0, 0], stone);
      g.box([w + 2, 1.6, 32], [0, h, 0], { ...stone, windows: undefined, power: 0.36, wash: 'even' });
      if (i % 3 === 0) g.gable(w * 0.98, 8, 30, [0, h + 1.6, 0], { color: 0x9a5038, light: 0xff9a70, power: 0.12 });
      else g.box([w * 0.6, 6, 18], [0, h + 1.6, 0], stone);
      if (i % 3 === 1) {
        const n = 8;
        for (let c = 0; c < n; c++) g.cylinder(1.3, 1.1, h * 0.7, [-w * 0.22 + (c * w * 0.44) / (n - 1), h * 0.16, 17], { ...MARBLE, power: 0.4 }, 6);
      }
    });
  }
}

/** 櫻花樹：深色枝幹撐開三團高低不同、往外垂的花 */
function cherries(k: Kit, count: number, clear: [number, number][]) {
  const rand = k.random;
  const pinks = [[0xf4b8cc, 0xffb4d0], [0xffd4e0, 0xffd4e4], [0xf8c4d4, 0xffc4d8]] as const;
  for (let i = 0; i < count; i++) {
    const bearing = -66 + (132 * (i + rand())) / count;
    if (clear.some(([p, q]) => bearing > p && bearing < q)) continue;
    const s = 12 + rand() * 6;
    k.at({ bearing, r: 880 + rand() * 24, y: 4, turn: rand() * 120 }, (g) => {
      const bark: Look = { color: 0x4a3438, light: 0xffc0c8, power: 0.12 };
      for (const [n, x, y, z, r] of [[0, -0.34, 0.56, 0.08, 0.32], [1, 0.32, 0.6, -0.1, 0.34], [2, 0.02, 0.78, 0.1, 0.33]] as const) {
        const [color, light] = pinks[(i + n) % 3]!;
        g.bar([0, 0, 0], [x * s * 0.8, y * s, z * s], s * 0.035, bark, 3);
        g.mesh(new THREE.IcosahedronGeometry(r * s, 0).scale(1.15, 0.78, 1.05).rotateY(i + n), { color, light, power: 0.34 - n * 0.04, wash: n === 2 ? 'even' : 'down' }, [x * s, y * s, z * s]);
      }
    });
  }
}

export default city({
  sky: { horizon: 0x2e3e6a },
  echo: 'open',
  build(k) {
    k.land({ color: 0x2a3a34 });
    k.hills({ r: 2300, height: 110, seed: 12, color: 0x263450 });
    k.at({ bearing: -2, r: 1000, y: 14, scale: 2.3 }, monument);
    k.at({ bearing: 21.5, r: 1090, y: 22, scale: 1.85 }, capitol);
    k.at({ bearing: -21, r: 960, y: 9, scale: 3 }, lincoln);
    k.at({ bearing: -41, r: 955, y: 9, scale: 2.7 }, jefferson);
    k.at({ bearing: 45, r: 970, y: 8, scale: 2.7 }, whiteHouse);
    k.at({ bearing: 60, r: 980, y: 5, scale: 1.3 }, castle);
    const clear: [number, number][] = [[-7, 3], [7, 36], [-28.5, -13.5], [-48, -34], [38, 52], [54, 66]];
    offices(k, -100, 100, 46, [1000, 1090], clear);
    offices(k, -100, 100, 60, [1160, 1330], [[7, 36], [-4, 0]]);
    offices(k, 100, 260, 34, [1160, 1300], []);
    // 潮汐湖畔的櫻花，下面有燈照著
    cherries(k, 92, [[-25, -17], [-44.6, -37.4]]);
    k.trees({ from: -100, to: 100, count: 150, r: [905, 1000], size: [12, 20], color: 0x24483a, clear });
    k.trees({ from: 66, to: 294, count: 170, size: [12, 22], color: 0x234236 });
    k.quay({ step: 1.8, color: 0xffd8a0 });
  },
});
