import { city, shoreline, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const IRON: Look = { color: 0xd8923c, light: 0xffa22e, power: 0.8, wash: 'even' };
const BRIGHT: Look = { color: 0xffb850, light: 0xffb440, power: 1.1, wash: 'even' };
const STONE: Look = { color: 0xd8c8a8, light: 0xffd9a0, power: 0.45 };
const EDGE: Look = { color: 0xf0e2c4, light: 0xffe2b0, power: 0.7 };
const ZINC: Look = { color: 0x8796b4, light: 0x9db4e0, power: 0.26, wash: 'even' };
const SHADE: Look = { color: 0x3a2c20, light: 0xffa040, power: 0.12 };

const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** 艾菲爾鐵塔的外緣半寬與塔腳寬度，中間高度用內插 */
const PROFILE = [
  [0, 62.5, 26],
  [28, 47.5, 21.5],
  [57, 35.5, 17],
  [86, 25.5, 13],
  [115, 18.8, 10.4],
  [150, 13.2, 9],
  [190, 9.6, 9.6],
  [230, 7, 7],
  [276, 5, 5],
] as const;
const profile = (y: number) => {
  const i = Math.max(1, PROFILE.findIndex((p) => p[0] >= y));
  const [a, b] = [PROFILE[i - 1]!, PROFILE[i]!];
  const t = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as const;
};

/** 艾菲爾鐵塔：四隻格構塔腳往內收、合而為一，腳間有裝飾弧拱 */
function eiffel(g: Pen) {
  // 四邊形斷面的一段格構，corners 給出某個高度的四個角
  const lattice = (levels: number[], corners: (y: number) => Vec3[], chord: number, web: number) => {
    for (let k = 1; k < levels.length; k++) {
      const [a, b] = [corners(levels[k - 1]!), corners(levels[k]!)];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        g.bar(a[i]!, b[i]!, chord, BRIGHT, 4);
        g.bar(a[i]!, b[j]!, web, IRON, 3);
        g.bar(a[j]!, b[i]!, web, IRON, 3);
        g.bar(b[i]!, b[j]!, web * 1.2, IRON, 3);
        // 主格之間再補一道菱格，讓鐵架看起來夠密
        const [p, q, r, s] = [mix(a[i]!, a[j]!, 0.5), mix(b[i]!, b[j]!, 0.5), mix(a[i]!, b[i]!, 0.5), mix(a[j]!, b[j]!, 0.5)];
        if (i === 0 || i === 3) for (const [u, v] of [[p, r], [p, s], [q, r], [q, s]] as const) g.bar(u, v, web * 0.7, IRON, 3);
      }
    }
  };
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const corners = (y: number): Vec3[] => {
        const [o, l] = profile(y);
        return [[sx * o, y, sz * o], [sx * (o - l), y, sz * o], [sx * (o - l), y, sz * (o - l)], [sx * o, y, sz * (o - l)]];
      };
      lattice([4, 17, 30, 43, 56], corners, 1.25, 0.72);
      lattice([64, 77, 90, 102, 113], corners, 1.05, 0.6);
      g.box([31, 7, 31], [sx * 49.5, -2, sz * 49.5], { color: 0xb8a68a, light: 0xffc070, power: 0.5 });
    }
  const single = (y: number): Vec3[] => {
    const [o] = profile(y);
    return [[-o, y, o], [o, y, o], [o, y, -o], [-o, y, -o]];
  };
  lattice([121, 135, 149, 162, 175, 187, 198, 209, 220, 231, 242, 253, 264, 274], single, 1.05, 0.55);
  // 第二層以上兩腳之間的縫，往上越來越窄
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (const x of [-1, 1]) s.bar([x * 7.4, 121, 17.4], [0, 190, 9.6], 0.7, BRIGHT, 3);
      // 腳間的大弧拱：兩道圓弧，中間是放射狀的短桿
      const arc = (r: number, a: number): Vec3 => {
        const y = 10 + Math.sin(a) * r;
        return [Math.cos(a) * r * 1.03, y, profile(Math.min(y, 56))[0] + 0.6];
      };
      const n = 22;
      for (const r of [37, 41.5]) s.tube(Array.from({ length: n + 1 }, (_, i) => arc(r, (i / n) * Math.PI)), 0.95, BRIGHT);
      for (let i = 0; i <= n; i++) s.bar(arc(37, (i / n) * Math.PI), arc(41.5, (i / n) * Math.PI), 0.5, IRON, 3);
      // 第一層平台下方的橫桁架與迴廊
      s.truss([[-34, 51, 36.2], [34, 51, 36.2]], [[-34, 57, 35.8], [34, 57, 35.8]], 16, 0.8, BRIGHT);
      s.arcade(72, 5, 0.8, 12, [0, 57.4, 36.6], { ...IRON, power: 0.9 }, { open: 0.7 });
      s.box([73.5, 1.6, 2.4], [0, 56, 36.6], BRIGHT);
      s.box([73.5, 1, 2], [0, 62.4, 36.4], BRIGHT);
      s.truss([[-18, 109, 19.6], [18, 109, 19.6]], [[-19, 115, 19.8], [19, 115, 19.8]], 10, 0.6, BRIGHT);
      s.box([42, 1.4, 1.6], [0, 115, 20.6], BRIGHT);
      s.box([40, 1, 1.4], [0, 120.4, 19.6], BRIGHT);
      for (let i = 0; i <= 14; i++) s.box([0.6, 4.4, 0.6], [-20 + (i * 40) / 14, 116, 20.2], IRON);
    });
  g.box([66, 3, 66], [0, 57, 0], { ...IRON, power: 0.35 });
  g.box([38, 4.4, 38], [0, 116, 0], { ...IRON, power: 0.4 });
  // 頂層觀景台、小圓頂與天線
  g.cylinder(6.4, 9.6, 5, [0, 271, 0], IRON, 4);
  g.box([14.5, 5, 14.5], [0, 276, 0], { ...BRIGHT, power: 0.85 });
  g.box([16, 0.9, 16], [0, 281, 0], BRIGHT);
  g.box([9.5, 7, 9.5], [0, 282, 0], IRON);
  g.dome(5.4, [0, 289, 0], IRON, 4.6, 12);
  g.cylinder(2, 1.5, 12, [0, 293, 0], BRIGHT, 6);
  g.cylinder(0.9, 0.35, 25, [0, 305, 0], { ...IRON, light: 0xffd090 }, 5);
  g.lamps([[0, 295, 4]], 0xfff6e0, 13);
  g.lamps([[0, 331, 0]], 0xff3b2a, 6, true);
  // 整點時的白色閃光，散布在塔身上
  g.lamps(
    Array.from({ length: 150 }, (): Vec3 => {
      const y = 6 + g.random() ** 1.3 * 262;
      const [o, l] = profile(y);
      const s = g.random() < 0.5 ? -1 : 1;
      return [s * (o - g.random() * l), y, o + 1];
    }),
    0xffffff,
    3,
    true,
  );
}

