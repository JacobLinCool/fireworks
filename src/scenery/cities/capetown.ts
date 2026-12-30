import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

/**
 * 稜線：[方位, 高度, 上半部直立岩壁所佔的比例]。
 * 左邊是魔鬼峰，中間是一條水平線般的桌山，右邊鞍部之後是獅頭山，再往右降成信號山。
 */
const RIDGE: readonly Vec3[] = [
  [-50.4, 0, 0], [-44.1, 58, 0], [-38.7, 120, 0], [-34.2, 194, 0.05], [-31.1, 269, 0.25], [-29.2, 325, 0.4], [-28.1, 352, 0.45], [-27.4, 357, 0.45], [-26.3, 337, 0.42], [-25.4, 331, 0.4], [-23.4, 286, 0.3],
  [-21.2, 241, 0.2], [-19.6, 246, 0.28], [-18.4, 286, 0.42], [-17.3, 350, 0.56], [-16.6, 378, 0.6], [-15.7, 384, 0.6], [-3.1, 386, 0.58], [-2.2, 377, 0.6], [-1.3, 387, 0.58], [14, 391, 0.58], [15.1, 395, 0.6],
  [15.8, 384, 0.6], [16.6, 335, 0.52], [17.5, 310, 0.45], [18.5, 252, 0.3], [20.7, 184, 0.12], [22.9, 156, 0], [25.2, 175, 0], [27.2, 222, 0.1], [28.1, 237, 0.26], [28.8, 256, 0.36], [29.3, 282, 0.45], [29.9, 293, 0.48], [30.8, 297, 0.5],
  [31.5, 288, 0.47], [32.1, 259, 0.4], [32.9, 231, 0.25], [34.2, 199, 0.05], [36.5, 167, 0], [39.6, 150, 0], [43.2, 154, 0], [45.9, 141, 0], [49.5, 86, 0], [54, 28, 0], [56.7, 0, 0],
];

