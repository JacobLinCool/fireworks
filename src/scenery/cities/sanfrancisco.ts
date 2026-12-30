import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const ORANGE: Look = { color: 0xd4452e, light: 0xff8850, power: 0.5 };
const STEEL: Look = { ...ORANGE, power: 0.34, wash: 'even' };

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

/** 馬林岬角：長滿乾草的光禿山丘，一道道山脊伸進海裡 */
function headlands(k: Kit) {
  const ridge: Point[] = [[4.5, 0], [8, 62], [12, 150], [18, 215], [25, 240], [33, 190], [42, 235], [52, 170], [64, 120], [76, 70], [86, 0]];
  const top = (b: number) => {
    const i = Math.max(1, ridge.findIndex((p) => p[0] >= b));
    const [p, q] = [ridge[i - 1]!, ridge[i]!];
    return p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
  };
  const [nb, nt] = [120, 11];
  const spot = (i: number, j: number): Vec3 => {
    const b = 4.5 + (i / nb) * 81.4 + (j < nt ? (noise(i * 2.7, j * 3.1) - 0.5) * 0.5 : 0);
    const t = j / nt;
    const h = top(Math.min(85.9, Math.max(4.5, b)));
    // 山脊由上往下、斜斜地分岔
    const spur = 1 - Math.abs(rough(b * 0.21 + t * 1.1, t * 1.6 + 3) * 2 - 1);
    const y = j ? h * t ** 0.75 * (0.62 + 0.5 * spur) + (rough(b * 0.5, t * 5) - 0.5) * 22 * Math.min(1, h / 90) : -2;
    const r = 1235 + 330 * t - spur * 95 * (1 - t) * Math.min(1, h / 120);
    const a = (b * Math.PI) / 180;
    return [Math.sin(a) * r, Math.max(-2, y), -Math.cos(a) * r];
  };
  const parts: number[][] = [[], [], []];
  for (let i = 0; i < nb; i++) for (let j = 0; j < nt; j++) {
    const [a, b, c, d] = [spot(i, j), spot(i + 1, j), spot(i, j + 1), spot(i + 1, j + 1)];
    for (const t of [[a, b, c], [c, b, d]] as const) {
      const v = rough(i * 0.16, j * 0.4) + j * 0.012;
      parts[v > 0.58 ? 0 : v > 0.44 ? 1 : 2]!.push(...t[0], ...t[1], ...t[2]);
    }
  }
  [0x9c9878, 0x808468, 0x5c6a58].forEach((color, i) => parts[i]!.length && k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(parts[i]!, 3)), { color, light: 0x8a94a8, power: 0.05, wash: 'even' }));
  const rand = k.random;
  k.lamps(Array.from({ length: 46 }, (): Vec3 => {
    const p = spot(Math.floor(22 + rand() * 92), Math.floor(1 + rand() ** 1.6 * 5));
    return [p[0] * 0.99, p[1] + 5, p[2] * 0.99];
  }), 0xffc27a, 3);
}

/** 金門大橋的橋塔：兩根逐段縮小的方柱，橋面以上四道橫樑，以下是交叉斜撐 */
function gateTower(g: Pen) {
  const h = 226;
  const steps = [[0, 66, 11, 15], [66, 44, 9.6, 13.4], [110, 42, 8.6, 12], [152, 38, 7.6, 10.6], [190, 36, 6.6, 9.4]] as const;
  g.box([30, 13, 64], [0, -4, 0], { color: 0xa59a8c, light: 0xffc890, power: 0.35 });
  for (const s of [-1, 1]) {
    for (const [y, tall, w, d] of steps) {
      g.box([d, tall, w], [0, y + 6, s * 18.5], { ...ORANGE, power: 0.42 });
      // 柱面的直溝，讓方柱看得出裝飾藝術的線條
      for (const x of [-d * 0.3, 0, d * 0.3]) g.box([1.3, tall - 2, w + 1], [x, y + 6, s * 18.5], { ...ORANGE, power: 0.6 });
    }
    g.box([8, 4, 5], [0, h + 6, s * 18.5], ORANGE);
    g.lamps([[0, h + 13, s * 18.5]], 0xff3b2a, 6, true);
  }
  // 橫樑：上下兩緣較亮，中間是凹進去的折板
  for (const [y, tall, d] of [[107, 11, 11], [149, 10, 9.6], [187, 9, 8.4], [220, 11, 7.6]] as const) {
    g.box([d * 0.8, tall, 34], [0, y, 0], { ...ORANGE, power: 0.4 });
    for (const dy of [0, tall - 1.6]) g.box([d, 1.8, 34], [0, y + dy, 0], { ...ORANGE, power: 0.75, wash: 'even' });
    for (const z of [-13, 13]) g.in({ at: [0, y, z], turn: 90 }, (s) => s.extrude([[-4, 0], [4, 0], [z > 0 ? -4 : 4, -5]], d * 0.7, [0, 0, 0], ORANGE));
  }
  for (const [a, b] of [[10, 34], [34, 60]] as const) {
    for (const s of [-1, 1]) g.bar([0, a, -14 * s], [0, b, 14 * s], 1.7, STEEL);
    g.box([7, 3, 30], [0, b, 0], STEEL);
  }
}

