import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const mesh = (p: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));

/** 平滑的隨機起伏，0–1，用來做岩脊與雪線 */
const noise = (x: number, y: number) => {
  const hash = (a: number, b: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const rough = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 5) * 0.16;

interface Crag {
  top: number;
  /** 某個方向、某個高度的山壁離中心多遠 */
  reach: (a: number, f: number) => number;
  /** 樹林長到多高，0–1 */
  tree: (a: number) => number;
  flat?: number;
  power?: number;
}
/** 山壁上的一點。a 是方向（0 往右、90 度朝向觀眾），f 是高度比例 */
const onCrag = (c: Crag, a: number, f: number): Vec3 => {
  const k = 1 + (rough(Math.cos(a) * 3 + 8, Math.sin(a) * 3 + f * 1.4 + 8) - 0.5) * 0.3 * (1 - f * 0.6);
  const r = c.reach(a, f) * k;
  return [Math.cos(a) * r, f * c.top, Math.sin(a) * r * (c.flat ?? 0.7)];
};

/** 獨立的岩峰：下半部是一叢叢樹冠，上面是有直紋的光滑岩壁。樹林的邊緣順著地勢起伏 */
function crag(g: Pen, c: Crag) {
  const [sides, low, high] = [80, 7, 11];
  const parts: number[][] = [[], [], [], [], []];
  const point = (i: number, j: number): Vec3 => {
    const a = ((i % sides) / sides) * Math.PI * 2;
    const line = Math.min(0.97, Math.max(0.06, c.tree(a) + (noise(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + 20) - 0.5) * 0.16));
    const f = j <= low ? (line * j) / low : line + ((1 - line) * (j - low)) / high;
    const p = onCrag(c, a, f);
    if (j > low || !j) return p;
    const lump = (noise(i * 7.3, j * 5.7) - 0.35) * 0.07;
    return [p[0] * (1 + lump), p[1] + lump * 60, p[2] * (1 + lump)];
  };
  for (let i = 0; i < sides; i++)
    for (let j = 0; j < low + high; j++) {
      const [p, q, r, s] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
      const streak = noise(i * 0.55, j * 0.12 + 4);
      const kind = j < low ? (noise(i * 3.1, j * 2.3) > 0.5 ? 0 : 1) : streak > 0.58 ? 2 : streak > 0.36 ? 3 : 4;
      parts[kind]!.push(...p, ...r, ...q, ...q, ...r, ...s);
    }
  const w = c.power ?? 0.2;
  const looks: Look[] = [
    { color: 0x3a5a42, light: 0x7aa888, power: 0.06, wash: 'even' },
    { color: 0x34503c, light: 0x6a9a7c, power: 0.055, wash: 'even' },
    { color: 0xa09888, light: 0xffdcb4, power: w, wash: 'even' },
    { color: 0x8a847a, light: 0xffd4a8, power: w * 0.8, wash: 'even' },
    { color: 0x6c6a66, light: 0xf0c8a4, power: w * 0.6, wash: 'even' },
  ];
  parts.forEach((p, i) => p.length && g.mesh(mesh(p), looks[i]));
  // 山頂封起來
  const lid: number[] = [];
  for (let i = 0; i < sides; i++) lid.push(...point(i, low + high), ...point(i + 1, low + high), 0, c.top, 0);
  g.mesh(mesh(lid), looks[0]);
}
/** 沿著輪廓點 [半徑, 高度比例] 找出半徑 */
const along = (outline: Point[]) => (f: number) => {
  const i = Math.max(1, outline.findIndex((p) => p[1] >= f));
  const [p, q] = [outline[i - 1]!, outline[i] ?? outline.at(-1)!];
  return q[1] > p[1] ? p[0] + ((q[0] - p[0]) * (f - p[1])) / (q[1] - p[1]) : q[0];
};

/** 基督救世主像：雙臂平伸，袖子從手臂垂下，長袍是一道道直褶，頭微微低下 */
function redeemer(g: Pen) {
  const stone: Look = { color: 0xe8e4d6, light: 0xfff0d8, power: 0.42, wash: 'even' };
  const dim: Look = { ...stone, power: 0.27 };
  g.cylinder(7.6, 7.2, 2, [0, -10, 0], { color: 0x8a8478, light: 0xffe0b0, power: 0.5 }, 16);
  g.box([8.4, 1.4, 8.4], [0, -8, 0], { color: 0x4a4644, light: 0xffe8c8, power: 0.4 });
  g.cylinder(5.2, 4.7, 6.6, [0, -6.8, 0], { color: 0x4a4644, light: 0xffe8c8, power: 0.16 }, 4);
  const sides = 40;
  const body = (rows: [number, number, number, number][], folds: number, look: Look) => {
    const ring = ([y, rx, rz, f]: [number, number, number, number]) => Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * Math.PI * 2;
      const k = 1 + f * Math.sin(a * folds + y * 0.05);
      return [Math.cos(a) * rx * k, y, Math.sin(a) * rz * k];
    });
    const pos: number[] = [];
    for (let j = 1; j < rows.length; j++) {
      const [a, b] = [ring(rows[j - 1]!), ring(rows[j]!)];
      for (let i = 0; i < sides; i++) {
        const m = (i + 1) % sides;
        pos.push(...a[i]!, ...b[i]!, ...a[m]!, ...a[m]!, ...b[i]!, ...b[m]!);
      }
    }
    g.mesh(mesh(pos), look);
  };
  // 裡面的長袍，再套上較短的外衣
  body([[-0.4, 3.75, 3, 0.09], [1, 3.6, 2.9, 0.09], [6, 3.15, 2.6, 0.08], [12, 2.7, 2.3, 0.07]], 15, { ...stone, power: 0.36 });
  body([[7.4, 2.95, 2.5, 0.05], [12, 2.85, 2.4, 0.05], [17, 2.85, 2.35, 0.05], [20.5, 3.2, 2.4, 0.04], [23, 3.5, 2.2, 0.02], [24.6, 3.1, 2, 0], [25.6, 1.5, 1.4, 0]], 7, stone);
  // 外衣從左肩斜披而下，在身前垂成一片
  g.tube([[2.6, 24, 1.8], [1.5, 20, 2.5], [-0.6, 15, 2.6], [-2.7, 10.4, 1.6]], 0.26, dim, { smooth: true });
  g.tube([[1.7, 20, 2.3], [1.9, 14, 2.3], [1.7, 7.4, 2.4]], 0.24, dim, { smooth: true });
  for (const s of [-1, 1]) {
    // 袖子：上緣水平，下緣垂著布褶，越往手腕越窄
    const upper: Point[] = [[2, 24.9], [6, 24.7], [10.6, 24.3], [10.8, 22.7], [10, 21], [7.6, 20.4], [5.2, 19.4], [3, 17.6]];
    g.extrude(upper.map(([x, y]): Point => [x * s, y]), 2, [0, 0, 0], stone);
    g.extrude(upper.map(([x, y]): Point => [x * s * 0.97, 22.9 + (y - 22.9) * 0.66]), 3, [0, 0, 0], stone);
    for (const [x, y] of [[4.4, 19.6], [6.2, 20.3], [8, 20.8], [9.4, 21.2]] as const) g.bar([x * s, y, 1.1], [(x + 0.9) * s, 24, 1.45], 0.26, dim, 4);
    g.tube([[10 * s, 23.5, 0], [12 * s, 23.4, 0.1]], 0.75, stone, { sides: 7 });
    g.mesh(new THREE.SphereGeometry(1, 10, 7).scale(1.5, 0.46, 0.62), stone, [13.1 * s, 23.4, 0.2]);
    g.bar([12.6 * s, 23.6, 0.3], [13.2 * s, 24.5, 0.5], 0.2, stone, 4);
  }
  g.cylinder(1, 0.95, 1.8, [0, 25.2, 0.2], stone, 10);
  g.in({ at: [0, 28, 0.6], lean: 12 }, (s) => {
    s.mesh(new THREE.SphereGeometry(1, 14, 12).scale(1.18, 1.75, 1.3), stone);
    // 及肩的長髮與鬍子
    s.mesh(new THREE.SphereGeometry(1, 14, 10).scale(1.5, 1.75, 1.2), dim, [0, 0.05, -0.55]);
    for (const e of [-1, 1]) s.tube([[e * 1.05, 1, 0.3], [e * 1.35, -0.6, 0.3], [e * 1.25, -2.2, 0.1]], 0.38, dim, { smooth: true });
    s.mesh(new THREE.ConeGeometry(0.62, 1.3, 8).rotateX(Math.PI), dim, [0, -1.75, 0.75]);
    s.box([0.3, 0.8, 0.35], [0, -0.45, 1.25], stone);
  });
}