function tableMountain(k: Kit) {
  const R = 1720;
  const step = 0.5;
  const from = RIDGE[0]![0];
  const n = Math.round((RIDGE.at(-1)![0] - from) / step);
  const TIERS: readonly Point[] = [[0.2, 4], [0.26, 16], [0.46, 22], [0.52, 34], [0.74, 40], [0.79, 52], [1, 58]];
  const at = (b: number) => {
    const i = Math.max(1, RIDGE.findIndex((p) => p[0] >= b));
    const [p, q] = [RIDGE[i - 1]!, RIDGE[i]!];
    const t = (b - p[0]) / (q[0] - p[0]);
    return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t] as const;
  };
  // 岩壁的凸柱與沖溝：正值往觀眾凸出
  const wave = (b: number) => Math.sin(b * 1.9 + 0.7) * 0.5 + Math.sin(b * 3.7 + 2.1) * 0.32 + Math.sin(b * 6.3) * 0.18;
  const spot = (b: number, r: number, y: number): Vec3 => [Math.sin((b * Math.PI) / 180) * r, y, -Math.cos((b * Math.PI) / 180) * r];
  const column = (i: number) => {
    const b = from + i * step;
    const [h, c] = at(b);
    // 崖腳忽高忽低：碎石坡一股一股往上堆，不是一條直線
    const fan = (Math.sin(b * 0.62 + 0.4) * 0.5 + Math.sin(b * 1.5 + 1.1) * 0.35 + Math.sin(b * 3.3) * 0.15) * 30 * Math.min(1, c * 2);
    const foot = h * (1 - c * 0.88) + fan;
    const w = wave(b);
    // 平臺的正中央偏左有一道深谷（普拉特克利普峽谷）
    const gorge = Math.exp(-(((b + 2.4) / 0.9) ** 2)) * 70;
    const slope = foot * 1.25;
    const rough = Math.sin(b * 12.9) * 4;
    const talus: Vec3[] = [spot(b, R - slope - 60, 0), spot(b, R - slope * 0.55 - w * 26, foot * 0.4 + rough), spot(b, R - slope * 0.2 - w * 34, foot * 0.76 + rough), spot(b, R - w * 34 + gorge, foot)];
    // 岩壁一層層往上，層與層之間往後退一小段長草的平臺；每個點都隨機錯開，才像風化的砂岩
    const cliff: Vec3[] = [talus[3]!];
    const wall = h - foot;
    // 岩層大致水平，碎石坡堆得高的地方只是蓋住下面幾層
    const base = h * (1 - c * 0.88);
    TIERS.forEach(([level, back], j) => {
      const last = j === TIERS.length - 1;
      const t = last ? 1 : level + 0.05 * Math.sin(b * 0.42 + Math.floor(j / 2) * 2.3) + (j % 2 ? 0.025 * Math.sin(b * 1.7 + j) : 0);
      const crack = Math.sin(b * 9.1 + j * 0.5) * 5 + (k.random() - 0.5) * 15;
      const shift = last ? 0 : (k.random() - 0.5) * 0.24;
      cliff.push(spot(b + shift, R - w * 34 * (1 - t * 0.25) + gorge * (1 - t * 0.2) + back * Math.min(1, wall / 160) + crack, last ? h : Math.max(foot + j * 0.5, base + (h - base) * t + (k.random() - 0.5) * wall * 0.035)));
    });
    const top = [cliff.at(-1)!, spot(b, R + 420, h * 0.98)];
    return { talus, cliff, top };
  };
  const columns = Array.from({ length: n + 1 }, (_, i) => column(i));
  const skin = (part: 'talus' | 'cliff' | 'top', look: Look, a = 0, b = n, low = 1, high = columns[0]![part].length - 1) => {
    const pos: number[] = [];
    for (let i = a; i < b; i++) {
      const [p, q] = [columns[i]![part], columns[i + 1]![part]];
      for (let j = low; j <= high; j++) for (const v of [p[j - 1]!, q[j - 1]!, p[j]!, p[j]!, q[j - 1]!, q[j]!]) pos.push(...v);
    }
    k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  };
  // 山坡用平滑的明暗，免得一格格直條
  const slopes = columns[0]!.talus.length;
  const hill = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(columns.flatMap((c) => c.talus.flat()), 3));
  const faces: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 1; j < slopes; j++) {
    const [p, q] = [i * slopes + j, (i + 1) * slopes + j];
    faces.push(p - 1, q - 1, p, p, q - 1, q);
  }
  hill.setIndex(faces);
  hill.computeVertexNormals();
  k.mesh(hill, { color: 0x56624a, light: 0xa8a078, power: 0.06, wash: 'even' });
  skin('top', { color: 0x3c4a48 });
  // 投射燈打在桌山正面，越往上越暗；兩側的山峰只有一點餘光
  const index = (b: number) => Math.round((b - from) / step);
  const width = 2;
  for (let i = 0; i < n; i += width) {
    const b = from + (i + width / 2) * step;
    const table = THREE.MathUtils.smoothstep(b, -20.7, -16.2) * (1 - THREE.MathUtils.smoothstep(b, 16.2, 19.8));
    const lion = THREE.MathUtils.smoothstep(b, 25.2, 28);
    // 凸出來的岩柱接到光，溝裡就暗
    const pool = 0.78 + 0.2 * Math.sin(b * 0.6 + 1) + 0.42 * wave(b);
    const base = (0.08 + 0.25 * table + 0.1 * lion) * pool;
    TIERS.forEach((_, j) => {
      const ledge = j % 2 === 1;
      const look: Look = ledge ? { color: 0x8c8264, light: 0xe0c090, power: base * 0.74, wash: 'even' } : { color: [0xb8a48c, 0, 0xa8968a, 0, 0xbca890, 0, 0xa49488][j]!, light: 0xffd4a0, power: base * (1.3 - j * 0.12), wash: 'even' };
      skin('cliff', look, i, Math.min(n, i + width), j + 1, j + 1);
    });
  }
  // 上層纜車站與往下的纜繩
  k.lamps([spot(13.1, R + 20, 396), spot(13.5, R + 20, 397)], 0xffffff, 6);
  const [a, b] = [spot(13.3, R - 10, 393), spot(16, 1420, 112)];
  k.string(a, b, 13, 0xffe8c0, 2.4, 22);
  // 山腳往上蔓延的住宅燈火
  k.lamps(
    Array.from({ length: 330 }, () => {
      const at0 = -46 + k.random() * 99;
      const t = k.random() ** 1.7;
      const c = columns[Math.min(n, Math.max(0, index(at0)))]!.talus;
      const [p, q] = [c[0]!, c[1]!];
      return [(p[0] + (q[0] - p[0]) * t) * 0.985, Math.max(7, p[1] + (q[1] - p[1]) * t + 5), (p[2] + (q[2] - p[2]) * t) * 0.985] as const;
    }),
    0xffc27a,
    3,
  );
}