/** 金門大橋：主纜、吊索、桁架橋面與兩端的混凝土塔門 */
function goldenGate(g: Pen) {
  const half = 262;
  const end = 392;
  const deck = 68;
  for (const x of [-half, half]) g.in({ at: [x, 0, 0] }, gateTower);
  const cable = (x: number) => {
    const a = Math.abs(x);
    return a <= half ? 79 + 152 * (a / half) ** 2 : 231 - 155 * ((a - half) / (end - half)) ** 0.92;
  };
  g.box([end * 2, 2.6, 27], [0, deck, 0], { color: 0x8a4a3e, light: 0xffa060, power: 0.4, wash: 'even' });
  for (const z of [-13.5, 13.5]) {
    g.box([end * 2, 1.6, 1.2], [0, deck + 1.6, z], { ...STEEL, power: 0.6 });
    g.box([end * 2, 1.3, 1.2], [0, deck - 8.5, z], STEEL);
    for (let x = -end; x < end; x += 13) {
      g.bar([x, deck - 8, z], [x + 6.5, deck, z], 0.55, STEEL, 3);
      g.bar([x + 6.5, deck, z], [x + 13, deck - 8, z], 0.55, STEEL, 3);
    }
    const line = Array.from({ length: 73 }, (_, i): Vec3 => [-end + (i * end) / 36, cable(-end + (i * end) / 36), z * 1.37]);
    g.tube(line, 1.35, { ...STEEL, power: 0.5 }, { sides: 5 });
    for (let x = -end + 12; x < end; x += 14) if (Math.abs(Math.abs(x) - half) > 8) g.bar([x, deck, z], [x, cable(x), z * 1.37], 0.42, { ...STEEL, power: 0.28 }, 3);
    g.string([-end, deck + 9, z], [end, deck + 9, z], 56, 0xffb45a, 3.6);
  }
  for (const s of [-1, 1]) {
    for (const z of [-16, 16]) {
      g.box([14, 92, 11], [s * end, 0, z], { color: 0xbcae98, light: 0xffce94, power: 0.42 });
      g.box([10, 8, 8], [s * end, 92, z], { color: 0xbcae98, light: 0xffce94, power: 0.5 });
    }
  }
}

/** 泛美金字塔：細長的四角錐，兩側有升降梯井的翼，頂端是發亮的鋁製尖塔 */
function pyramid(g: Pen) {
  const wall: Look = { color: 0xe2ded6, light: 0xfff0dc, power: 0.2, windows: { color: 0xffe2ae, on: 0.5, size: [3, 4], power: 0.6 } };
  const at = (y: number) => 27 * (1 - y / 262);
  for (let x = -20; x <= 20; x += 10) for (const z of [-20, 20]) g.bar([x - 4, 0, z * 1.1], [x, 11, z], 1.2, wall);
  g.cylinder(at(10) * Math.SQRT2, at(204) * Math.SQRT2, 194, [0, 10, 0], wall, 4);
  g.cylinder(at(204) * Math.SQRT2, 0.3, 58, [0, 204, 0], { color: 0xf4f6ff, light: 0xffffff, power: 0.9, wash: 'even' }, 4);
  for (const s of [-1, 1]) g.extrude([[s * at(112) * 0.9, 112], [s * (at(112) + 5), 112], [s * (at(205) + 7), 205], [s * at(205) * 0.8, 205]], 7, [0, 0, 0], { ...wall, windows: undefined, power: 0.36 });
  g.lamps([[0, 262, 0]], 0xffffff, 12);
}

