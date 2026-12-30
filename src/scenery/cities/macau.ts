import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
const GOLD: Look = { color: 0xffd070, light: 0xffc850, power: 1.25, wash: 'even' };

/** 曲面：u、v 都從 0 到 1，切成 nu × nv 格 */
function sheet(g: Pen, nu: number, nv: number, at: (u: number, v: number) => Vec3, look: Look) {
  const pos: number[] = [];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [at(i / nu, j / nv), at((i + 1) / nu, j / nv), at(i / nu, (j + 1) / nv), at((i + 1) / nu, (j + 1) / nv)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 圓筒形的外牆。每一面都是平的，窗戶才排得整齊 */
const band = (g: Pen, r: number, h: number, y: number, sides: number, look: Look) =>
  sheet(g, sides, 1, (u, v) => [Math.cos(u * 2 * Math.PI) * r, y + v * h, Math.sin(u * 2 * Math.PI) * r], look);

/** 新葡京：蛋形裙樓上長出一朵金色蓮花，花瓣一層層往上往外張開 */
function grandLisboa(g: Pen) {
  const deep = 0.62; // 平面是橢圓，側面較窄
  const skin: Look = { color: 0xb87c2c, light: 0xff9c2c, power: 0.3, wash: 'even', windows: { color: 0xffdc90, on: 0.6, size: [3.6, 4], power: 0.42 } };
  // 樓身：細腰往上張開，頂端仍然寬而平
  const body: Point[] = [[45, 50], [44, 90], [46, 118], [51, 146], [54, 172], [55, 200], [54, 232], [53, 262]];
  const radius = (y: number) => {
    const i = Math.max(1, body.findIndex((p) => p[1] >= y));
    const [p, q] = [body[i - 1]!, body[i] ?? body.at(-1)!];
    return p[0] + (q[0] - p[0]) * Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1] || 1)));
  };
  sheet(g, 28, body.length - 1, (u, v) => {
    const [r, y] = body[Math.round(v * (body.length - 1))]!;
    return [Math.cos(u * 2 * Math.PI) * r, y, Math.sin(u * 2 * Math.PI) * r * deep];
  }, skin);
  g.in({ at: [0, 262, 0], scale: [1, 1, deep] }, (t) => t.cylinder(53, 44, 7, [0, 0, 0], { ...GOLD, power: 0.7 }, 28));
  // 花瓣：[起點高度, 高度, 外張的幅度, 片數, 錯開的角度]
  const layers = [[72, 106, 36, 8, 0], [104, 102, 29, 8, 22.5], [136, 96, 23, 8, 0], [166, 90, 19, 8, 22.5], [198, 80, 17, 8, 0]] as const;
  layers.forEach(([y0, h, out, n, shift], level) => {
    for (let i = 0; i < n; i++) {
      const mid = ((i / n) * 360 + shift) * RAD;
      const point = (u: number, v: number): Vec3 => {
        const half = (Math.PI / n) * 1.02 * (v < 0.45 ? 1 : Math.cos(((v - 0.45) / 0.55) * (Math.PI / 2)) ** 0.75);
        const a = mid + (u * 2 - 1) * half;
        const y = y0 + h * v;
        const r = radius(Math.min(y, 262)) + 1.5 + out * v ** 2.2 + 1.5 * (1 - Math.abs(u * 2 - 1));
        return [Math.cos(a) * r, y, Math.sin(a) * r * deep];
      };
      sheet(g, 6, 7, point, { ...skin, color: 0xd09838, power: 0.34 + level * 0.04, wash: 'down', windows: { color: 0xffdc90, on: 0.5, size: [3.6, 4], power: 0.34 } });
      for (const u of [0, 1]) g.tube(Array.from({ length: 9 }, (_, k) => point(u, k / 8)), 0.95, GOLD, { sides: 4 });
    }
  });
  // 頂端的冠與尖刺
  for (const [x, h] of [[-40, 12], [-27, 17], [-14, 22], [0, 40], [14, 22], [27, 17], [40, 12]] as const) g.cylinder(3.2, 0.3, h, [x, 266, 4], { ...GOLD, power: 1.4 }, 6);
  g.lamps([[0, 310, 4]], 0xff5040, 8, true);

  // 蛋形裙樓：菱形格的彩色玻璃
  const [w, h] = [112, 66];
  const egg = (a: number, t: number, k = 1): Vec3 => [Math.cos(a) * Math.cos(t) * w * k, 6 + Math.sin(t) * h * k, Math.sin(a) * Math.cos(t) * w * 0.82 * k];
  sheet(g, 36, 9, (u, v) => egg(u * 2 * Math.PI, (v * Math.PI) / 2), { color: 0x6a4a28, light: 0xffa040, power: 0.3, wash: 'even' });
  const tint = [0xffc850, 0xffc850, 0x4fd8ff, 0xff5a9a, 0xffe8b0, 0x8a6cff];
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 44; i++) {
      const t = 0.07 + j * 0.135;
      const a = ((i + (j % 2) / 2) / 44) * Math.PI * 2;
      if (Math.sin(a) < -0.3) continue; // 背面看不到
      const [da, dt] = [0.062, 0.058];
      const p = [egg(a - da, t, 1.012), egg(a, t - dt, 1.012), egg(a + da, t, 1.012), egg(a, t + dt, 1.012)] as const;
      g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3)), { color: 0xffffff, light: tint[Math.floor(g.random() * tint.length)]!, power: 0.35 + g.random() * 0.75, wash: 'even' });
    }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    g.bar([Math.cos(a) * 118, 0, Math.sin(a) * 97], [Math.cos(a + 0.06) * 110, 17, Math.sin(a + 0.06) * 90], 2.2, { ...GOLD, power: 0.9 });
  }
}