/** 聖母院西立面：兩座平頂鐘塔、玫瑰窗、三座大門，後方是尖塔與飛扶壁 */
function notreDame(g: Pen) {
  const dark: Look = { ...SHADE, power: 0.3 };
  g.box([41, 44, 13], [0, 0, 0], STONE);
  for (const x of [-20.2, -7.2, 7.2, 20.2]) g.box([3, 45, 3.2], [x, 0, 6.8], EDGE);
  for (const x of [-13.6, 0, 13.6]) {
    for (const [k, z] of [[1, 6.7], [0.8, 6.9], [0.62, 7.1]] as const)
      g.extrude(([[-5, 0], [5, 0], [5, 7], [3.4, 11], [0, 14], [-3.4, 11], [-5, 7]] as const).map(([a, b]): Point => [a * k, b * (0.4 + k * 0.6)]), 0.5, [x, 0, z], k === 0.8 ? dark : EDGE);
    g.box([3.8, 7, 0.4], [x, 0, 7.5], { color: 0x5a3420, light: 0xffa040, power: 0.35 });
  }
  g.box([42, 0.8, 4], [0, 15.4, 5.6], EDGE);
  // 國王廊
  for (let i = 0; i < 28; i++) g.box([0.8, 3.4, 0.9], [-19 + i * 1.41, 16.4, 7], EDGE);
  g.box([42, 0.8, 4], [0, 20.6, 5.6], EDGE);
  // 玫瑰窗
  g.in({ at: [0, 28.4, 6.5], lean: 90 }, (d) => {
    d.cylinder(6, 6, 0.8, [0, 0, 0], EDGE, 24);
    d.cylinder(5.2, 5.2, 1, [0, 0, 0], { color: 0x5a6ab0, light: 0x90a0ff, power: 0.55, wash: 'even' }, 24);
    d.cylinder(1.2, 1.2, 1.4, [0, 0, 0], EDGE, 10);
    for (let i = 0; i < 12; i++) d.in({ turn: i * 30 }, (b) => b.box([0.35, 1.3, 4.4], [0, 0, 3]));
  });
  for (const x of [-15.8, -11.4, 11.4, 15.8]) g.extrude([[-1.7, 0], [1.7, 0], [1.7, 8], [0, 11], [-1.7, 8]], 0.4, [x, 22, 6.7], dark);
  g.box([42.6, 0.9, 4], [0, 35.4, 5.4], EDGE);
  g.arcade(41, 8, 1, 20, [0, 36.2, 6.6], EDGE, { pointed: true, open: 0.6, rise: 0.86 });
  g.box([43, 1.2, 15], [0, 44.2, 0], EDGE);
  for (const x of [-13.8, 13.8]) {
    g.box([9, 22, 9], [x, 45, 0], { color: 0x4a3c30, light: 0xffb868, power: 0.2 });
    for (const turn of [0, 90, 180, 270])
      g.in({ at: [x, 45, 0], turn }, (s) => {
        s.arcade(12.4, 21, 1.4, 2, [0, 0, 5.8], STONE, { pointed: true, open: 0.54, rise: 0.9 });
        s.box([2.2, 24, 2.2], [-6, 0, 6], EDGE);
        s.box([14, 1.4, 1], [0, 21.6, 6.6], EDGE);
      });
    g.box([13, 2, 13], [x, 66, 0], EDGE);
  }
  // 中殿、耳堂與尖塔
  g.box([15, 34, 98], [0, 0, -55], STONE);
  g.box([36, 18, 98], [0, 0, -55], STONE);
  g.in({ at: [0, 34, -55], turn: 90 }, (s) => s.gable(98, 11, 16, [0, 0, 0], ZINC));
  g.box([48, 32, 14], [0, 0, -62], STONE);
  g.gable(48, 11, 15, [0, 32, -62], ZINC);
  g.cylinder(2.6, 2.2, 8, [0, 43, -62], ZINC, 8);
  g.cylinder(2.3, 0.15, 41, [0, 51, -62], { ...ZINC, color: 0xa0a8b8, light: 0xf0e8d8, power: 0.5 }, 8);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const z = -16 - i * 10;
    g.box([2.4, 24, 1.6], [s * 20, 0, z], EDGE);
    g.bar([s * 20, 22, z], [s * 8, 31, z], 0.6, EDGE);
  }
}