/** 駝背山：左側是近乎垂直的岩壁，右側是長滿樹的山脊慢慢降下去 */
function corcovado(g: Pen) {
  const cliff = along([[150, 0], [138, 0.2], [124, 0.42], [108, 0.62], [84, 0.8], [52, 0.93], [20, 1]]);
  const slope = along([[330, 0], [262, 0.14], [206, 0.3], [166, 0.44], [138, 0.54], [98, 0.66], [66, 0.8], [40, 0.92], [20, 1]]);
  const right = (a: number) => {
    const t = Math.min(1, Math.max(0, (Math.cos(a) + 0.55) / 1.4));
    return t * t * (3 - 2 * t);
  };
  const hill: Crag = { top: 213, reach: (a, f) => cliff(f) + (slope(f) - cliff(f)) * right(a), tree: (a) => 0.2 + 0.74 * Math.min(1, right(a) * 2.1), power: 0.2 };
  crag(g, hill);
  g.cylinder(19, 16, 7, [0, 207, 0], { color: 0x8a7c6c, light: 0xffd8a0, power: 0.34 }, 12);
  g.lamps(Array.from({ length: 12 }, (_, i): Vec3 => [Math.cos((i / 12) * 6.283) * 17, 216, Math.sin((i / 12) * 6.283) * 17]), 0xffe2b0, 3);
  // 樹林裡之字形上山的路
  g.lamps(Array.from({ length: 34 }, (_, i): Vec3 => {
    const t = i / 33;
    const p = onCrag(hill, 0.3 + Math.abs(((t * 3.2) % 2) - 1) * 0.95, 0.08 + 0.86 * t);
    return [p[0] + 4, p[1] + 5, p[2] + 7];
  }), 0xffb860, 3.2);
  g.in({ at: [0, 258, 0], scale: 4.6 }, redeemer);
}

