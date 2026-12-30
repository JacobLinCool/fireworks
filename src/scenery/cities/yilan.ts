import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** 龜山島的稜線，從龜尾到龜首：緩坡升到龜甲最高處，凹下去，接一段平臺，最後是陡直的龜首懸崖 */
const TURTLE: Point[] = [
  [-1, 0], [-0.985, 0.03], [-0.9, 0.14], [-0.78, 0.25], [-0.66, 0.37], [-0.52, 0.5], [-0.4, 0.63], [-0.28, 0.75], [-0.17, 0.86], [-0.08, 0.97], [-0.03, 1], [0.03, 0.985],
  [0.12, 0.9], [0.22, 0.79], [0.3, 0.73], [0.36, 0.7], [0.42, 0.735], [0.5, 0.745], [0.57, 0.71], [0.64, 0.74], [0.72, 0.7], [0.78, 0.71], [0.835, 0.72], [0.87, 0.6], [0.91, 0.43], [0.95, 0.3], [0.975, 0.12], [1, 0],
];

function turtleIsland(g: Pen, w: number, h: number) {
  const n = 132;
  const m = 20;
  const ridge = (u: number) => {
    const i = Math.max(1, TURTLE.findIndex((p) => p[0] >= u));
    const [p, q] = [TURTLE[i - 1]!, TURTLE[i]!];
    return p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]);
  };
  // 前坡的山溝：幾層疊起來的雜訊，順著坡面拉長，看起來才不像條紋
  const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
  const noise = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [a, b] = [x - i, y - j].map((f) => f * f * (3 - 2 * f)) as [number, number];
    return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
  };
  const point = (i: number, j: number) => {
    const u = -1 + (i / n) * 2;
    const t = j / m;
    const fan = (u + 0.03) / (1.3 - 0.75 * t);
    const crest = (f: number, k: number) => 1 - Math.abs(noise(fan * f + noise(u * 5, t * 3) * 1.4, t * k + f) * 2 - 1);
    const gully = (crest(7, 1.6) * 40 + crest(17, 3) * 17 + noise(u * 46, t * 14) * 6 - 30) * Math.sin(t * Math.PI) ** 0.7;
    return new THREE.Vector3((u * w) / 2, ridge(u) * h * t ** 0.8, (1 - t) * 170 * Math.sqrt(Math.max(0, 1 - u * u)) + gully);
  };
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = point(i, j); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; index.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); }
  const land = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  land.setIndex(index);
  land.computeVertexNormals();
  // 龜首是裸露的岩壁，顏色比長滿樹的龜甲淺
  const cut = Math.round(n * 0.885);
  for (const [from, to, color] of [[0, cut, 0x5c8a80], [cut, n, 0x7e8f88]] as const) {
    const part = land.clone().setIndex(index.slice(from * m * 6, to * m * 6));
    g.mesh(part, { color, light: 0x6aa0d0, power: 0.075, wash: 'even' });
  }
  // 稜線被月光勾出一道細邊
  g.tube(Array.from({ length: n + 1 }, (_, i): Vec3 => { const p = point(i, m); return [p.x, p.y, p.z]; }), 0.9, { color: 0xb8d8f0, light: 0x9fd0ff, power: 0.6, wash: 'even' }, { sides: 3 });
  // 岸邊小港的燈火與龜尾的沙嘴
  g.string([-w * 0.36, 7, 178], [-w * 0.12, 7, 186], 11, 0xffc070, 5);
  g.lamps([[-w * 0.49, 14, 20], [w * 0.405, h * 0.735, 6]], 0xff5040, 9, true);
}