/** 凱旋門：正面一座大拱，兩側也有貫通的小拱，柱墩上是浮雕群像 */
function arc(g: Pen) {
  const wall: Look = { ...STONE, color: 0xe6d6b4, power: 0.5 };
  g.box([48, 1.6, 26], [0, 0, 0], STONE);
  for (const z of [-7.6, 7.6]) g.arcade(45, 36, 7, 1, [0, 1, z], wall, { open: 0.326, rise: 0.81 });
  for (const s of [-1, 1]) g.in({ at: [s * 15, 1, 0], turn: 90 }, (e) => e.arcade(8.4, 36, 15, 1, [0, 0, 0], wall, { open: 0.98, rise: 0.52 }));
  for (const s of [-1, 1]) g.box([0.8, 26, 9], [s * 7.8, 1, 0], { color: 0xc89858, light: 0xffb050, power: 0.55 });
  g.box([15, 1, 21], [0, 30.4, 0], { color: 0xc89858, light: 0xffb050, power: 0.8, wash: 'even' });
  for (const s of [-1, 1]) {
    const x = s * 14.9;
    g.box([10, 5, 1.4], [x, 1.6, 11.4], EDGE);
    // 浮雕群像：前排人物高低交錯，上方是展翅的女神
    g.box([8, 13, 0.6], [x, 6.6, 11.2], { ...wall, color: 0xb8a684, power: 0.3 });
    for (const [a, h] of [[-2.7, 6.6], [-0.9, 8.6], [1, 7.6], [2.7, 6]] as const) {
      g.cylinder(1.6, 1.1, h - 1.6, [x + a, 6.6, 12], { ...wall, power: 0.6 }, 5);
      g.ball(0.75, [x + a, 6.6 + h - 1, 12.2], EDGE, 5);
    }
    g.extrude([[-1.2, 0], [1.2, 0], [3, 3], [3.4, 5.2], [1.2, 4], [0.7, 5.6], [-0.7, 5.6], [-1.2, 4], [-3.4, 5.2], [-3, 3]], 1, [x, 13.6, 12], { ...wall, power: 0.55 });
    g.box([10.6, 5.6, 0.7], [x, 23.6, 11.2], EDGE);
    g.box([9, 4.2, 0.5], [x, 24.3, 11.6], { ...wall, power: 0.3 });
    g.box([14, 0.8, 1], [x, 21, 11.3], EDGE);
  }
  g.box([46, 3.4, 23.4], [0, 32, 0], EDGE);
  g.box([48.6, 1.6, 26], [0, 36, 0], EDGE);
  g.box([44, 9, 21.4], [0, 37.6, 0], wall);
  for (let i = 0; i < 15; i++) g.in({ at: [-19.6 + i * 2.8, 42, 10.8], lean: 90 }, (d) => d.cylinder(1, 1, 0.6, [0, 0, 0], EDGE, 8));
  g.box([46, 1.4, 23.4], [0, 46.4, 0], EDGE);
  for (let i = 0; i < 21; i++) g.box([1.2, 1.4, 0.8], [-22 + i * 2.2, 47.8, 11], EDGE);
}

