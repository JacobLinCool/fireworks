import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
const STEEL: Look = { color: 0xf0f6ff, light: 0xe4f0ff, power: 0.72, wash: 'even' };

/** 一圈圈輪廓往上接成的塔身，每圈的點數要一樣 */
function loft(g: Pen, rings: Vec3[][], look: Look, cap = true) {
  const pos: number[] = [];
  for (let j = 1; j < rings.length; j++)
    rings[j]!.forEach((c, i, top) => {
      const low = rings[j - 1]!;
      const k = (i + 1) % top.length;
      pos.push(...low[i]!, ...low[k]!, ...c, ...c, ...low[k]!, ...top[k]!);
    });
  if (cap) {
    const top = rings.at(-1)!;
    const mid = [0, 1, 2].map((a) => top.reduce((s, p) => s + p[a]!, 0) / top.length) as [number, number, number];
    top.forEach((p, i) => pos.push(...p, ...top[(i + 1) % top.length]!, ...mid));
  }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 雙子星塔的平面：兩個正方形交疊成八角星，角與角之間再填入八個圓弧 */
const star = (r: number, y: number): Vec3[] =>
  Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const k = i % 4 === 0 ? 1 : i % 4 === 2 ? 0.975 : 0.885;
    return [Math.cos(a) * r * k, y, Math.sin(a) * r * k];
  });

/** 其中一座塔：分五段退縮，水平的不鏽鋼遮陽板一圈圈發亮，頂端是尖針與環球 */
function petronas(g: Pen, side: number) {
  const skin: Look = { color: 0x9aa8ba, light: 0xb8d4ff, power: 0.13, wash: 'even', windows: { color: 0xf4f8ff, on: 0.62, size: [2.3, 4.5], power: 0.34 } };
  const parts: [number, number, number, number][] = [[24, 23.6, 0, 236], [22.4, 21.4, 236, 290], [19.4, 18, 290, 326], [15.6, 14, 326, 346], [11.6, 9.6, 346, 362]];
  parts.forEach(([a, b, y0, y1], n) => {
    loft(g, [star(a, y0), star(b, y1)], { ...skin, power: 0.13 + n * 0.06 });
    // 每段頂端是一圈較亮的收邊
    loft(g, [star(b * 1.05, y1 - 3), star(b * 1.05, y1)], { ...STEEL, power: 1.15 });
    const count = Math.round((y1 - y0) / 9);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const r = (a + (b - a) * t) * 1.045;
      const y = y0 + (y1 - y0) * t;
      loft(g, [star(r, y), star(r, y + 1.5)], { ...STEEL, power: 0.36 + n * 0.12 }, false);
    }
  });
  loft(g, [star(8.4, 362), star(5.6, 374), star(3, 380)], { ...STEEL, power: 1.2 });
  g.cylinder(2.2, 1.3, 38, [0, 380, 0], { ...STEEL, power: 1.3 }, 8);
  for (let i = 0; i < 6; i++) g.cylinder(3.4 - i * 0.25, 3.4 - i * 0.25, 1, [0, 386 + i * 4.6, 0], STEEL, 10);
  g.ball(3.6, [0, 417, 0], { ...STEEL, power: 1.35 }, 10);
  g.cylinder(0.9, 0.3, 32, [0, 420, 0], { ...STEEL, power: 1.2 }, 5);
  g.lamps([[0, 453, 0]], 0xff3b2a, 7, true);
  // 旁邊較矮的附塔
  g.in({ at: [side * 33, 0, -12] }, (s) => {
    loft(s, [star(14, 0), star(13.6, 176)], skin);
    for (let i = 0; i < 19; i++) loft(s, [star(14.6, 5 + i * 9.1), star(14.6, 6.5 + i * 9.1)], { ...STEEL, power: 0.34 }, false);
    loft(s, [star(11, 176), star(9, 186)], { ...STEEL, power: 0.8 });
  });
}