/** 維多利亞港的紅色鐘樓：寬矮的八角樓、白色牆基與線腳、鐵欄杆環廊，灰色斜頂上有一座小鐘亭 */
function clockTower(g: Pen) {
  const red: Look = { color: 0xc83422, light: 0xff4a2c, power: 0.5 };
  const white: Look = { color: 0xf0e8dc, light: 0xffdcb4, power: 0.34, wash: 'even' };
  const glass: Look = { color: 0x4a3828, light: 0xffd890, power: 0.8, wash: 'even' };
  const roof: Look = { color: 0x8a9098, light: 0xc8d4e8, power: 0.3, wash: 'even' };
  const iron: Look = { color: 0x6a2c24, light: 0xff9a70, power: 0.4, wash: 'even' };
  const wood: Look = { color: 0x7a4a34, light: 0xffa070, power: 0.4 };
  const side = Math.cos(Math.PI / 8); // 八角柱中心到牆面的比例
  const oct = (a: number, b: number, h: number, y: number, look: Look) => g.in({ at: [0, y, 0], turn: 22.5 }, (s) => s.cylinder(a, b, h, [0, 0, 0], look, 8));
  const around = (draw: (s: Pen, i: number) => void) => {
    for (let i = 0; i < 8; i++) g.in({ turn: i * 45 }, (s) => draw(s, i));
  };
  const pointed = (w: number, h: number): Point[] => [[-w, 0], [w, 0], [w, h * 0.68], [w * 0.55, h * 0.88], [0, h], [-w * 0.55, h * 0.88], [-w, h * 0.68]];
  const window = (s: Pen, x: number, y: number, w: number, h: number, z: number) => {
    s.extrude(pointed(w + 0.9, h + 1.6), 0.8, [x, y - 0.6, z], white);
    s.extrude(pointed(w, h), 0.8, [x, y, z + 0.5], glass);
  };
  const wall = 24.6 * side;
  oct(26, 25.6, 8, 0, white);
  oct(24.6, 24.6, 58, 8, red);
  around((s, i) => {
    // 白色牆基往上咬進紅牆，中間是尖頂小門
    for (const x of [-7.4, 7.4]) {
      s.box([4.6, 5, 0.8], [x, 8, wall], white);
      s.box([2.6, 4, 0.8], [x * 1.12, 13, wall], white);
    }
    s.extrude([[-5, 0], [5, 0], [5, 11], [0, 17], [-5, 11]], 1.6, [0, 0, wall + 1], white);
    s.extrude(pointed(2.9, 11.5), 0.8, [0, 0, wall + 2], i ? glass : { ...glass, light: 0xffb060 });
    s.box([19, 1.6, 1], [0, 19.4, wall], white);
    for (const x of [-4.6, 4.6]) window(s, x, 23, 2.1, 13, wall);
    s.box([19, 1.4, 1], [0, 39, wall], white);
    for (const x of [-9.4, 9.4]) s.box([1.5, 58, 1.1], [x, 8, wall - 0.2], white);
    window(s, 0, 48, 2.6, 11.5, wall);
    s.box([19, 1.3, 1], [0, 60.6, wall], white);
    // 環廊的托架與鐵欄杆
    for (const x of [-7, 0, 7]) s.bar([x, 37, wall], [x, 42, wall + 6], 0.6, iron, 3);
    for (const y of [43.6, 45.6, 48.2]) s.bar([-12.4, y, wall + 6.6], [12.4, y, wall + 6.6], 0.45, iron, 3);
    for (let k = 0; k < 9; k++) s.bar([-12 + k * 3, 43, wall + 6.6], [-12 + k * 3, 48.2, wall + 6.6], 0.35, iron, 3);
  });
  oct(32, 32, 1.4, 41.8, { ...white, power: 0.4 });
  oct(26.6, 26.6, 2.6, 65, white);
  g.lathe([[27.6, 0], [19, 4.4], [12, 9], [9, 13.4]], [0, 67.6, 0], roof, 8);
  // 鐘亭：四面都有鐘，頂上是方錐木屋頂，每面再伸出一個小山牆
  g.box([13.4, 15, 13.4], [0, 79, 0], white);
  for (const x of [-6.7, 6.7]) for (const z of [-6.7, 6.7]) g.box([1.6, 15, 1.6], [x, 79, z], wood);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      s.in({ at: [0, 86.6, 6.8], lean: 90 }, (q) => {
        q.cylinder(5.4, 5.4, 0.7, [0, 0, 0], { color: 0x302420 }, 20);
        q.cylinder(4.8, 4.8, 0.7, [0, 0.5, 0], { color: 0xffffff, light: 0xfff4dc, power: 1.1, wash: 'even' }, 20);
      });
      s.bar([0, 86.6, 8.4], [0, 90, 8.4], 0.4, { color: 0x181818 });
      s.bar([0, 86.6, 8.4], [2.6, 85.4, 8.4], 0.45, { color: 0x181818 });
      s.extrude([[-8.2, 92.6], [0, 102], [8.2, 92.6], [5.8, 92.6], [0, 99.2], [-5.8, 92.6]], 1.2, [0, 0, 10.6], wood);
      s.extrude([[-5.8, 92.6], [5.8, 92.6], [0, 99.2]], 1, [0, 0, 10], { ...wood, color: 0x4a2c20 });
    });
  g.cylinder(12.4, 1.4, 13, [0, 93.2, 0], { ...wood, power: 0.22 }, 4);
  for (const turn of [0, 90]) g.in({ turn }, (s) => s.gable(20, 7, 11, [0, 93.2, 0], { ...wood, power: 0.3 }));
  g.cylinder(1.6, 0.4, 7, [0, 101, 0], wood, 6);
  g.cylinder(0.5, 0.25, 9, [0, 108, 0], white, 4);
  // 旁邊的信號旗桿
  g.cylinder(0.9, 0.5, 118, [-42, 0, 6], white, 6);
  g.bar([-55, 92, 6], [-29, 92, 6], 0.5, white, 3);
}