/** 糖麵包山與前面較矮的烏爾卡山，兩段纜車連到山頂 */
function sugarloaf(g: Pen) {
  // 糖麵包山：左側幾乎垂直，右側稍緩，頂端渾圓
  const steep = along([[92, 0], [88, 0.2], [83, 0.42], [75, 0.62], [62, 0.8], [46, 0.92], [28, 0.98], [18, 1]]);
  g.in({ at: [92, 0, -20] }, (s) => crag(s, { top: 259, reach: (a, f) => steep(f) * (1 + 0.2 * (1 - f) * Math.cos(a)), tree: (a) => 0.16 + 0.08 * Math.cos(a), power: 0.24 }));
  const low = along([[136, 0], [126, 0.2], [112, 0.45], [92, 0.68], [64, 0.88], [36, 0.98], [20, 1]]);
  g.in({ at: [-104, 0, 16] }, (s) => crag(s, { top: 123, reach: (_, f) => low(f), tree: (a) => 0.5 - 0.12 * Math.cos(a), power: 0.18 }));
  const [ground, urca, top]: Vec3[] = [[-238, 14, 50], [-104, 130, 16], [76, 264, -20]];
  const cable: Look = { color: 0xb0b8c8, light: 0xd8e4ff, power: 0.42, wash: 'even' };
  const hang = (a: Vec3, b: Vec3, sag: number) => Array.from({ length: 11 }, (_, i): Vec3 => {
    const t = i / 10;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  });
  for (const [a, b, sag, at] of [[ground!, urca!, 9, 6], [urca!, top!, 16, 5]] as const) {
    for (const z of [-3, 3]) g.tube(hang([a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z], sag), 0.65, cable, { sides: 3 });
    const c = hang(a, b, sag)[at]!;
    g.mesh(new THREE.SphereGeometry(1, 12, 8).scale(9, 5.4, 5), { color: 0xf0f0f0, light: 0xffe8b0, power: 1, wash: 'even' }, [c[0], c[1] - 8, c[2]]);
    g.lamps([[c[0], c[1] - 8, c[2] + 6]], 0xffe8b0, 5);
  }
  for (const p of [urca!, top!]) {
    g.box([34, 7, 16], [p[0], p[1] - 9, p[2]], { color: 0xd8d0c4, light: 0xffd8a0, power: 0.6, windows: { on: 0.9, size: [5, 7] } });
    g.string([p[0] - 24, p[1] - 3, p[2] + 9], [p[0] + 24, p[1] - 3, p[2] + 9], 7, 0xffe0a8, 3.6);
  }
}