function twinTowers(g: Pen) {
  for (const side of [-1, 1]) g.in({ at: [side * 52, 0, 0] }, (s) => petronas(s, side));
  // 四十一樓的雙層天橋，下面是人字形支撐
  const deck: Look = { color: 0xc8d4e4, light: 0xe8f2ff, power: 0.8, wash: 'even', windows: { color: 0xfff0d0, on: 1, size: [2.6, 4], power: 0.7 } };
  g.box([62, 9, 7], [0, 170, 0], deck);
  for (const y of [169, 174, 179]) g.box([64, 1.2, 8.4], [0, y, 0], { ...STEEL, power: 1 });
  for (const s of [-1, 1]) for (const z of [-2.4, 2.4]) g.bar([0, 169, z], [s * 29, 122, z], 1.5, { ...STEEL, power: 0.95 }, 8);
  g.ball(3, [0, 168, 0], STEEL, 10);
  // 裙樓購物中心：弧形正面、整排燈
  const mall: Look = { color: 0x8c98a8, light: 0xffe0b0, power: 0.32, windows: { color: 0xffe8c0, on: 0.95, size: [5, 7], power: 0.7 } };
  loft(g, [0, 24].map((y) => [...Array.from({ length: 13 }, (_, i): Vec3 => [(i / 6 - 1) * 128, y, 40 + 22 * Math.cos((i / 6 - 1) * 1.4)]), [128, y, -20], [-128, y, -20]]), mall);
  g.box([70, 40, 30], [0, 0, 24], mall);
  g.extrude([[-38, 40], [38, 40], [30, 44], [0, 50], [-30, 44]], 32, [0, 0, 24], { ...STEEL, power: 0.6 });
}

/** 噴水池：中間高、兩側低的水柱，打上變色燈 */
function fountain(g: Pen) {
  g.cylinder(84, 84, 1.4, [0, 0, 0], { color: 0x3c80a8, light: 0x50c0ff, power: 0.42, wash: 'even' }, 40);
  const jet = (x: number, z: number, h: number, light: number) => {
    const water: Look = { color: 0xe8f8ff, light, power: 0.55, wash: 'up' };
    g.lathe([[0.7, 0], [0.8, h * 0.6], [1.9, h * 0.9], [0, h]], [x, 1, z], water, 7);
    g.lamps([[x, 3, z]], light, 2.4);
  };
  for (let i = -8; i <= 8; i++) jet(i * 8.4, 0, 26 - Math.abs(i) * 1.7, i % 2 ? 0xb0e8ff : 0xff90d8);
  for (let i = 0; i < 14; i++) jet(Math.cos((i / 14) * 2 * Math.PI) * 70, Math.sin((i / 14) * 2 * Math.PI) * 15, 9, 0x90c8ff);
}

/** 吉隆坡塔：白色細長塔身，頂端像陀螺的塔樓與三節天線，建在小山丘上 */
function klTower(g: Pen) {
  const hill: Look = { color: 0x1f4a38, light: 0x70c088, power: 0.1 };
  g.lathe([[120, 0], [96, 16], [62, 34], [26, 44], [0, 45]], [0, 0, 0], hill, 26);
  for (let i = 0; i < 46; i++) {
    const [a, r] = [g.random() * Math.PI * 2, 30 + g.random() * 78];
    g.mesh(new THREE.IcosahedronGeometry(8 + g.random() * 4, 0), hill, [Math.cos(a) * r, 48 - r * 0.38 + 4, Math.sin(a) * r]);
  }
  g.in({ at: [0, 40, 0] }, (t) => {
    const white: Look = { color: 0xf0ecf4, light: 0xd8b8ff, power: 0.55, wash: 'up' };
    t.cylinder(25, 25, 10, [0, 0, 0], { color: 0xa8a4b0, light: 0xffd8a0, power: 0.4, windows: { on: 1, size: [4, 6] } }, 8);
    t.lathe([[12, 0], [8.4, 26], [7, 90], [6.4, 214], [8, 226]], [0, 0, 0], white, 14);
    t.lathe([[8, 224], [10, 232], [17, 242], [21, 246]], [0, 0, 0], { ...white, light: 0xff70c8, power: 0.8, wash: 'even' }, 26);
    const pane: Look = { color: 0x6a6488, light: 0xffd8a0, power: 0.22, wash: 'even', windows: { color: 0xffe8c0, on: 1, size: [3, 5], power: 0.9 } };
    [[21, 246], [22.5, 253], [20, 260]].forEach(([r, y]) => {
      loft(t, [y!, y! + 5].map((h) => Array.from({ length: 24 }, (_, i): Vec3 => [Math.cos((i / 24) * 2 * Math.PI) * r!, h, Math.sin((i / 24) * 2 * Math.PI) * r!])), pane);
      t.cylinder(r! + 1.6, r! + 1.6, 1.7, [0, y! + 5, 0], { color: 0xffffff, light: 0xe4c8ff, power: 1, wash: 'even' }, 26);
    });
    t.lathe([[19, 267], [12, 272], [9, 280], [6, 284]], [0, 0, 0], white, 18);
    for (const [r, y, h] of [[4.4, 284, 22], [3, 306, 22], [1.7, 328, 26]] as const) {
      t.cylinder(r, r * 0.85, h, [0, y, 0], { color: 0xf0e0e8, light: 0xff9ac8, power: 0.75, wash: 'even' }, 8);
      t.cylinder(r * 1.7, r * 1.7, 1.4, [0, y + h - 1, 0], STEEL, 10);
    }
    t.cylinder(0.8, 0.3, 20, [0, 354, 0], STEEL, 5);
    t.lamps([[0, 376, 0]], 0xff3b2a, 8, true);
  });
}

