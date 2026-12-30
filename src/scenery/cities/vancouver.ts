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

/** 加拿大廣場：像郵輪的長碼頭，上面是五座白色的帆形薄膜屋頂 */
function canadaPlace(g: Pen) {
  const white: Look = { color: 0xf0f0ee, light: 0xffecd0, power: 0.4, wash: 'even' };
  // 船身：右端是尖的船頭
  const hull: Point[] = [[-150, -27], [128, -27], [152, -12], [160, 0], [152, 12], [128, 27], [-150, 27]];
  const deck = (y: number, h: number, k: number, look: Look) => g.in({ at: [0, y, 0], lean: -90 }, (s) => s.extrude(hull.map(([x, z]): Point => [x * k, z * (k * 1.6 - 0.6)]), h, [0, 0, h / 2], look));
  deck(-4, 8, 1.02, { color: 0x6a6460, light: 0xffc88a, power: 0.22, wash: 'even' });
  deck(4, 7, 1, white);
  deck(12.4, 6, 0.98, white);
  for (const [y, k] of [[5.4, 1.003], [13.6, 0.983]] as const) deck(y, 3.6, k, { color: 0x6a4a28, light: 0xffc878, power: 0.75, wash: 'even' });
  for (const y of [11, 18.4]) deck(y, 1.4, 1.02, white);
  g.string([-148, 13, 28], [128, 13, 28], 30, 0xffe2b0, 2.4);
  // 帆：每座沿著碼頭方向是尖脊，前後兩端各有一支桅杆撐起尖角，中間往下凹
  const [bay, wide] = [44, 29];
  const nx = 16;
  const nz = 18;
  const height = (u: number, v: number) => {
    // 尖峰偏向船頭：船頭側陡，另一側拉出長長的凹弧。相鄰兩座帆的布面連在一起
    const d = u > 0.3 ? (u - 0.3) / 0.7 : (0.3 - u) / 1.3;
    const across = (1 - Math.min(1, d)) ** 2.5;
    const mast = Math.max(Math.exp(-(((v - 0.5) / 0.34) ** 2)), 0.8 * Math.exp(-(((v + 0.5) / 0.34) ** 2)), 0.62 * (1 - v * v));
    const eave = 1 - Math.abs(v) ** 5;
    return 5 + (13 * (1 - Math.min(1, d)) + 9 + 46 * across * mast) * eave;
  };
  for (let i = 0; i < 5; i++) {
    const pos: number[] = [];
    const at = (a: number, b: number): Vec3 => {
      const [u, v] = [(a / nx) * 2 - 1, (b / nz) * 2 - 1];
      return [(u * bay) / 2, height(u, v), v * wide * (1 + 0.1 * (1 - Math.abs(u)))];
    };
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const [p, q, r, s] = [at(a, b), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)];
      pos.push(...p, ...r, ...q, ...q, ...r, ...s);
    }
    const x = -88 + i * bay;
    g.mesh(mesh(pos), { color: 0xffffff, light: [0xd8e4ff, 0xe8ecff, 0xf4f0ff, 0xe8ecff, 0xd8e4ff][i]!, power: 0.58, wash: 'down' }, [x, 19, 0]);
    for (const z of [-0.5, 0.5]) {
      const top = 19 + height(0.3, z);
      const px = x + 0.15 * bay;
      g.cylinder(0.9, 0.5, top - 13, [px, 19, z * wide], { color: 0xffffff, light: 0xffffff, power: 0.8, wash: 'even' }, 6);
      g.lamps([[px, top + 7, z * wide]], 0xffffff, 2.6);
    }
  }
  // 船頭端的白色圓形劇場
  g.cylinder(18, 18, 13, [127, 19, 0], { ...white, power: 0.34 }, 28);
  g.lathe([[18, 0], [16, 4], [9, 8], [0, 9.5]], [127, 32, 0], { ...white, power: 0.3 }, 28);
  // 岸邊那一端的旅館高樓
  const hotel: Look = { color: 0xd8d4cc, light: 0xffe0b8, power: 0.2, windows: { color: 0xffe0a8, on: 0.55, size: [4.4, 4.6], power: 0.75 } };
  g.box([44, 30, 46], [-132, 18, -8], hotel);
  g.cylinder(24, 24, 100, [-136, 18, -14], hotel, 8);
  g.cylinder(24.6, 24.6, 2, [-136, 118, -14], white, 8);
  g.cylinder(17, 17, 12, [-136, 120, -14], hotel, 8);
  g.cylinder(17.6, 17.6, 1.6, [-136, 132, -14], white, 8);
  g.cylinder(1.4, 0.4, 20, [-136, 133, -14], white, 6);
}