/** 聖心堂：白石、蛋形圓頂，中央一大、四角四小，後方有鐘樓 */
function sacreCoeur(g: Pen) {
  const white: Look = { color: 0xf0ece4, light: 0xfff0dc, power: 0.46 };
  const bright: Look = { ...white, power: 0.7 };
  const dome = (s: Pen, r: number, k: number) => {
    s.cylinder(r, r, r * 1.5, [0, 0, 0], white, 16);
    for (let i = 0; i < 12; i++) s.box([r * 0.16, r * 1.3, r * 0.16], [Math.cos((i * Math.PI) / 6) * r * 1.02, 0, Math.sin((i * Math.PI) / 6) * r * 1.02], bright);
    s.cylinder(r * 1.12, r * 1.12, r * 0.14, [0, r * 1.5, 0], bright, 16);
    s.lathe(([[1.02, 0], [1.04, 0.3], [0.94, 0.9], [0.74, 1.4], [0.46, 1.8], [0.2, 2]] as const).map(([a, b]): Point => [a * r, b * r * k]), [0, r * 1.62, 0], white, 20);
    s.lathe(([[0.24, 0], [0.24, 0.6], [0.3, 0.64], [0.2, 0.9], [0.03, 1.3]] as const).map(([a, b]): Point => [a * r, b * r]), [0, r * (1.6 + 2 * k), 0], bright, 8);
  };
  g.box([84, 14, 6], [0, -14, 34], { ...white, power: 0.2 });
  g.arcade(84, 13, 1.4, 9, [0, -14, 37.4], { ...white, power: 0.34 }, { open: 0.62 });
  for (let i = 0; i < 9; i++) g.box([30 + i * 2, 1.6, 4], [0, -1.6 * i - 1.6, 38 + i * 3], { ...white, power: 0.4 });
  g.box([34, 26, 54], [0, 0, -4], white);
  g.box([50, 20, 38], [0, 0, -6], white);
  g.arcade(24, 13, 5, 3, [0, 0, 25], bright, { open: 0.66 });
  g.box([20, 10, 0.5], [0, 0.4, 22.8], { color: 0x9a6a38, light: 0xffb050, power: 0.7, wash: 'even' });
  for (const x of [-9, 9]) g.box([2, 5, 4], [x, 13, 25], { color: 0x6f9a86, light: 0x90d0b0, power: 0.4 });
  g.gable(20, 0.1, 1, [0, 26, 23], white);
  g.extrude([[-14, 0], [14, 0], [0, 13]], 4, [0, 25, 21], bright);
  g.arcade(15, 11, 1, 3, [0, 15, 23.6], bright, { open: 0.6 });
  g.in({ at: [0, 26, -6] }, (s) => dome(s, 11.5, 1.12));
  for (const [x, z] of [[-18, 12], [18, 12], [-18, -24], [18, -24]] as const) g.in({ at: [x, 20, z] }, (s) => dome(s, 5.8, 1.05));
  g.in({ at: [0, 0, -46] }, (s) => {
    s.box([11, 66, 11], [0, 0, 0], white);
    s.arcade(11, 12, 11, 2, [0, 60, 0], bright, { open: 0.6 });
    s.lathe([[6, 0], [5.6, 3], [3.6, 7], [1, 10], [0.1, 14]], [0, 72, 0], white, 12);
  });
}