/** 綠點球場：橢圓的碗，外牆是發光的半透明薄膜，上緣高低起伏 */
function stadium(g: Pen) {
  const n = 56;
  const ring = (i: number, r: number, y: number): Vec3 => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * r * 1.16, y, Math.sin(a) * r * 0.86];
  };
  const edge = (i: number) => 60 + Math.cos((i / n) * Math.PI * 4) * 7;
  const rows: { r: number; y: (i: number) => number }[] = [{ r: 107, y: () => 8 }, { r: 114, y: () => 20 }, { r: 119, y: (i) => 20 + (edge(i) - 20) * 0.45 }, { r: 121, y: (i) => 20 + (edge(i) - 20) * 0.8 }, { r: 119, y: edge }, { r: 108, y: (i) => edge(i) + 5 }, { r: 74, y: (i) => edge(i) - 3 }];
  const band = (a: number, b: number, look: Look, every?: (i: number) => boolean) => {
    const pos: number[] = [];
    for (let i = 0; i < n; i++) {
      if (every && !every(i)) continue;
      const [p, q] = [rows[a]!, rows[b]!];
      const [c, d, e, f] = [ring(i, p.r, p.y(i)), ring(i + 1, p.r, p.y(i + 1)), ring(i, q.r, q.y(i)), ring(i + 1, q.r, q.y(i + 1))];
      for (const v of [c, d, e, e, d, f]) pos.push(...v);
    }
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  };
  const skin = (power: number): Look => ({ color: 0xe0e8f0, light: 0xd4e2ff, power, wash: 'even' });
  g.in({ scale: [1.16, 1, 0.86] }, (s) => {
    s.cylinder(130, 126, 8, [0, 0, 0], { color: 0x8a8478, light: 0xffd8a0, power: 0.35 }, 40);
    s.cylinder(92, 92, 14, [0, 7, 0], { color: 0xb0a080, light: 0xffe0a0, power: 0.85, wash: 'even' }, 40);
  });
  band(0, 1, skin(0.3));
  // 薄膜一格格明暗相間，看得出接縫
  for (const [a, b, k] of [[1, 2, 0.5], [2, 3, 0.42], [3, 4, 0.36]] as const) {
    band(a, b, skin(k), (i) => i % 2 === 0);
    band(a, b, skin(k * 0.78), (i) => i % 2 === 1);
  }
  band(4, 5, skin(0.62));
  band(5, 6, { color: 0xb8c4d0, light: 0xe8f0ff, power: 0.3, wash: 'even' });
  // 薄膜的直向骨架與橫向接縫
  for (let i = 0; i < n; i++) for (let k = 2; k < 5; k++) g.bar(ring(i, rows[k - 1]!.r + 0.5, rows[k - 1]!.y(i)), ring(i, rows[k]!.r + 0.5, rows[k]!.y(i)), 0.55, { color: 0x8090a8, light: 0x90a8d0, power: 0.22, wash: 'even' }, 3);
  for (const k of [2, 3, 4]) g.tube(Array.from({ length: n }, (_, i) => ring(i, rows[k]!.r + 0.6, rows[k]!.y(i))), 0.9, skin(0.95), { closed: true, sides: 3 });
}