/** 馬拉卡納球場：橢圓看臺，上面是一圈往外伸的白色薄膜屋頂 */
function maracana(g: Pen) {
  g.in({ scale: [1.15, 1, 0.95] }, (s) => {
    s.lathe([[104, 0], [112, 24], [110, 28]], [0, 0, 0], { color: 0xb8b0a4, light: 0xffdcae, power: 0.4 }, 40);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      s.bar([Math.cos(a) * 118, 0, Math.sin(a) * 118], [Math.cos(a) * 113, 27, Math.sin(a) * 113], 1.8, { color: 0xe0d8cc, light: 0xffe8c8, power: 0.6 });
    }
    s.lathe([[126, 27], [112, 34], [76, 41], [58, 39]], [0, 0, 0], { color: 0xffffff, light: 0xb8ffd8, power: 0.5, wash: 'even' }, 40);
    s.lathe([[126.5, 26], [126.5, 29]], [0, 0, 0], { color: 0xffffff, light: 0xffffff, power: 0.9, wash: 'even' }, 40);
  });
}

/** 拉帕水道橋：兩層白色拱，橋上有黃色小電車 */
function aqueduct(g: Pen) {
  const wall: Look = { color: 0xf2ece0, light: 0xffe8c4, power: 0.32, wash: 'even' };
  g.arcade(210, 17, 8, 14, [0, 0, 0], wall, { open: 0.66, rise: 0.84 });
  g.box([212, 1.4, 9.4], [0, 17, 0], wall);
  g.arcade(210, 14, 7, 14, [0, 18.4, 0], wall, { open: 0.6, rise: 0.8 });
  g.box([212, 1.6, 9], [0, 32.4, 0], wall);
  g.box([17, 6, 5], [34, 34.4, 0], { color: 0xf0b020, light: 0xffc030, power: 0.7, windows: { color: 0xfff0c0, on: 1, size: [3, 5], power: 0.8 } });
  g.box([18.4, 1, 6], [34, 40.4, 0], { color: 0xf8e8c0, light: 0xffe090, power: 0.7 });
}

/** 貧民窟：顏色鮮豔的磚屋一間疊一間，從山腳堆到半山腰 */
function favela(k: Kit, bearing: number, r: number, radius: number, height: number, count: number) {
  const rand = k.random;
  const colors = [0xc8694a, 0xb8805a, 0x5a9ab0, 0xd8b050, 0x8ab070, 0xc88a90, 0xa86a50, 0xd8c8b0];
  k.at({ bearing, r }, (g) => {
    g.dome(radius, [0, 0, 0], { color: 0x2c4234 }, height, 32);
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.03 + 0.94 * rand());
      const d = radius * (0.3 + 0.68 * Math.sqrt(rand()));
      const y = height * Math.sqrt(1 - (d / radius) ** 2) - 5;
      const [w, h] = [9 + rand() * 8, 12 + rand() * 12];
      g.in({ at: [Math.cos(a) * d, y, Math.sin(a) * d], turn: (rand() - 0.5) * 40 }, (s) => {
        s.box([w, h, 10], [0, 0, 0], { color: colors[Math.floor(rand() * 8)]!, light: 0xffb878, power: 0.24, windows: { color: 0xffd080, on: 0.42, size: [4, 4.6], power: 0.95 } });
        if (i % 4 === 0) s.box([w * 0.6, 5, 7], [0, h, 0], { color: colors[i % 8]!, light: 0xffb878, power: 0.2 });
        if (i % 3 === 0) s.cylinder(1.4, 1.4, 2, [w * 0.25, h, 2], { color: 0x4a88d0, light: 0x6aa8ff, power: 0.3 }, 6);
      });
    }
    g.lamps(Array.from({ length: 36 }, (): Vec3 => {
      const a = Math.PI * rand();
      const d = radius * (0.2 + 0.78 * rand());
      return [Math.cos(a) * d, height * Math.sqrt(1 - (d / radius) ** 2) + 14, Math.sin(a) * d + 6];
    }), 0xffc068, 4);
  });
}