/** 大三巴牌坊：只剩一面石牆。下兩層滿寬，往上逐層收窄，頂端三角楣與十字架 */
function stPauls(g: Pen) {
  const stone: Look = { color: 0xb0a48e, light: 0xffd8a0, power: 0.24, wash: 'even' };
  const lit: Look = { ...stone, color: 0xe8dcc4, light: 0xffe0b0, power: 0.62 };
  const dark: Look = { color: 0x4a3c2c, light: 0xff9a40, power: 0.16, wash: 'even' };
  const rect = (x: number, w: number, y: number, h: number): Point[] => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
  const arch = (x: number, w: number, y: number, h: number): Point[] => [[x - w / 2, y], [x + w / 2, y], ...Array.from({ length: 7 }, (_, i): Point => [x + (Math.cos((i / 6) * Math.PI) * w) / 2, y + h - w / 2 + (Math.sin((i / 6) * Math.PI) * w) / 2])];
  // 第一、二層的門窗是真的穿透，看得到後面的夜空
  g.extrude([[-11.5, 0], [11.5, 0], [11.5, 14.2], [-11.5, 14.2]], 2, [0, 0, 0], stone, [rect(0, 2.7, 0.05, 5), rect(-6.1, 1.9, 0.05, 4.2), rect(6.1, 1.9, 0.05, 4.2), arch(0, 2, 8.4, 4), arch(-6.1, 1.6, 8.6, 3.4), arch(6.1, 1.6, 8.6, 3.4)]);
  // 第三層兩側用渦卷曲線接到下層
  g.extrude([[-11.5, 14.2], [11.5, 14.2], [11.4, 15], [9.6, 15.6], [8, 17], [7.2, 19.4], [7.2, 19.8], [-7.2, 19.8], [-7.2, 19.4], [-8, 17], [-9.6, 15.6], [-11.4, 15]], 1.8, [0, 0, 0], stone);
  g.extrude([[-7.2, 19.8], [7.2, 19.8], [6.2, 20.5], [4.8, 21.6], [4.3, 23.6], [-4.3, 23.6], [-4.8, 21.6], [-6.2, 20.5]], 1.6, [0, 0, 0], stone);
  g.extrude([[-4.9, 23.6], [4.9, 23.6], [0, 27.2]], 1.6, [0, 0, 0], lit);
  g.extrude([[-3.3, 24.1], [3.3, 24.1], [0, 26.4]], 0.4, [0, 0, 0.8], stone);
  // 每層的簷口
  for (const [y, w, h] of [[6.6, 23.8, 0.9], [13.6, 24, 1], [19.3, 15.4, 0.7], [23.2, 9.8, 0.6]] as const) {
    g.box([w, h * 0.5, 2.9], [0, y, 0.2], lit);
    g.box([w + 0.6, h * 0.5, 3.5], [0, y + h * 0.5, 0.2], lit);
  }
  // 成對的壁柱，柱腳與柱頭較粗
  const cols: [number, number, number, number][] = [];
  for (const x of [-10.8, -8.4, -3.9, -2.2, 2.2, 3.9, 8.4, 10.8]) cols.push([x, 0, 6.6, 0.44], [x, 7.6, 6, 0.38]);
  for (const x of [-6.6, -4.4, -2, 2, 4.4, 6.6]) cols.push([x, 14.7, 4.6, 0.3]);
  for (const x of [-3.7, -1.6, 1.6, 3.7]) cols.push([x, 20.1, 3.1, 0.26]);
  for (const [x, y, h, r] of cols) {
    g.cylinder(r, r * 0.88, h, [x, y, 1.35], lit, 8);
    for (const at of [y, y + h - 0.5]) g.box([r * 2.6, 0.5, r * 2.6], [x, at, 1.35], lit);
  }
  // 壁龕與裡面的青銅像
  for (const [x, y, h] of [[-3.05, 9, 2.7], [3.05, 9, 2.7], [-9.6, 9, 2.7], [9.6, 9, 2.7], [0, 15.2, 3.2], [0, 20.4, 2.2]] as const) {
    g.extrude(arch(0, h * 0.44, 0, h), 0.2, [x, y, 0.95], dark);
    g.cylinder(h * 0.13, h * 0.08, h * 0.66, [x, y + 0.1, 1.2], { color: 0x3f4a40, light: 0xffc070, power: 0.4 }, 6);
    g.ball(h * 0.09, [x, y + h * 0.76, 1.2], { color: 0x3f4a40, light: 0xffc070, power: 0.4 }, 6);
  }
  // 兩側的方尖碑與石球
  const spike = (x: number, y: number, h: number) => {
    g.box([0.9, 0.8, 0.9], [x, y, 0], lit);
    g.cylinder(0.4, 0.12, h, [x, y + 0.8, 0], lit, 4);
    g.ball(0.3, [x, y + h + 1, 0], lit, 6);
  };
  for (const s of [-1, 1]) {
    spike(s * 10.9, 14.6, 2.6);
    spike(s * 8.6, 16.4, 2.6);
    spike(s * 6.7, 20, 2.4);
    spike(s * 4.5, 23.8, 1.6);
  }
  g.box([0.26, 2.4, 0.26], [0, 27.1, 0], lit);
  g.box([1.4, 0.26, 0.26], [0, 28.5, 0], lit);
}