/** 獅門大橋：綠色的細長懸索橋，主纜上掛滿珍珠般的燈 */
function lionsGate(g: Pen) {
  const green: Look = { color: 0x5a9a78, light: 0x8affc0, power: 0.4, wash: 'even' };
  const [half, end, deck, top] = [150, 262, 44, 116];
  for (const x of [-half, half]) {
    g.box([18, 9, 34], [x, -4, 0], { color: 0x9a948a, light: 0xffd8a8, power: 0.3 });
    for (const z of [-1, 1]) g.bar([x, 4, z * 12], [x, top, z * 8.4], 2.6, green, 4);
    for (const [a, b] of [[48, 64], [64, 80], [80, 96], [8, 26], [26, 44]] as const) {
      const w = (y: number) => 12 - (3.6 * y) / top;
      for (const s of [-1, 1]) g.bar([x, a, s * w(a)], [x, b, -s * w(b)], 0.9, green, 4);
      g.bar([x, b, -w(b)], [x, b, w(b)], 1.2, green, 4);
    }
    g.box([5, 7, 20], [x, top - 8, 0], green);
    g.lamps([[x, top + 5, 9], [x, top + 5, -9]], 0xff3b2a, 6, true);
  }
  const cable = (x: number) => {
    const a = Math.abs(x);
    return a <= half ? 50 + (top - 50) * (a / half) ** 2 : top - (top - 42) * ((a - half) / (end - half)) ** 0.92;
  };
  g.box([end * 2, 3, 20], [0, deck - 3, 0], { ...green, power: 0.3 });
  for (const z of [-10, 10]) {
    g.box([end * 2, 1.2, 1], [0, deck + 1, z], { ...green, power: 0.6 });
    const line = Array.from({ length: 53 }, (_, i): Vec3 => [-end + (i * end) / 26, cable(-end + (i * end) / 26), z]);
    g.tube(line, 0.9, green);
    g.lamps(line, 0xfff4dc, 4);
    for (let x = -end + 14; x < end; x += 14) if (Math.abs(Math.abs(x) - half) > 8) g.bar([x, deck, z], [x, cable(x), z], 0.4, { ...green, power: 0.26 }, 3);
    g.string([-end, deck + 6, z], [end, deck + 6, z], 32, 0xffc27a, 2.8);
  }
  for (const s of [-1, 1]) for (const x of [half + 40, half + 76]) g.box([6, deck, 14], [s * x, 0, 0], { color: 0x9a948a, light: 0xffd8a8, power: 0.3 });
}

/** 科學世界：三角形鋼架拼成的銀色圓球，每個接點都有一盞燈 */
function scienceWorld(g: Pen) {
  const r = 27;
  const ball = new THREE.IcosahedronGeometry(r, 4).toNonIndexed();
  ball.computeVertexNormals();
  g.mesh(ball, { color: 0xb8c4d8, light: 0x7a9cff, power: 0.34, wash: 'even' }, [0, 34, 0]);
  const seen = new Set<string>();
  const p = new THREE.IcosahedronGeometry(r + 0.6, 4).getAttribute('position');
  const points: Vec3[] = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(1)).join();
    if (seen.has(key) || p.getZ(i) < -4) continue;
    seen.add(key);
    points.push([p.getX(i), p.getY(i) + 34, p.getZ(i)]);
  }
  g.lamps(points.filter((_, i) => i % 3), 0xf0f4ff, 2.2);
  g.lamps(points.filter((_, i) => i % 3 === 0), 0x70a0ff, 2.6);
  const base: Look = { color: 0xe0e0e4, light: 0xffe8c8, power: 0.2, windows: { color: 0xffe0a8, on: 0.8, size: [6, 7], power: 0.6 } };
  g.cylinder(38, 38, 11, [0, 0, 0], base, 8);
  g.box([92, 9, 30], [0, 0, -4], base);
  g.cylinder(40, 40, 1.8, [0, 11, 0], { color: 0xffffff, light: 0xffffff, power: 0.36, wash: 'even' }, 8);
}