/** 默迪卡 118：一片片三角形玻璃切面交錯而上，尖針從一側拔高 */
function merdeka(g: Pen) {
  const skin: Look = { color: 0x5a7aa0, light: 0x78b0ff, power: 0.2, wash: 'even', windows: { color: 0xe4eeff, on: 0.36, size: [3, 4.4], power: 0.42 } };
  const line: Look = { color: 0xffffff, light: 0xd4e8ff, power: 0.95, wash: 'even' };
  const ring = (w: number, y: number, c: number, slant = 0): Vec3[] => ([[-1 + c, 1], [1 - c, 1], [1, 1 - c], [1, -1 + c], [1 - c, -1], [-1 + c, -1], [-1, -1 + c], [-1, 1 - c]] as const).map(([x, z]) => [x * w, y + slant * x, z * w]);
  // 切角大小交替，兩圈之間就成了三角形的切面
  const rings = [ring(33, 0, 0.04), ring(35, 62, 0.8), ring(33, 128, 0.04), ring(34, 192, 0.8), ring(31, 250, 0.04), ring(25, 306, 0.72, 5)];
  loft(g, rings, skin);
  for (let j = 1; j < rings.length; j++) rings[j]!.forEach((p, i) => {
    g.bar(rings[j - 1]![i]!, p, 0.75, line);
    if (j === rings.length - 1) g.bar(p, rings[j]![(i + 1) % 8]!, 1.1, line);
  });
  g.lathe([[10, 296], [7, 322], [3.4, 352], [1.6, 392], [0.4, 428]], [9, 0, 0], { color: 0xdce8f8, light: 0xe0f0ff, power: 0.95, wash: 'even' }, 6);
  // 基座的商場
  g.box([130, 26, 84], [0, 0, 10], { color: 0x6c7c90, light: 0xc0d8ff, power: 0.22, windows: { color: 0xffe8c8, on: 0.9, size: [5, 7], power: 0.6 } });
  g.lamps([[9, 431, 0]], 0xff3b2a, 8, true);
}