/** 科伊特塔：有直溝的圓柱，頂端是一圈拱窗 */
function coit(g: Pen) {
  const wall: Look = { color: 0xd8d2c4, light: 0xfff0d4, power: 0.6 };
  g.box([26, 7, 26], [0, 0, 0], wall);
  g.cylinder(6.6, 6, 48, [0, 7, 0], wall, 20);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.bar([Math.cos(a) * 6.8, 7, Math.sin(a) * 6.8], [Math.cos(a) * 6.3, 55, Math.sin(a) * 6.3], 0.75, { ...wall, power: 0.75 }, 4);
  }
  g.cylinder(7.2, 7.2, 1.6, [0, 55, 0], wall, 20);
  g.cylinder(5.4, 5.4, 9, [0, 56, 0], { color: 0x6a5030, light: 0xffc26a, power: 0.9, wash: 'even' }, 16);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.box([1.5, 9, 1.5], [Math.cos(a) * 6.4, 56, Math.sin(a) * 6.4], wall);
  }
  g.cylinder(7.2, 7.2, 2.4, [0, 64.5, 0], wall, 20);
  g.cylinder(5.4, 5.2, 4, [0, 67, 0], wall, 16);
}

/** 彩繪女士：一排維多利亞屋，尖山牆、凸窗與門廊 */
function paintedLadies(g: Pen) {
  const colors = [0xe4b8a0, 0x9fc4b4, 0xe8d49a, 0xb4c4dc, 0xd8a8a4, 0xe6dcc4, 0xa8b894];
  const trim: Look = { color: 0xf6f0e4, light: 0xfff0d8, power: 0.42, wash: 'even' };
  const glow: Look = { color: 0x604020, light: 0xffc46a, power: 0.95, wash: 'even' };
  colors.forEach((color, i) => {
    g.in({ at: [(i - 3) * 9.4, i * 0.7, 0] }, (s) => {
      const wall: Look = { color, light: 0xffdcb4, power: 0.4 };
      s.box([9.4, 4, 16], [0, -3, 0], { color: 0x8a8278, light: 0xffd0a0, power: 0.2 });
      s.extrude([[-4.2, 0], [4.2, 0], [4.2, 10], [0, 16], [-4.2, 10]], 14, [0, 1, 0], wall);
      for (const e of [-1, 1]) s.bar([e * 4.7, 10.6, 7.6], [0, 17.4, 7.6], 0.42, trim);
      for (const e of [-1, 1]) s.in({ at: [e * 2.4, 14.2, 0], tilt: -e * 55 }, (r) => r.box([8.6, 0.5, 15.6], [0, 0, 0], { color: 0x4a4450 }));
      s.box([8.6, 0.6, 1], [0, 10.6, 7.3], trim);
      s.box([8.6, 0.5, 0.9], [0, 5.6, 7.3], trim);
      s.cylinder(2.3, 2.3, 8.6, [-1.7, 1.4, 6.8], wall, 8);
      s.cylinder(2.6, 1.6, 1, [-1.7, 10, 6.8], trim, 8);
      for (const y of [2.6, 7]) for (const x of [-2.6, -0.8]) s.box([1.1, 2.4, 0.4], [x, y, 9], glow);
      s.box([1.5, 2.4, 0.4], [2.5, 7, 7.2], glow);
      s.box([1.4, 2, 0.4], [0, 12, 7.2], glow);
      s.box([2.6, 0.5, 2.4], [2.6, 5, 8], trim);
      for (const x of [1.5, 3.7]) s.box([0.35, 4, 0.35], [x, 1, 9], trim);
      s.box([1.4, 3, 0.3], [2.6, 1.2, 7.2], { color: 0x5a3020, light: 0xffb060, power: 0.5 });
      for (let k = 0; k < 4; k++) s.box([2.4, 0.8, 1], [2.6, 0.4 - k * 0.8, 9.4 + k], trim);
    });
  });
  g.box([74, 3, 24], [0, -4, 18], { color: 0x35503a, light: 0xffd8a0, power: 0.12 });
}