const PAINT = [0xff6a9a, 0xffc22e, 0x36c0b0, 0x5a8cff, 0xff7a3c, 0x9ad04a, 0xb06ae0, 0xff5048, 0x40b8f0, 0xffe05a];

/** 波卡普的一間小屋：平頂、鮮豔牆面、白色女兒牆與窗框 */
function cottage(g: Pen, paint: number, two: boolean) {
  const w = 21;
  const h = two ? 23 : 16;
  const white: Look = { color: 0xf4f0e8, light: 0xffeccc, power: 0.6, wash: 'even' };
  g.box([w, h, 18], [0, 0, 0], { color: paint, light: paint, power: 0.36 });
  g.box([w + 0.8, 1.1, 19], [0, h - 2.4, 0], white);
  g.extrude([[-w / 2, h], [w / 2, h], [w / 2, h + 1.6], [w * 0.2, h + 1.8], [0, h + 3.4], [-w * 0.2, h + 1.8], [-w / 2, h + 1.6]], 1.4, [0, 0, 8.4], { color: paint, light: paint, power: 0.42, wash: 'even' });
  const pane: Look = { color: 0x6a5430, light: 0xffdc98, power: 0.85, wash: 'even' };
  for (const y of two ? [4, 13.4] : [4.5]) for (const x of [-6.4, 6.4]) {
    g.box([5, 6.4, 0.6], [x, y - 0.7, 9.1], white);
    g.box([3.6, 5, 0.6], [x, y, 9.5], g.random() < 0.8 ? pane : { color: 0x2c3444 });
  }
  g.box([4.2, 8.6, 0.6], [0, 0, 9.2], white);
  g.box([3, 7.6, 0.6], [0, 0, 9.6], { color: 0x5a3420, light: 0xffa050, power: 0.3, wash: 'even' });
  if (two) g.box([3.6, 5, 0.6], [0, 13.4, 9.5], pane);
}