/** 蘇丹阿都沙末大廈：摩爾式的兩層紅白拱廊、中央鐘樓與銅色洋蔥圓頂 */
function abdulSamad(g: Pen) {
  const brick: Look = { color: 0xe0b898, light: 0xffd09c, power: 0.36, wash: 'up' };
  const plaster: Look = { color: 0xf4e8d0, light: 0xffdca4, power: 0.62, wash: 'even' };
  const copper: Look = { color: 0x7c5444, light: 0xd09c7c, power: 0.34, wash: 'up' };
  const dark: Look = { color: 0x5a3828, light: 0xffb868, power: 0.3, wash: 'even' };
  const onion = (r: number, at: Vec3) => {
    g.lathe([[r * 0.86, 0], [r, r * 0.3], [r * 1.04, r * 0.62], [r * 0.9, r * 1.02], [r * 0.56, r * 1.42], [r * 0.2, r * 1.7], [r * 0.08, r * 1.95], [0, r * 2.4]], at, copper, 18);
    g.cylinder(r * 1.12, r * 1.12, r * 0.14, at, plaster, 18);
  };
  // 兩翼：上下兩層拱廊
  for (const s of [-1, 1]) {
    g.in({ at: [s * 44, 0, 0] }, (w) => {
      w.box([64, 14, 10], [0, 0, -4], dark);
      w.arcade(64, 7, 1.6, 12, [0, 0, 4], brick, { open: 0.66, rise: 0.84, pointed: true });
      w.arcade(64, 6, 1.6, 16, [0, 7.4, 4], brick, { open: 0.6, rise: 0.84, pointed: true });
      for (const y of [6.8, 13.2]) w.box([65, 0.9, 3], [0, y, 4], plaster);
      for (let i = 0; i < 16; i++) w.box([2.2, 1.7, 1], [-30 + i * 4, 14, 4.6], plaster);
      w.in({ at: [0, 13.6, -4] }, (r) => r.gable(64, 5, 11, [0, 0, 0], { color: 0xa86850, light: 0xf0a880, power: 0.2, wash: 'even' }));
    });
    // 兩座圓樓梯塔
    g.cylinder(5.6, 5.4, 19, [s * 14.5, 0, 6], brick, 16);
    for (const y of [6.8, 13.2, 18.4]) g.cylinder(6.1, 6.1, 0.9, [s * 14.5, y, 6], plaster, 16);
    for (let i = 0; i < 9; i++) g.box([0.9, 4.4, 0.9], [s * 14.5 + Math.cos((i / 9) * 6.283) * 4.8, 19, 6 + Math.sin((i / 9) * 6.283) * 4.8], plaster);
    g.cylinder(3.4, 3.4, 4.4, [s * 14.5, 19, 6], dark, 10);
    onion(5.4, [s * 14.5, 23.4, 6]);
    // 兩端的山牆樓
    g.box([13, 16, 15], [s * 76, 0, 0], brick);
    g.arcade(13, 14, 1.2, 2, [s * 76, 0, 8], plaster, { open: 0.62, rise: 0.84, pointed: true });
    g.extrude([[-6.8, 16], [6.8, 16], [4, 18.4], [3, 21], [0, 23], [-3, 21], [-4, 18.4]], 2, [s * 76, 0, 7.4], plaster);
  }
  // 中段門廊
  g.box([26, 15, 12], [0, 0, 0], dark);
  g.arcade(23, 9, 2, 3, [0, 0, 11], plaster, { open: 0.7, rise: 0.86, pointed: true });
  g.box([24, 1, 14], [0, 9, 5], plaster);
  g.arcade(24, 6, 1.4, 5, [0, 9.4, 7], brick, { open: 0.6, rise: 0.84, pointed: true });
  // 鐘樓
  g.box([9, 29, 9], [0, 9, 2], brick);
  for (const x of [-4.4, 4.4]) for (const z of [-2.4, 6.4]) g.cylinder(0.95, 0.95, 31, [x, 9, z], plaster, 6);
  for (const y of [15, 21, 27.4, 36.6]) g.box([11, 0.9, 11], [0, y, 2], plaster);
  for (const turn of [0, 90, -90]) g.in({ at: [0, 0, 2], turn }, (f) => {
    f.arcade(8, 5.4, 0.6, 2, [0, 22, 4.7], plaster, { open: 0.5, rise: 0.86, pointed: true });
    f.in({ at: [0, 32.2, 4.7], lean: 90 }, (c) => c.cylinder(3.2, 3.2, 0.6, [0, 0, 0], { color: 0xffffff, light: 0xfff4d8, power: 1.35, wash: 'even' }, 18));
  });
  for (const x of [-4.4, 4.4]) for (const z of [-2.4, 6.4]) g.cylinder(1.2, 0.2, 3.4, [x, 40, z], copper, 8);
  g.cylinder(4, 4, 3, [0, 37.4, 2], plaster, 12);
  onion(4.3, [0, 40.4, 2]);
}