/** 海港中心：方樓頂上架著飛碟形的旋轉瞭望臺 */
function harbourCentre(g: Pen) {
  g.box([44, 96, 34], [0, 0, 0], { color: 0x8a8478, windows: { color: 0xffe0b0, on: 0.5, size: [4.4, 4.4], power: 0.7 } });
  const lift: Look = { color: 0xc8c0b4, light: 0xffe0b8, power: 0.5 };
  g.box([13, 44, 13], [0, 96, 0], lift);
  g.lathe([[8, 0], [22, 7], [23, 9]], [0, 128, 0], lift, 28);
  g.cylinder(22.4, 22.4, 5, [0, 137, 0], { color: 0x6a4a28, light: 0xffc470, power: 1, wash: 'even' }, 28);
  g.lathe([[23.4, 0], [23.4, 1.6], [12, 5], [0, 6]], [0, 142, 0], { color: 0xe8e4dc, light: 0xfff0d8, power: 0.6, wash: 'even' }, 28);
  g.cylinder(1.6, 0.4, 36, [0, 148, 0], { color: 0xffffff, light: 0xffc0b0, power: 0.8, wash: 'even' }, 6);
  g.lamps([[0, 186, 0]], 0xff3b2a, 7, true);
}

/** 卑詩體育館：白色充氣薄膜屋頂，外圍一圈往外斜的桅杆與彩色燈環 */
function bcPlace(g: Pen) {
  g.in({ scale: [1.2, 1, 0.9] }, (s) => {
    s.cylinder(84, 88, 32, [0, 0, 0], { color: 0xffffff, light: 0x4a9cff, power: 0.7 }, 40);
    s.lathe([[88, 0], [60, 9], [26, 13], [0, 11]], [0, 32, 0], { color: 0xf4f6fa, light: 0xc8dcff, power: 0.45, wash: 'even' }, 40);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const [c, z] = [Math.cos(a), Math.sin(a)];
      s.bar([c * 87, 30, z * 87], [c * 97, 66, z * 97], 1.3, { color: 0xffffff, light: 0xe8f0ff, power: 0.42, wash: 'even' }, 3);
      s.bar([c * 97, 66, z * 97], [c * 30, 46, z * 30], 0.5, { color: 0xffffff, light: 0xa8c8ff, power: 0.4, wash: 'even' }, 3);
      s.lamps([[c * 97, 67, z * 97]], 0xd0e0ff, 4);
    }
  });
}