/** 碼頭倉庫：白牆、斜屋頂，山牆面向水邊 */
function warehouse(g: Pen, w: number) {
  const wall: Look = { color: 0xe0d8c8, light: 0xffd8a0, power: 0.4, windows: { color: 0xffdc9c, on: 0.75, size: [7, 8], power: 0.75 } };
  g.box([w, 20, 34], [0, 0, 0], wall);
  g.gable(w + 3, 9, 38, [0, 20, 0], { color: 0x3a6a5c, light: 0x80c8a8, power: 0.12, wash: 'even' });
  for (const x of [-w * 0.28, w * 0.28]) {
    g.box([20, 21, 40], [x, 0, 0], wall);
    g.in({ at: [x, 21, 0], turn: 90 }, (s) => s.gable(43, 11, 23, [0, 0, 0], { color: 0x3a6a5c, light: 0x80c8a8, power: 0.14, wash: 'even' }));
  }
}

/** 漁船與帆船，都在桅杆 20 公尺以下 */
function boat(g: Pen, h: number) {
  const hull: Look = { color: [0xe8ecf0, 0xc84838, 0x3a78b8][Math.floor(g.random() * 3)]!, light: 0xffe0b8, power: 0.35, wash: 'even' };
  g.extrude([[-9, 2.6], [-7.6, 0], [6.4, 0], [10, 3.4]], 4.4, [0, 0, 0], hull);
  g.box([6, 3, 3.4], [-2.6, 2.6, 0], { color: 0xf0ece0, light: 0xffd898, power: 0.7, wash: 'even' });
  g.cylinder(0.4, 0.25, h, [1.6, 2.4, 0], { color: 0xd8dce4, light: 0xfff0d8, power: 0.5, wash: 'even' }, 4);
  for (const x of [-8.4, 9.4]) g.bar([1.6, h, 0], [x, 3, 0], 0.22, hull, 3);
  g.lamps([[1.6, h + 3, 0]], 0xfff0d0, 2);
}

/** 貨櫃碼頭的橋式起重機 */
function crane(g: Pen) {
  const steel: Look = { color: 0xd06a30, light: 0xff9a50, power: 0.5, wash: 'even' };
  for (const x of [-11, 11]) for (const z of [-13, 13]) g.bar([x, 0, z], [x * 0.8, 62, z], 1.4, steel);
  for (const z of [-13, 13]) g.bar([-10, 34, z], [10, 34, z], 1.2, steel);
  g.box([5, 3.4, 96], [0, 62, 12], steel);
  g.bar([0, 88, -8], [0, 64, 56], 0.8, steel, 3);
  g.bar([0, 88, -8], [0, 64, -34], 0.8, steel, 3);
  for (const x of [-8, 8]) g.bar([x, 62, -8], [0, 88, -8], 1.2, steel);
  g.lamps([[0, 60, 54], [0, 60, 24], [0, 60, 0]], 0xffe8c0, 4);
  g.lamps([[0, 91, -8]], 0xff3b2a, 5, true);
}