/** 惡魔島：岩石小島上的長形牢房、水塔與燈塔 */
function alcatraz(g: Pen) {
  const rock: Look = { color: 0x5c5a52, light: 0xffc890, power: 0.14 };
  const wall: Look = { color: 0xb8ae9c, light: 0xffd8a4, power: 0.42, windows: { color: 0xffd894, on: 0.4, size: [5, 8], power: 0.7 } };
  for (const [x, w, h, d] of [[0, 78, 17, 40], [-50, 46, 11, 32], [52, 48, 12, 34], [10, 58, 22, 24]] as const) g.mesh(new THREE.IcosahedronGeometry(1, 2).scale(w, h, d), rock, [x, 0, 0]);
  g.box([92, 16, 24], [4, 18, 0], wall);
  g.box([94, 1.6, 26], [4, 34, 0], { ...wall, windows: undefined });
  g.box([26, 12, 20], [-52, 9, 4], wall);
  g.box([30, 14, 16], [56, 10, 2], wall);
  g.box([18, 9, 14], [84, 5, 4], wall);
  g.cylinder(2.6, 2, 28, [64, 20, 10], { color: 0xe8e4da, light: 0xfff0d8, power: 0.6 }, 8);
  g.cylinder(2, 1.6, 3.4, [64, 48, 10], { color: 0xffffff, light: 0xfff4c8, power: 2, wash: 'even' }, 8);
  g.lamps([[64, 50, 10]], 0xfff2c4, 22);
  for (const x of [-4, 4]) for (const z of [-4, 4]) g.bar([-74 + x, 6, z], [-74 + x * 0.7, 26, z * 0.7], 0.7, { color: 0x8a8078, light: 0xffc890, power: 0.4 });
  g.cylinder(6, 6, 9, [-74, 26, 0], { color: 0x9a9084, light: 0xffd0a0, power: 0.45 }, 12);
  g.cylinder(6.4, 0, 3.6, [-74, 35, 0], { color: 0x7a7068 }, 12);
  g.string([-96, 7, 26], [96, 7, 26], 15, 0xffc27a, 3);
}

/** 賽富時大樓一帶的圓角塔：往上收的橢圓頂，頂端是一圈光 */
function roundTower(g: Pen) {
  const look: Look = { color: 0x8a9cb0, light: 0xc4d8ff, power: 0.16, windows: { color: 0xf0f4ff, on: 0.5, size: [4, 4.6], power: 0.55 } };
  // 平面拼成的圓角，窗戶才會整齊
  const tower = new THREE.LatheGeometry([[29, 0], [29, 120], [27.4, 190], [23.6, 250], [20.4, 280]].map(([x, y]) => new THREE.Vector2(x, y)), 14).toNonIndexed();
  tower.computeVertexNormals();
  g.mesh(tower, look);
  g.lathe([[20.4, 0], [17, 22], [13, 36], [0, 37]], [0, 280, 0], { color: 0xdfe8ff, light: 0xb8ccff, power: 0.75, wash: 'even' }, 24);
}

/** 蘇特羅塔：山頂上的三腳電視塔，中段收腰，紅白相間 */
function sutro(g: Pen) {
  const red: Look = { color: 0xd8503c, light: 0xff7a50, power: 0.5, wash: 'even' };
  const p = (k: number, r: number, y: number): Vec3 => [Math.sin((k * 2 * Math.PI) / 3) * r, y, Math.cos((k * 2 * Math.PI) / 3) * r];
  const levels = [[24, 0], [17, 60], [11, 120], [15, 175], [15, 195]] as const;
  for (let k = 0; k < 3; k++) {
    for (let i = 1; i < levels.length; i++) {
      const [a, b] = [levels[i - 1]!, levels[i]!];
      g.bar(p(k, a[0], a[1]), p(k, b[0], b[1]), 1.7, i % 2 ? red : { ...red, color: 0xf0e8e0, light: 0xffe8d8 });
      g.bar(p(k, b[0], b[1]), p(k + 1, b[0], b[1]), 1.2, red);
    }
    g.bar(p(k, 15, 195), p(k, 15, k ? 262 : 280), 1, red);
    g.lamps([p(k, 15, k ? 264 : 282), p(k, 11, 120)], 0xff3b2a, 7, true);
  }
}