/** 雪山：山脊一道道往下分岔，雪線順著地勢起伏，溝裡的雪積得比較低 */
function snowRange(k: Kit, r: number, depth: number, ridge: Point[]) {
  const from = ridge[0]![0];
  const to = ridge.at(-1)![0];
  const [low, high] = [4, 11];
  const rows = low + high;
  const top = (bearing: number) => {
    const b = Math.min(bearing, to);
    const i = Math.max(1, ridge.findIndex((p) => p[0] >= b));
    const [p, q] = [ridge[i - 1]!, ridge[i] ?? ridge.at(-1)!];
    const t = Math.min(1, Math.max(0, (b - p[0]) / (q[0] - p[0])));
    return p[1] + (q[1] - p[1]) * t;
  };
  const spur = (b: number, t: number) => 1 - Math.abs(rough(b * 0.17 + t * 1.5, t * 1.3 + 2) * 2 - 1);
  /** b 是方位，t 從山腳 0 到稜線 1 */
  const point = (b: number, t: number): Vec3 => {
    const h = top(b);
    const y = h * t ** 0.9 * (0.66 + 0.4 * spur(b, t) * (1.15 - 0.35 * t)) + (rough(b * 0.9, t * 6) - 0.4) * 64 * t * Math.min(1, h / 300);
    const far = r + depth * t - (spur(b, t) - 0.5) * 260 * (1 - t) * Math.min(1, t * 3);
    const a = (b * Math.PI) / 180;
    return [Math.sin(a) * far, Math.max(0, y), -Math.cos(a) * far];
  };
  const count = Math.round((to - from) / 0.82);
  const spot = (i: number, j: number) => {
    const b = from + ((to - from) * i) / count + (j && i && i < count ? (noise(i * 3.3, j * 4.1) - 0.5) * 0.6 : 0);
    const line = Math.min(0.96, (172 + (0.62 - spur(b, 0.5)) * -170 + (noise(b * 1.4, 3) - 0.5) * 70) / Math.max(230, top(b)));
    return point(b, j <= low ? (line * j) / low : line + ((1 - line) * (j - low)) / high);
  };
  const parts: number[][] = [[], [], [], [], []];
  for (let i = 0; i < count; i++)
    for (let j = 0; j < rows; j++) {
      const [p, q, s, u] = [spot(i, j), spot(i + 1, j), spot(i, j + 1), spot(i + 1, j + 1)];
      for (const tri of [[p, q, s], [s, q, u]] as const) {
        const y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const v = (y - 200) / 300 + (noise(i * 0.5, j * 0.7) - 0.5) * 0.75;
        parts[j < low ? (j === low - 1 && noise(i * 1.7, 9) > 0.55 ? 3 : 4) : v > 0.42 ? 0 : v > 0.16 ? 1 : v > -0.06 ? 2 : 3]!.push(...tri[0], ...tri[1], ...tri[2]);
      }
    }
  const looks: Look[] = [
    { color: 0xffffff, light: 0xaec0f0, power: 0.36, wash: 'even' },
    { color: 0xd4dcf0, light: 0x9aaee6, power: 0.27, wash: 'even' },
    { color: 0x98a8cc, light: 0x7890cc, power: 0.19, wash: 'even' },
    { color: 0x5a6c90, light: 0x5878b0, power: 0.15, wash: 'even' },
    { color: 0x38506c, light: 0x456498, power: 0.13, wash: 'even' },
  ];
  parts.forEach((p, i) => p.length && k.mesh(mesh(p), looks[i]));
  // 夜間滑雪場：從山頂往下的幾條燈帶
  const run = (b0: number, b1: number, j0: number, j1: number, count: number) => k.lamps(Array.from({ length: count }, (_, i): Vec3 => {
    const t = i / (count - 1);
    const p = point(b0 + (b1 - b0) * t + Math.sin(t * 7) * 0.35, (j0 + (j1 - j0) * t) / 12);
    return [p[0] * 0.985, p[1] + 10, p[2] * 0.985];
  }), 0xb8a888, 7);
  run(-29, -31.5, 11.6, 4.5, 22);
  run(-29, -26.8, 11.6, 5.5, 18);
  run(-28.6, -29.4, 9, 4, 12);
  run(-62, -65, 11.4, 5, 20);
  run(-62, -60, 11.4, 6, 14);
}