/** 塞納河上的石橋：連續低矮的弧拱，橋頭立著鍍金雕像的高柱 */
function bridge(g: Pen, w: number) {
  const n = 5;
  const span = w / n;
  const holes = Array.from({ length: n }, (_, i): Point[] => {
    const c = -w / 2 + span * (i + 0.5);
    return Array.from({ length: 11 }, (_, k): Point => [c + Math.cos((k / 10) * Math.PI) * span * 0.43, 0.5 + Math.sin((k / 10) * Math.PI) * 12]);
  });
  g.extrude([[-w / 2, -3], [w / 2, -3], [w / 2, 16], [-w / 2, 16]], 22, [0, 0, 0], { ...STONE, power: 0.5 }, holes);
  for (let i = 1; i < n; i++) g.cylinder(4, 3.4, 13, [-w / 2 + span * i, -2, 11], EDGE, 8);
  g.box([w + 6, 1.6, 25], [0, 16, 0], EDGE);
  for (let i = 0; i <= 22; i++) g.lamps([[-w / 2 + (i * w) / 22, 22, 11]], 0xffdc9c, 3.4);
  for (const x of [-w / 2 - 6, w / 2 + 6]) {
    g.box([9, 34, 9], [x, 0, 6], STONE);
    g.box([11, 2, 11], [x, 34, 6], EDGE);
    g.extrude([[-4, 0], [4, 0], [3.4, 4], [6, 8], [2, 7], [0, 10], [-2, 7], [-5, 9], [-3, 4]], 3, [x, 36, 6], { color: 0xffc850, light: 0xffc040, power: 1.1, wash: 'even' });
  }
}

/** 奧斯曼街屋：等高的米色石牆、連續陽台線、灰藍斜屋頂、老虎窗與成排煙囪 */
function haussmann(k: Kit, bearing: number, r: number, w: number, detail: boolean) {
  const rand = k.random;
  const tint = [0xc8b898, 0xd4c4a4, 0xbcae94][Math.floor(rand() * 3)];
  k.at({ bearing, r, y: 4 }, (g) => {
    const h = 34;
    g.box([w, h, 24], [0, 0, 0], { color: tint, light: 0xffb878, power: 0.13 + rand() * 0.08, windows: { color: 0xffcf88, on: 0.3 + rand() * 0.18, size: [4.6, 5.7], power: 0.7 } });
    if (detail) for (const y of [6, 17, 28.4]) g.box([w + 0.6, 0.8, 25.4], [0, y, 0], { ...EDGE, power: 0.34 });
    g.box([w + 1, 1, 26], [0, h, 0], { ...EDGE, power: 0.3 });
    // 下段陡、上段緩的雙折屋頂
    for (const [a, b, y, d] of [[1, 0.86, h + 1, 9], [0.86, 0.6, h + 10, 3]] as const) g.in({ at: [0, y, 0], scale: [w / 24, 1, 1] }, (s) => s.cylinder(17 * a, 17 * b, d, [0, 0, 0], ZINC, 4));
    if (detail) {
      const n = Math.floor(w / 9);
      for (let i = 0; i < n; i++) g.box([3, 5, 2.4], [-w / 2 + ((i + 0.5) * w) / n, h + 2, 11], rand() < 0.5 ? { color: 0xffd090, light: 0xffc070, power: 0.75, wash: 'even' } : { color: 0x5a6478 });
    }
    if (Math.abs(bearing) < 100) for (const x of [-0.42, 0.38]) g.box([2.4, 7, 9], [w * x, h + 9, -2], { color: 0xa87858, light: 0xffa870, power: 0.1 });
  });
}