/** 蘭陽博物館：仿單面山的斜插量體。石牆與玻璃帷幕一段段交錯，全都往左上傾斜 */
function lanyangMuseum(g: Pen) {
  const lean = (x: number, y: number): Point => [x - y * 0.33, y];
  // 每一段：底邊左右、頂邊左右高度、前後深度
  const slab = (a: number, b: number, ha: number, hb: number, d: number, look: Look, z = 0) => g.extrude([[a, 0], [b, 0], lean(b, hb), lean(a, ha)], d, [0, 0, z], look);
  const stone: Look = { color: 0xa8a29a, light: 0xffdab0, power: 0.32 };
  const dark: Look = { color: 0x7c7a7c, light: 0xffdcb8, power: 0.22 };
  const glass: Look = { color: 0x2a4c74, light: 0x4a94ff, power: 0.55, wash: 'even' };
  slab(-140, -118, 124, 117, 96, dark);
  slab(-118, -46, 117, 88, 88, glass);
  slab(-46, 78, 94, 57, 104, stone, 2);
  slab(78, 178, 50, 0.5, 90, glass);
  slab(150, 186, 9, 0.5, 98, dark);
  // 玻璃上的直櫺與橫線
  const frame: Look = { color: 0xc8d8ea, light: 0xcfe6ff, power: 0.7, wash: 'even' };
  for (let i = 0; i <= 9; i++) { const x = -118 + i * 8; const y = 117 - i * 3.2; const p = lean(x, y); g.bar([x, 0, 44.6], [p[0], p[1], 44.6], 0.6, frame, 3); }
  for (let i = 1; i < 10; i++) { const y = i * 10.5; const p = lean(-118, y); g.bar([p[0], y, 44.6], [p[0] + Math.min(72, (117 - y) * 2.4 + 6), y, 44.6], 0.5, frame, 3); }
  for (let i = 1; i <= 10; i++) { const x = 78 + i * 9.4; const y = 50 - i * 4.7; const p = lean(x, y); g.bar([x, 0, 45.6], [p[0], p[1], 45.6], 0.55, frame, 3); }
  // 石牆：深淺不一的石板拼成斜紋
  const tone = [0x6e6a68, 0xd0c6b4, 0x8c8478, 0xe0d8c8, 0x5a5a60];
  for (let r = 0; r < 11; r++)
    for (let c = 0; c < 15; c++) {
      const [x, y] = [-44 + c * 8.1, 2 + r * 8.2];
      if (y + 7 > 93 - (x + 46) * 0.298 - 2 || g.random() < 0.3) continue;
      const w = 3 + g.random() * 4.6;
      g.extrude([lean(x, y), lean(x + w, y), lean(x + w, y + 7.4), lean(x, y + 7.4)], 0.9, [0, 0, 54.4], { color: tone[Math.floor(g.random() * 5)]!, light: 0xffcf98, power: [0.12, 0.5, 0.22, 0.62, 0.08][Math.floor(c * 7 + r * 3) % 5]! * (1 - y / 170), wash: 'even' });
    }
  g.extrude([lean(-2, 2), lean(30, 2), lean(24, 16), lean(6, 16)], 1.2, [0, 0, 54.6], { color: 0xffe0b0, light: 0xffdca0, power: 1, wash: 'even' }); // 開在石牆上的窗
  g.extrude([lean(-106, 1), lean(-82, 1), lean(-84, 17), lean(-104, 17)], 2, [0, 0, 45], { color: 0xffe0b0, light: 0xffd28a, power: 1.1, wash: 'even' }); // 入口
  // 頂緣的燈帶
  for (const [a, b, ha, hb, z] of [[-140, -46, 125, 89, 44], [-46, 78, 95, 58, 54], [78, 176, 51, 2, 45]] as const) {
    const [p, q] = [lean(a, ha), lean(b, hb)];
    g.bar([p[0], p[1], z], [q[0], q[1], z], 0.9, { color: 0xffffff, light: 0xfff0d8, power: 1, wash: 'even' });
  }
  g.box([400, 4, 130], [10, -3, 4], { color: 0x5a5a5e, light: 0xffd0a0, power: 0.3 });
  g.string([-150, 6, 66], [200, 6, 66], 18, 0xffe0b0, 2.6);
  // 旁邊的紅白帆布棚
  for (let i = 0; i < 7; i++) g.extrude([[214 + i * 15, 14], [226 + i * 15, 14], [222 + i * 15, 30]], 26, [0, 0, -10], { color: i % 2 ? 0xf0ece6 : 0xd83a2c, light: i % 2 ? 0xffffff : 0xff4a34, power: 0.55, wash: 'even' });
}

/** 田中央的農舍：兩三層樓、斜屋頂，四周一圈小樹 */
function farmhouse(g: Pen) {
  const h = 13 + g.random() * 9;
  g.box([54, 3, 42], [0, -1, 0], { color: 0x2c4030 });
  g.box([22, h, 16], [0, 2, 0], { color: [0xb8aca0, 0xa89890, 0xc4c0b8][Math.floor(g.random() * 3)]!, light: 0xffc080, power: 0.3, windows: { color: 0xffce8c, on: 0.45, size: [5.4, 5.4], power: 0.85 } });
  g.gable(26, 7, 19, [0, h + 2, 0], { color: [0x7a3a2c, 0x3a4a5a, 0x5a3a34][Math.floor(g.random() * 3)]! });
  for (const [x, z] of [[-22, 8], [-20, -12], [21, 10], [23, -9]] as const) g.cylinder(4, 0.8, 11, [x, 2, z], { color: 0x2a4a34, light: 0xffc080, power: 0.12 }, 5);
  g.lamps([[14, 9, 12]], 0xffd8a0, 4);
}