export default city({
  sky: { horizon: 0x2c4272 },
  echo: 'mountains',
  build(k) {
    k.land({ from: -78, to: 62, color: 0x2c3440 });
    k.land({ from: 62, to: 282, color: 0x26323c });
    tableMountain(k);
    k.hills({ from: 60, to: 300, r: 2300, height: 170, seed: 12, color: 0x22315a, lights: 60 });

    k.at({ bearing: -4.5, r: 915, y: 5, scale: 1.05 }, clockTower);
    k.at({ bearing: -15, r: 930, y: 5 }, (g) => {
      g.box([56, 5, 34], [0, 0, 0], { color: 0x9098a4, light: 0xffe0b0, power: 0.4 });
      g.wheel(46, [0, 5, 0], { color: 0xe8ecf4, light: 0xf0f4ff, power: 0.8, wash: 'even' }, { cabins: 30, spokes: 30 });
    });
    for (const [bearing, w] of [[2.6, 84], [8.8, 88], [-22.5, 96]] as const) k.at({ bearing, r: 925, y: 5, turn: -4 }, (g) => warehouse(g, w));
    k.at({ bearing: 41, r: 1040, y: 5, turn: 6, scale: 1.02 }, stadium);

    // 波卡普：三排彩色小屋沿著山坡往上疊
    for (const [row, r, y] of [[0, 905, 5], [1, 948, 22], [2, 994, 40]] as const)
      for (let i = 0; i < 11 - row; i++) {
        const bearing = 14 + row * 0.5 + i * 1.42;
        k.at({ bearing, r, y }, (g) => {
          if (row) g.box([24, y, 34], [0, -y + 1, -4], { color: 0x4c4a48, light: 0xffc080, power: 0.12 });
          cottage(g, PAINT[(i * 3 + row * 4) % PAINT.length]!, (i + row) % 3 !== 0);
        });
      }
    for (const [bearing, r] of [[-60, 925], [-64, 930], [-68, 925], [-72, 935]] as const) k.at({ bearing, r, y: 5, turn: 14 }, crane);
    // 市中心在桌山左前方；正前方只留矮房子，山壁才看得完整
    const glass = { colors: [0x4a5468, 0x5c5a64, 0x3c4860, 0x746a60], windows: { color: 0xffe4bc, on: 0.44 } };
    k.blocks({ from: -56, to: -24, count: 34, r: [960, 1230], height: [44, 122], bias: 1.5, beacon: true, ...glass });
    k.blocks({ from: -58, to: 34, count: 60, r: [1030, 1300], height: [16, 44], light: 0xffc890, power: 0.1, clear: [[-57, -24]], ...glass });
    k.blocks({ from: -56, to: -26, count: 18, r: [890, 950], height: [18, 42], light: 0xffc890, power: 0.1, ...glass });
    const villa = { roof: 'hip' as const, roofColor: 0x5a4a48, colors: [0xd0c8b8, 0xb8b0a4, 0xa8a8a8], light: 0xffc890, power: 0.13, windows: { color: 0xffd8a0, on: 0.55, size: [6, 6.5] as const } };
    k.blocks({ from: 51, to: 104, count: 52, r: [890, 1160], height: [14, 46], width: [24, 40], ...villa });
    k.blocks({ from: -108, to: -74, count: 30, r: [890, 1160], height: [14, 40], width: [24, 46], ...villa });
    k.blocks({ from: 104, to: 252, count: 62, height: [12, 30], width: [22, 38], ...villa });
    for (let i = 0; i < 17; i++) k.at({ bearing: -25 + i * 2.3 + k.random() * 0.8, r: 812 + (i % 3) * 18, turn: -30 + k.random() * 60 }, (g) => boat(g, 13 + g.random() * 6));
    k.trees({ from: 29, to: 54, count: 30, r: [884, 915], size: [10, 18], color: 0x2c4c3c, light: 0xffc070, power: 0.06 });
    k.trees({ from: 54, to: 252, count: 90, size: [10, 19] });
    k.trees({ from: -108, to: -26, count: 40, size: [10, 18] });
    k.quay();
  },
});