/** 一般高樓，依寬度往前排，彼此不重疊 */
function row(k: Kit, o: { from: number; to: number; r: number; height: Point; width: Point; clear?: Point[] }) {
  const pick = ([a, b]: Point) => a + (b - a) * k.random();
  for (let b = o.from; b < o.to; ) {
    const w = pick(o.width);
    const step = (w + 9 + k.random() * 18) / o.r / RAD;
    const bearing = b + step / 2;
    b += step;
    const h = pick(o.height);
    const kind = k.random();
    if (o.clear?.some(([x, y]) => bearing + step / 2 > x && bearing - step / 2 < y)) continue;
    k.at({ bearing, r: o.r, y: 4, turn: k.random() * 30 - 15 }, (g) => {
      const look: Look = { color: [0x55607c, 0x6c6870, 0x7c7468, 0x4a566c][Math.floor(k.random() * 4)]!, windows: { color: kind < 0.45 ? 0xffe0b0 : 0xe4eeff, on: 0.3 + k.random() * 0.3, size: [3.6, 4.2], power: 0.62 } };
      const glow: Look = { color: 0xffffff, light: [0xb8dcff, 0xffd8a0, 0xffe8c8, 0x90d8ff][Math.floor(k.random() * 4)]!, power: 1, wash: 'even' };
      g.box([w, h, w * 0.8], [0, 0, 0], look);
      if (kind < 0.1 && h > 120) g.cylinder(w * 0.5, w * 0.1, w * 0.7, [0, h, 0], { ...glow, power: 0.5 }, 4);
      else if (kind < 0.6) {
        g.box([w * 0.7, h * 0.1, w * 0.56], [0, h, 0], look);
        g.box([w * 0.72, 1.8, w * 0.58], [0, h * 1.1, 0], glow);
      } else if (kind > 0.85) g.extrude([[-w / 2, h], [w / 2, h], [w / 2, h + w * 0.6]], w * 0.8, [0, 0, 0], { ...look, light: glow.light, power: 0.3 });
      if (h > 150) g.lamps([[0, h * 1.1 + 6, 0]], 0xff3b2a, 5, true);
    });
  }
}

export default city({
  sky: { horizon: 0x2c3c6c },
  echo: 'skyline',
  build(k) {
    k.land({ color: 0x25333a });
    // 蒂蒂旺沙山脈
    k.hills({ r: 2150, height: 340, seed: 17, color: 0x22355a });
    k.hills({ from: -100, to: -34, r: 1520, height: 150, seed: 8, color: 0x1f3a44, lights: 50 });
    k.at({ bearing: 0, r: 1030, y: 4, scale: 0.92 }, twinTowers);
    k.at({ bearing: 0, r: 912, y: 5 }, (g) => g.in({ scale: [0.8, 1.05, 0.38] }, fountain));
    k.at({ bearing: -24, r: 1065, y: 4, scale: 0.94 }, klTower);
    k.at({ bearing: 21.5, r: 1230, y: 4, turn: 24 }, merdeka);
    k.at({ bearing: 39.5, r: 935, y: 5, scale: 1.95 }, abdulSamad);
    k.at({ bearing: 39.5, r: 884, y: 5 }, (g) => g.box([290, 1, 18], [0, 0, 0], { color: 0x3a7a40, light: 0x90e080, power: 0.18, wash: 'even' })); // 獨立廣場的草坪

    row(k, { from: -98, to: 98, r: 925, height: [36, 90], width: [28, 46], clear: [[-32.5, 11.5], [17.5, 25.5], [28.5, 50.5]] });
    row(k, { from: -98, to: 98, r: 1040, height: [70, 170], width: [30, 46], clear: [[-32, 10.5], [16.5, 25.5], [29, 50]] });
    row(k, { from: -96, to: 96, r: 1140, height: [90, 215], width: [30, 44], clear: [[-30.5, -17.5], [-7.4, 7.4], [17.4, 25.6]] });
    k.blocks({ from: 98, to: 262, count: 74, height: [18, 90], colors: [0x6c6870, 0x7c7468, 0x55607c], windows: { color: 0xffdcae } });
    // 城中公園與路樹：雨林裡的大樹和棕櫚
    const lit = { light: 0x90d890, power: 0.16, color: 0x24583c };
    k.trees({ from: -18, to: 17, count: 80, r: [884, 950], size: [14, 26], clear: [[-4.8, 4.8]], ...lit });
    k.trees({ from: -34, to: -17, count: 40, r: [884, 930], size: [14, 28], ...lit });
    k.trees({ from: -98, to: 98, count: 56, kind: 'palm', r: [880, 892], size: [16, 26], color: 0x3a7048, light: 0xffd890, power: 0.26, clear: [[-4.8, 4.8]] });
    k.trees({ from: 98, to: 262, count: 70, size: [12, 24], color: 0x24503a });
    k.quay({ step: 1.4 });
  },
});