export default city({
  sky: { horizon: 0x2c4a78, zenith: 0x060b22 },
  echo: 'open',
  build(k) {
    // 海面從左前方一直開到右邊的海岸，龜山島就在正後方
    k.at({ bearing: -4, r: 1330 }, (g) => turtleIsland(g, 840, 216));
    k.land({ from: 19, to: 60, r: (b) => 918 + Math.max(0, 24 - b) * 14, color: 0x26352f });
    k.land({ from: 60, to: 262, color: 0x26322f });
    k.at({ bearing: 31, r: 975, y: 5, turn: -4, scale: 1.12 }, lanyangMuseum);
    k.hills({ r: 1420, ridge: [[17, 0], [21, 40], [27, 105], [34, 150], [41, 235], [49, 215], [58, 285], [68, 250], [80, 320], [94, 260], [104, 150], [112, 0]], color: 0x24414e, depth: 380, lights: 40 });
    k.hills({ from: 96, to: 262, r: 1900, height: 420, seed: 17, color: 0x253c62, lights: 60 });
    // 左邊是插秧前放滿水的稻田：只鋪田埂，田裡的水面會映出燈火
    const berm: Look = { color: 0x3a5a40, light: 0x9fd890, power: 0.1, wash: 'even' };
    const spot = (b: number, r: number): Vec3 => [Math.sin((b * Math.PI) / 180) * r, 0.5, -Math.cos((b * Math.PI) / 180) * r];
    for (let r = 640; r <= 1240; r += 60) for (let b = -100; b < -30; b += 5) k.bar(spot(b, r), spot(b + 5, r), r % 180 === 100 ? 3.2 : 1.9, berm, 3);
    for (let b = -100; b <= -30; b += 5) k.bar(spot(b, 640), spot(b, 1240), b % 20 ? 1.9 : 3.4, berm, 3);
    // 秧苗：一排排細小的綠色短列
    for (let i = 0; i < 260; i++) {
      const row = Math.floor(k.random() * 9);
      const col = Math.floor(k.random() * 14);
      if ((row * 5 + col * 3) % 4 === 0) continue; // 有幾塊田還沒插秧
      k.at({ bearing: -99 + col * 5 + 0.5 + k.random() * 3.2, r: 650 + row * 60 + Math.floor(k.random() * 6) * 8 }, (g) => g.box([17, 2.4, 1.2], [0, 0, 0], { color: 0x587c48, light: 0xc0d890, power: 0.05, wash: 'even' }));
    }
    for (let i = 0; i < 40; i++) {
      const r = 885 + k.random() * 340;
      k.at({ bearing: -98 + (i + k.random() * 0.6) * 1.7, r, y: 1, turn: k.random() * 60 - 30, scale: 1.25 + k.random() * 0.5 }, farmhouse);
    }
    for (const r of [820, 1060]) for (let b = -99; b < -31; b += 3.4) k.lamps([[...spot(b, r)].map((v, i) => (i === 1 ? 10 : v)) as unknown as Vec3], 0xffd090, 3);
    k.hills({ r: 1750, ridge: [[-104, 260], [-92, 330], [-84, 420], [-75, 390], [-66, 455], [-57, 370], [-49, 300], [-42, 190], [-35, 105], [-29, 40], [-25, 0]], color: 0x263c66, depth: 450, lights: 70, rough: 0.05 });
    k.land({ from: -100, to: -28, r: 1255, height: 3, color: 0x26352f });
    k.blocks({ from: -98, to: -44, count: 40, r: [1260, 1420], height: [14, 62], width: [18, 32], colors: [0x6a6668, 0x7a726a, 0x5a6070], windows: { color: 0xffd9a4, on: 0.45, size: [5, 5] } });
    // 夜釣小管的漁船，掛滿白亮的集魚燈
    for (const [b, r, t] of [[-21, 1010, 20], [-13, 780, -15], [-7, 1090, 160], [4, 860, 10], [11, 1060, 195], [16, 760, -25], [-25, 800, 170]] as const) k.at({ bearing: b, r, turn: t, scale: 1.25 }, (g) => {
      g.extrude([[-20, 0], [15, 0], [24, 8], [14, 6], [-20, 5]], 9, [0, 0, 0], { color: 0xd8e4ec, light: 0xdff4ff, power: 0.45, wash: 'even' });
      g.box([11, 8, 7], [-10, 5, 0], { color: 0xe8f0f4, light: 0xfff4dc, power: 0.5, windows: { on: 0.9, size: [3.4, 6] } });
      g.bar([8, 6, 0], [8, 19, 0], 0.5, { color: 0xb0b8c0 }, 3);
      g.string([-14, 15.5, 0], [8, 18, 0], 8, 0xe4fbff, 4.4);
    });
    // 烏石港的紅白燈塔
    for (const [b, c] of [[15.5, 0xff4030], [18.5, 0xf4f4f4]] as const) k.at({ bearing: b, r: 1000 }, (g) => {
      g.box([60, 8, 20], [14, -2, 0], { color: 0x5a6068 });
      g.lathe([[5.5, 0], [4, 26], [6, 27], [3.6, 30], [3.6, 36], [0, 40]], [0, 5, 0], { color: c, light: c, power: 0.6 }, 10);
      g.lamps([[0, 38, 0]], c === 0xff4030 ? 0xff4030 : 0x60ff90, 9, true);
    });
    k.blocks({ from: 42, to: 100, count: 46, r: [900, 1260], height: [14, 56], width: [20, 34], colors: [0x7a726a, 0x6a6668, 0x5a6070], windows: { color: 0xffd9a4, on: 0.5, size: [5, 5] } });
    k.blocks({ from: 100, to: 262, count: 70, height: [12, 40], roof: 'gable', roofColor: 0x4a3030 });
    k.trees({ from: 42, to: 262, count: 110 });
    k.trees({ from: 38, to: 47, count: 16, r: [935, 1000], size: [14, 24], light: 0xffd090, power: 0.15 });
    k.quay({ from: 43, to: 262 });
  },
});