/** 山坡住宅：圓緩的山丘上，順著坡度排滿淺色小屋 */
function hillTown(k: Kit, bearing: number, r: number, radius: number, height: number, count: number) {
  const rand = k.random;
  const colors = [0xcfc4b4, 0xd8b8a4, 0xb4c0c4, 0xe0d8c4, 0xa8b0a0];
  k.at({ bearing, r }, (g) => {
    g.dome(radius, [0, 0, 0], { color: 0x2c3a3a }, height, 28);
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.02 + 0.96 * rand());
      const d = radius * (0.2 + 0.78 * Math.sqrt(rand()));
      const y = height * Math.sqrt(1 - (d / radius) ** 2) - 4;
      const [w, h] = [12 + rand() * 9, 11 + rand() * 10];
      g.in({ at: [Math.cos(a) * d, y, Math.sin(a) * d] }, (s) => {
        const wall: Look = { color: colors[i % 5]!, light: 0xffcf9a, power: 0.16, windows: { color: 0xffd08a, on: 0.45, size: [4, 5], power: 0.8 } };
        if (i % 3) s.box([w, h + 5, 12], [0, 0, 0], wall);
        else s.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + w * 0.45], [-w / 2, h]], 12, [0, 0, 0], wall);
      });
    }
  });
}

/** 海霧：一團團很暗的大光點，貼著水面飄過橋下 */
function fog(k: Kit, from: number, to: number, r: Point, y: Point, count: number) {
  const rand = k.random;
  k.lamps(
    Array.from({ length: count }, (_, i): Vec3 => {
      const b = ((from + ((to - from) * (i + rand())) / count) * Math.PI) / 180;
      const d = r[0] + (r[1] - r[0]) * rand();
      return [Math.sin(b) * d, y[0] + (y[1] - y[0]) * rand() ** 1.6, -Math.cos(b) * d];
    }),
    0x10151d,
    110,
  );
}

export default city({
  sky: { horizon: 0x31415f },
  echo: 'mountains',
  build(k) {
    // 左邊是舊金山，右邊是馬林岬角，中間的海峽通往太平洋
    k.land({ from: -120, to: -13, color: 0x2c3340 });
    k.land({ from: 24, to: 240, color: 0x2a3138, r: (b) => (b < 50 ? 1130 - (b - 24) * 9 : 896) });
    headlands(k);
    k.hills({ from: 70, to: 250, r: 1900, height: 260, seed: 3, color: 0x263350, lights: 260 });
    k.hills({ r: 1750, color: 0x283448, ridge: [[-110, 60], [-90, 120], [-74, 190], [-66, 235], [-61, 215], [-56, 230], [-48, 130], [-38, 70], [-26, 0]], lights: 150 });
    k.at({ bearing: -0.5, r: 1205, turn: 46 }, goldenGate);
    k.at({ bearing: -42, r: 1060, y: 4 }, pyramid);
    k.at({ bearing: -52, r: 1190, y: 4, scale: 0.92 }, roundTower);
    k.at({ bearing: -63, r: 1880, y: 215 }, sutro);
    hillTown(k, -32.5, 1090, 120, 74, 95);
    k.at({ bearing: -32.5, r: 1090, y: 72, scale: 1.45 }, coit);
    hillTown(k, -72, 1090, 150, 60, 110);
    hillTown(k, -20.5, 1130, 100, 46, 70);
    k.at({ bearing: -23.5, r: 925, y: 12, scale: 2.1 }, paintedLadies);
    k.at({ bearing: 35, r: 945, scale: 1.15 }, alcatraz);
    k.blocks({ from: -66, to: -37, count: 34, r: [1090, 1330], height: [80, 215], width: [28, 46], bias: 1.2, clear: [[-44.4, -39.6], [-54.4, -49.6]], colors: [0x7c7468, 0x5c5450, 0x4a5a6c, 0x8a8478], windows: { color: 0xffe0b0, on: 0.45 }, beacon: true });
    k.blocks({ from: -108, to: -29, count: 54, r: [900, 1010], height: [16, 48], width: [16, 28], clear: [[-44.4, -39.6]], colors: [0xb8a898, 0xc8b8a8, 0x9aa4a8, 0xb09a88], light: 0xffcf9a, power: 0.12, windows: { size: [4, 5], on: 0.45 } });
    k.blocks({ from: 82, to: 240, count: 80, height: [12, 34], width: [16, 30], roof: 'gable', colors: [0xa89c8c, 0x8c8a84] });
    k.trees({ from: -120, to: -30, count: 40, size: [8, 14] });
    k.trees({ from: 55, to: 240, count: 90 });
    k.trees({ from: -29, to: -18, count: 12, r: [884, 892], size: [7, 10] });
    k.quay({ from: -118, to: -13.5 });
    k.quay({ from: 60, to: 240, step: 3 });
    fog(k, 6, 30, [1080, 1235], [6, 62], 230);
    fog(k, -13, 7, [1230, 1560], [4, 40], 130);
  },
});