export default city({
  sky: { horizon: 0x2c4468 },
  echo: 'mountains',
  build(k) {
    // 左邊是科帕卡巴納海灘，右邊的海灣口在糖麵包山旁邊
    k.land({ from: -100, to: -20, r: 866, height: 3, color: 0xe0c89c, light: 0xffd8a0, power: 0.12 });
    k.land({ from: -100, to: 42, r: (b) => (b < -20 ? 900 : b > 34 ? 884 + (b - 34) ** 2 * 5 : 884), color: 0x2a3630 });
    k.land({ from: 72, to: 262, color: 0x283830 });
    // 雙兄弟山、頂部平坦的加維亞岩，以及蒂茹卡的群山
    k.hills({ r: 1750, color: 0x2c4654, rough: 0.05, ridge: [[-104, 40], [-92, 120], [-86, 200], [-83, 345], [-77, 360], [-75, 230], [-71, 150], [-67, 200], [-63.5, 372], [-60.5, 268], [-58, 300], [-54, 160], [-48, 90]] });
    k.hills({ r: 2100, color: 0x2a4260, rough: 0.06, ridge: [[-60, 90], [-48, 250], [-40, 330], [-30, 270], [-20, 380], [-11, 300], [-2, 220], [8, 340], [15, 420], [22, 290], [30, 200], [40, 110], [50, 0]] });
    k.hills({ from: 48, to: 270, r: 1950, height: 300, seed: 17, color: 0x2a4058, lights: 220 });
    k.at({ bearing: -3, r: 1090 }, corcovado);
    k.at({ bearing: 30, r: 1040 }, sugarloaf);
    k.at({ bearing: 13.5, r: 945, y: 5, scale: 0.6 }, maracana);
    k.at({ bearing: -16.5, r: 915, y: 5, scale: 0.86 }, aqueduct);
    favela(k, -28, 1100, 150, 98, 170);
    favela(k, -37, 1170, 140, 124, 120);
    favela(k, -70, 1130, 150, 92, 110);
    // 海灘大道旁高度整齊的旅館與公寓，連成一道牆
    k.blocks({ from: -98, to: -21, count: 50, r: [918, 948], height: [34, 52], width: [26, 36], bias: 1, colors: [0xd8d0c4, 0xc8bca8, 0xe0dcd4, 0xb0a898], light: 0xffd8a8, power: 0.09, windows: { color: 0xffdca0, on: 0.5, size: [5, 4.4], power: 0.75 } });
    k.blocks({ from: -98, to: -42, count: 34, r: [985, 1080], height: [36, 80], colors: [0x9a948c, 0x8a8078, 0xb0a89c], clear: [[-79, -61], [-45, -20]] });
    k.blocks({ from: -21, to: 20, count: 31, r: [960, 1010], height: [18, 44], width: [18, 34], colors: [0xc8b8a0, 0xa89880, 0xb88a6a], light: 0xffc890, power: 0.12, clear: [[-12.5, 6.5], [9, 18]] });
    k.blocks({ from: 76, to: 260, count: 80, height: [16, 70], colors: [0xa8a098, 0x8a8480, 0xb0a490] });
    k.trees({ from: -14, to: 11, count: 90, r: [890, 950], size: [12, 22], color: 0x2a5038, clear: [[9, 18], [-23, -11.4]] });
    k.trees({ kind: 'palm', from: -98, to: -20, count: 44, r: [897, 904], size: [15, 22], color: 0x3f7a48, light: 0xffd890, power: 0.16 });
    k.trees({ from: 74, to: 260, count: 70, color: 0x24463a });
    // 沿著海灘彎成弧形的燈鏈
    k.quay({ from: -99, to: -20.5, r: 886, y: 10, step: 0.9, color: 0xffe0a8, size: 4 });
    k.quay({ from: -19, to: 20, r: 880, y: 11, step: 1.3 });
    k.quay({ from: 74, to: 260 });
  },
});