/** 花圃裡的一叢灌木 */
function shrub(g: Pen, s: number, i: number) {
  const z = 3 + (i % 6) * 2.9;
  g.ball(1.1 + g.random() * 0.7, [s * (17.4 + (i % 2) * 3 + g.random()), 7 - ((z - 2) / 18) * 7, z], { color: 0x2f6a3a, light: 0xa0d070, power: 0.16 }, 6);
}

/** 門前的長石階，中間有平臺，兩旁是花圃 */
function stairs(g: Pen) {
  const step: Look = { color: 0xb8a888, light: 0xffcf90, power: 0.24, wash: 'even' };
  for (let i = 0; i < 16; i++) g.box([23 + i * 0.35, 0.42, 1.1], [0, 6.2 - i * 0.42, 2.6 + i * 1.1], { ...step, power: i % 2 ? 0.17 : 0.3 });
  g.box([25, 6.4, 5], [0, 0, 0], { color: 0x8a7c64, light: 0xffc078, power: 0.2 });
  for (const s of [-1, 1]) {
    g.in({ at: [s * 19, 0, 0], turn: -90 }, (f) => f.extrude([[-2, 0], [20, 0], [2, 7], [-2, 7]], 8, [0, 0, 0], { color: 0x2f5a34, light: 0x7ac060, power: 0.07, wash: 'even' }));
    for (let i = 0; i < 12; i++) shrub(g, s, i);
    g.in({ at: [s * 14.6, 0, 0], turn: -90 }, (f) => f.extrude([[2, 0], [20, 0], [2, 7]], 1.2, [0, 0, 0], step));
    for (let i = 0; i < 4; i++) g.lamps([[s * 14.6, 9 - i * 1.7, 4 + i * 4.6]], 0xffd090, 1.6);
  }
}