/** 溫哥華的住宅高樓：細瘦的淺綠玻璃塔，一層層白色陽臺 */
function condos(k: Kit, from: number, to: number, count: number, r: Point, height: Point, clear: Point[] = []) {
  const rand = k.random;
  for (let i = 0; i < count; i++) {
    const b = from + ((to - from) * (i + 0.2 + rand() * 0.6)) / count;
    const d = r[0] + (r[1] - r[0]) * rand();
    if (clear.some(([p, q]) => b + 1.2 > p && b - 1.2 < q)) continue;
    const [w, h] = [20 + rand() * 12, height[0] + (height[1] - height[0]) * rand()];
    k.at({ bearing: b, r: d, y: 4, turn: (rand() - 0.5) * 50 }, (g) => {
      const glass: Look = { color: [0x5a8f8c, 0x6a9aa0, 0x4c7884][i % 3]!, light: 0x8ae0d0, power: 0.09, windows: { color: i % 3 ? 0xffe2b0 : 0xe4f4f0, on: 0.45, size: [3.6, 3.8], power: 0.75 } };
      if (i % 3 === 0) g.cylinder(w * 0.62, w * 0.62, h, [0, 0, 0], glass, 8);
      else g.box([w, h, w * 0.85], [0, 0, 0], glass);
      for (let y = 12; y < h; y += 12) g.box([w * 1.12, 0.9, w * 0.6], [0, y, 0], { color: 0xe8ecec, light: 0xffecd0, power: 0.16, wash: 'even' });
      g.box([w * 0.55, 6, w * 0.5], [0, h, 0], { color: 0xe8f0f0, light: i % 2 ? 0x9af0e0 : 0xffffff, power: 0.45, wash: 'even' });
    });
  }
}

export default city({
  sky: { horizon: 0x2a4468 },
  echo: 'mountains',
  build(k) {
    // 左邊的海峽由獅門大橋跨過：左岸是北岸，右岸是史丹利公園
    k.land({ from: -125, to: -58, color: 0x24332f });
    k.land({ from: -35, to: 240, color: 0x26343a });
    snowRange(k, 1900, 520, [[-128, 60], [-112, 300], [-100, 420], [-90, 360], [-80, 470], [-71, 410], [-62, 500], [-54, 400], [-48.5, 470], [-46.4, 590], [-44.6, 480], [-42.8, 575], [-40.5, 450], [-34, 420], [-29, 520], [-22, 430], [-12, 470], [-4, 380], [6, 430], [15, 330], [26, 250], [38, 120], [48, 0]]);
    k.hills({ from: 40, to: 240, r: 2000, height: 170, seed: 6, color: 0x24384e, lights: 160 });
    k.at({ bearing: -2, r: 935, y: 0, turn: -9, scale: 1.24 }, canadaPlace);
    k.at({ bearing: -46.5, r: 985, turn: 12, scale: 0.98 }, lionsGate);
    k.at({ bearing: 28, r: 930, y: 3, scale: 1.5 }, scienceWorld);
    k.at({ bearing: 13.5, r: 1040, y: 4, scale: 1.12 }, harbourCentre);
    k.at({ bearing: 42, r: 990, y: 4, scale: 0.95 }, bcPlace);
    condos(k, -20, 11, 22, [1090, 1240], [60, 118]);
    condos(k, 9, 36, 20, [1060, 1240], [80, 165], [[11, 16]]);
    condos(k, 15.5, 24, 6, [930, 1010], [60, 100]);
    condos(k, 34, 74, 26, [1120, 1280], [70, 150]);
    condos(k, 49, 88, 20, [930, 1060], [50, 110]);
    k.blocks({ from: 74, to: 125, count: 34, height: [14, 60], colors: [0x7a8a8c, 0x8a8a88] });
    k.blocks({ from: -124, to: -60, count: 44, r: [900, 1150], height: [12, 50], width: [16, 30], colors: [0x8a9090, 0x6a7a80] });
    k.blocks({ from: 125, to: 238, count: 50, height: [9, 20], width: [15, 26], roof: 'gable', colors: [0x9a948c, 0x7a8484] });
    // 史丹利公園：密密的針葉林，前緣是海堤步道的燈
    k.trees({ kind: 'pine', from: -34.5, to: -15, count: 160, size: [26, 46], r: [900, 1090], color: 0x24483c });
    k.trees({ kind: 'pine', from: -124, to: -60, count: 45, size: [18, 34], color: 0x1f3e36 });
    k.trees({ kind: 'pine', from: 60, to: 238, count: 65, size: [16, 30], color: 0x1f3e36 });
    k.quay({ from: -34, to: -11, step: 1.2 });
    k.quay({ from: 9, to: 238 });
    k.quay({ from: -124, to: -60 });
  },
});