export default city({
  sky: { horizon: 0x2c3866 },
  echo: 'skyline',
  build(k) {
    const ground = { color: 0x2e3238, height: 5 };
    k.land({ from: -15.5, to: 335.5, ...ground });
    k.land({ from: -26, to: -14, r: 1500, ...ground });
    k.at({ bearing: 0, r: 1015, y: 5, scale: 1.26 }, eiffel);
    k.at({ bearing: -20, r: 895, turn: 2 }, (g) => bridge(g, 150));
    k.at({ bearing: 23, r: 960, y: 5, turn: 4, scale: 2 }, notreDame);
    k.at({ bearing: -37, r: 955, y: 5, turn: 14, scale: 2.5 }, arc);
    // 蒙馬特山丘
    k.hills({ r: 1090, depth: 190, ridge: [[33, 18], [38, 62], [42, 98], [46, 104], [50, 92], [55, 54], [61, 20]], rough: 0.01, color: 0x4e5f45, lights: 60 });
    k.at({ bearing: 45, r: 1262, y: 100, turn: -24, scale: 1.9 }, sacreCoeur);

    // clear 之間的每一段都剛好排滿，街屋才會連成一整排
    const row = (from: number, to: number, r: (b: number) => number, detail: boolean, clear: Point[] = []) => {
      const stops = [from, ...clear.flat(), to];
      for (let i = 0; i < stops.length; i += 2) {
        const [a, b] = [stops[i]!, stops[i + 1]!];
        const n = Math.max(1, Math.round((b - a) / 2.9));
        const step = (b - a) / n;
        for (let j = 0; j < n; j++) {
          const m = a + (j + 0.5) * step;
          haussmann(k, m, r(m), (step * Math.PI * r(m)) / 180 - 0.4, detail);
        }
      }
    };
    row(-100, 100, (b) => shoreline(b) + 30, true, [[-42, -32], [-26.4, -13.6], [-7, 7], [17.5, 30]]);
    row(-45, 45, () => 985, false, [[-26.4, -13.6], [-7, 7]]);
    row(100, 260, (b) => shoreline(b) + 26, false);
    row(-27, -13, () => 1530, false);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.at({ bearing: -20 + s * (6 - i * 0.35), r: 985 + i * 70, y: 4, turn: s * -76 }, (g) => {
      g.box([60, 34, 22], [0, 0, 0], { color: 0xc8b898, light: 0xffc88a, power: 0.24, windows: { color: 0xffd596, on: 0.5, size: [4.6, 5.7] } });
      g.in({ at: [0, 34, 0], scale: [2.6, 1, 1] }, (t) => t.cylinder(16, 12, 10, [0, 0, 0], ZINC, 4));
    });
    k.trees({ from: 40.5, to: 50.5, count: 26, r: [1190, 1235], y: 70, size: [12, 20], color: 0x3a5a3c });
    // 蒙馬特山坡上的房子
    k.blocks({ from: 34, to: 60, count: 30, r: [1050, 1085], height: [28, 40], width: [22, 36], colors: [0xc8b898, 0xd8c8b0], light: 0xffc88a, power: 0.14, roof: 'hip', roofColor: 0x5a667c });
    // 西邊拉德芳斯的玻璃高樓，與南邊孤立的黑色高樓
    k.blocks({ from: -78, to: -58, count: 16, r: [1500, 1700], height: [90, 230], width: [34, 56], bias: 1.1, windows: { color: 0xdfeaff, on: 0.45, power: 0.6 }, beacon: true });
    k.at({ bearing: 68, r: 1220, y: 5 }, (g) => {
      g.box([42, 236, 26], [0, 0, 0], { color: 0x2c2c38, windows: { color: 0xffe2b0, on: 0.45, size: [4.4, 4.4], power: 0.6 } });
      g.lamps([[-18, 240, 0], [18, 240, 0]], 0xff3b2a, 6, true);
    });
    // 塔前的草地與行道樹
    k.trees({ from: -12.5, to: 12.5, count: 46, r: [878, 905], size: [14, 22], color: 0x2c4a34, light: 0xffc070, power: 0.1, clear: [[-2.4, 2.4]] });
    k.trees({ from: -90, to: 90, count: 34, r: [876, 882], size: [9, 14], clear: [[-27, -13]] });
    k.trees({ from: 95, to: 265, count: 22 });
    k.quay({ from: -13, to: 334, color: 0xffcf8c });
    // 河面上的遊船
    for (const [b, r, t] of [[8, 760, 12], [-26, 720, -30], [36, 780, 20]] as const)
      k.at({ bearing: b, r, turn: t }, (g) => {
        g.extrude([[-30, 3], [-26, 0], [27, 0], [32, 3.6]], 9, [0, 0, 0], { color: 0xdfe4ee, light: 0xffe0b0, power: 0.4 });
        g.box([44, 4, 7], [-1, 3.4, 0], { color: 0xffe0a8, light: 0xffd090, power: 0.8, wash: 'even' });
        g.box([46, 0.6, 8], [-1, 7.4, 0], { color: 0xe8ecf4, light: 0xffffff, power: 0.3 });
      });
  },
});