/** 澳門旅遊塔：上下寬中間細的混凝土塔身，圓盤觀景層與紅白天線 */
function macauTower(g: Pen) {
  const shaft: Look = { color: 0xc8ccd4, light: 0xbfd8ff, power: 0.42, wash: 'even' };
  g.lathe([[17, 0], [11, 26], [8, 70], [6.6, 140], [6.6, 200], [8, 214]], [0, 0, 0], shaft, 12);
  for (const a of [0, 120, 240]) g.in({ turn: a }, (f) => f.extrude([[7, 0], [22, 0], [11, 40], [7.4, 90]], 3, [0, 0, 0], shaft));
  g.lathe([[7, 208], [10, 214], [19, 226], [22, 232]], [0, 0, 0], { color: 0xb0b8c8, light: 0xffd8a0, power: 0.6, wash: 'even' }, 24);
  band(g, 23, 9, 232, 24, { color: 0x4a7088, light: 0xffd8a0, power: 0.3, wash: 'even', windows: { color: 0xffe6b8, on: 0.95, size: [3, 4.5], power: 1 } });
  g.cylinder(24.5, 24.5, 2, [0, 241, 0], { color: 0xffffff, light: 0x7ad0ff, power: 1.3, wash: 'even' }, 24);
  g.lathe([[23, 243], [18, 248], [11, 250], [10, 260], [7, 262]], [0, 0, 0], shaft, 20);
  for (let i = 0; i < 6; i++) g.cylinder(3.2 - i * 0.45, 2.9 - i * 0.45, 13, [0, 262 + i * 13, 0], { color: i % 2 ? 0xf0f0f0 : 0xe04030, light: i % 2 ? 0xffffff : 0xff5038, power: 0.75, wash: 'even' }, 8);
  g.lamps([[0, 342, 0]], 0xff3b2a, 9, true);
  g.box([110, 18, 44], [22, 0, 10], { color: 0x707a88, light: 0xffd8a0, power: 0.3, windows: { on: 0.85, size: [6, 8] } });
}

/** 跨海大橋：橋面緩緩隆起，欄杆邊整排燈，橋墩成對 */
function seaBridge(g: Pen, length: number, humps: readonly { at: number; h: number; w: number }[]) {
  const deck = (x: number) => 15 + humps.reduce((s, p) => s + p.h * Math.exp(-(((x - p.at) / p.w) ** 2)), 0);
  const road: Look = { color: 0xb0a898, light: 0xffc070, power: 0.6, wash: 'even' };
  const n = 60;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n - 0.5) * length, ((i + 1) / n - 0.5) * length];
    g.extrude([[a, deck(a)], [b, deck(b)], [b, deck(b) - 4], [a, deck(a) - 4]], 14, [0, 0, 0], road);
    if (i % 2 === 0) for (const z of [-5, 5]) g.box([3, deck(a) - 3, 3], [a, 0, z], { color: 0xa89c88, light: 0xffb868, power: 0.5, wash: 'down' });
  }
  g.lamps(Array.from({ length: 46 }, (_, i): Vec3 => { const x = (i / 45 - 0.5) * length; return [x, deck(x) + 7, 5]; }), 0xffd090, 4.5);
}

/** 舊葡京：圓筒形的酒店，頂上像鳥籠 */
function oldLisboa(g: Pen) {
  band(g, 26, 62, 0, 20, { color: 0xd8b060, light: 0xffb850, power: 0.4, windows: { color: 0xffe0a0, on: 0.65, size: [5, 5], power: 0.7 } });
  for (const y of [14, 28, 42, 60]) g.cylinder(27.5, 27.5, 2, [0, y, 0], GOLD, 20);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.tube([[Math.cos(a) * 24, 62, Math.sin(a) * 24], [Math.cos(a) * 17, 76, Math.sin(a) * 17], [0, 84, 0]], 0.9, GOLD);
  }
  g.ball(4, [0, 87, 0], GOLD, 8);
}

export default city({
  sky: { horizon: 0x33406e },
  echo: 'skyline',
  build(k) {
    k.land({ from: -58, to: 42, color: 0x2b3040 });
    k.land({ from: 84, to: 268, color: 0x2b3040 });
    // 松山與西望洋山，山不高，住家很密
    k.hills({ from: -56, to: 20, r: 1330, height: 130, seed: 6, color: 0x1f3440, lights: 60 });
    k.hills({ from: 60, to: 290, r: 2000, height: 210, seed: 12, color: 0x22305a, lights: 70 });

    k.at({ bearing: -4, r: 1010, y: 5, scale: 1.12 }, grandLisboa);
    k.at({ bearing: 24, r: 935, y: 5, scale: 5.2 }, (g) => {
      g.in({ at: [0, 6.4, 0] }, stPauls);
      stairs(g);
    });
    k.at({ bearing: -36, r: 960, y: 5, scale: 1.05 }, macauTower);
    k.at({ bearing: 8.5, r: 925, y: 5 }, oldLisboa);
    k.at({ bearing: 62, r: 1010, turn: -6 }, (g) => seaBridge(g, 780, [{ at: -150, h: 34, w: 90 }, { at: 170, h: 22, w: 70 }]));
    // 西灣大橋方向的另一座橋
    k.at({ bearing: -78, r: 1080 }, (g) => seaBridge(g, 760, [{ at: 60, h: 36, w: 110 }]));
    k.blocks({ from: -112, to: -96, count: 12, height: [40, 120], bias: 1, beacon: true });

    // 葡式老街：粉黃、粉綠、粉紅的矮房與紅瓦
    k.blocks({ from: 12, to: 41, count: 26, r: [890, 905], height: [14, 22], width: [18, 26], colors: [0xe8c878, 0xd89a8a, 0x9ac0a0, 0xe0d8c0], light: 0xffc078, power: 0.28, roof: 'gable', roofColor: 0x9a4a30, windows: { on: 0.7, size: [5, 7] }, clear: [[15.2, 32.8]] });
    const flats = [0x7a7068, 0x6a6c78, 0x8a7a6c, 0x5c6070];
    k.blocks({ from: -57, to: 41, count: 74, r: [1060, 1260], height: [40, 105], width: [20, 34], colors: flats, clear: [[-10.6, 2.6], [15, 33]], windows: { color: 0xffd8a0 } });
    k.blocks({ from: -57, to: 41, count: 60, r: [905, 1010], height: [28, 84], width: [22, 36], colors: flats, clear: [[-12.5, 11.5], [14, 34], [-41, -30]], beacon: true });
    // 賭場與高樓的霓虹
    const neon = [0xff4f8a, 0x40c8ff, 0xffb830, 0xa060ff, 0xffd860];
    [[-15.5, 1000, 150, 44], [-20, 1040, 190, 34], [-25, 985, 118, 50], [12.5, 1120, 168, 36], [37, 1010, 120, 40], [-47, 1000, 130, 44], [-52.5, 960, 92, 50]].forEach(([bearing, r, h, w], i) =>
      k.at({ bearing: bearing!, r: r!, y: 4 }, (g) => {
        const c = neon[i % neon.length]!;
        g.box([w!, h!, w! * 0.7], [0, 0, 0], { color: 0x6a5c58, light: c, power: 0.22, wash: 'down', windows: { color: 0xffe0b0, on: 0.6, size: [3.6, 4] } });
        const strip: Look = { color: 0xffffff, light: c, power: 1.2, wash: 'even' };
        for (const x of [-0.5, 0, 0.5]) g.box([1.6, h!, 1.6], [x * w!, 0, w! * 0.35], strip);
        g.box([w! + 3, 4, w! * 0.7 + 3], [0, h!, 0], strip);
      }));
    // 氹仔：路氹城的大型酒店，一整片金光
    k.blocks({ from: 85, to: 122, count: 20, height: [60, 135], width: [50, 80], bias: 1, colors: [0xb08a50, 0x8a7258], light: 0xffb850, power: 0.25, windows: { color: 0xffe0a0, on: 0.7, size: [4, 4.4] } });
    k.blocks({ from: 122, to: 264, count: 60, height: [26, 90], colors: flats });
    k.trees({ from: -57, to: 41, count: 60, clear: [[-10.5, 2.5], [18, 30], [6, 11]] });
    k.trees({ from: 86, to: 264, count: 50 });
    k.quay({ from: -57, to: 41, step: 1.5 });
    k.quay({ from: 85, to: 266 });
  },
});
