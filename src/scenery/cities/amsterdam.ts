import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const WHITE: Look = { color: 0xf2ead8, light: 0xffe2b0, power: 0.42, wash: 'even' };
const SLATE: Look = { color: 0x2c2a34 };
const BRICK = [0x5a3428, 0x3e2a28, 0x7a3f2c, 0x33282a, 0x6b4a38, 0x8a4a34, 0x4a4038, 0x2f3a3a, 0x9a7a5c];
const PANE: Look = { color: 0x6a4a28, light: 0xffb45a, power: 0.95, wash: 'even' };
const DARK: Look = { color: 0x1c2430, light: 0x6f86b0, power: 0.06, wash: 'even' };

/** 貼在牆上的長方形，只有正面 */
const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);

type Gable = 'step' | 'neck' | 'bell' | 'spout' | 'cornice';
/** 山牆右半邊的輪廓，由屋簷往上到中線 */
function gableLine(kind: Gable, w: number): Point[] {
  const a = w / 2;
  if (kind === 'step') return [0, 1, 2, 3].flatMap((i): Point[] => [[a * (1 - i * 0.24), i * 1.25 + (i ? 0 : 0)], [a * (1 - i * 0.24), (i + 1) * 1.25]]).concat([[a * 0.16, 5], [a * 0.16, 6.2], [0, 6.2]]);
  if (kind === 'neck') return [[a, 0], [a, 0.5], [a * 0.8, 0.7], [a * 0.52, 1.6], [a * 0.46, 3], [a * 0.46, 4.6], [a * 0.56, 4.8], [0, 6.2]];
  if (kind === 'bell') return [[a, 0], [a, 0.7], [a * 0.86, 1.3], [a * 0.62, 2.1], [a * 0.48, 3.2], [a * 0.42, 4.5], [a * 0.3, 5.4], [0, 5.9]];
  if (kind === 'spout') return [[a, 0], [a * 0.22, 4.4], [a * 0.22, 5.8], [0, 5.8]];
  return [[a, 0], [a, 1.1], [0, 1.1]];
}

/** 一棟運河屋：窄而高，每層窗戶往上遞減，山牆鑲白邊。單位是公尺，外面再放大 */
function canalHouse(g: Pen, w: number, floors: number, kind: Gable, color: number, fine: boolean) {
  const rand = g.random;
  const h = 4.2 + floors * 3.3;
  const wall: Look = { color, light: 0xffb878, power: 0.24 };
  const half = gableLine(kind, w).map(([x, y]): Point => [x, h + y]);
  const left = half.slice(0, -1).reverse().map(([x, y]): Point => [-x, y]);
  const front: Point[] = [[-w / 2, 0], [w / 2, 0], ...half, ...left];
  if (fine) g.extrude(front, 0.7, [0, 0, 0], wall);
  else {
    // 遠處的房子只畫正面，白邊用後面大一圈的同形狀露出來
    const face = (k: number) => new THREE.ShapeGeometry(new THREE.Shape(front.map(([x, y]) => new THREE.Vector2(x * k, y > h ? y + (k - 1) * 4 : y))));
    g.mesh(face(1), wall, [0, 0, 0.35]);
    if (kind !== 'cornice') g.mesh(face(1.07), WHITE, [0, 0, 0]);
  }
  g.box([w * 0.98, h, 12], [0, 0, -6.3], { color, light: 0xffb878, power: 0.16, windows: { color: 0xffb45a, on: 0.3, size: [11, 11], power: 0.6 } }); // 每排最邊上會露出側牆
  const top = kind === 'cornice' ? 3.4 : 4.4;
  g.extrude([[-w / 2, 0], [w / 2, 0], [0, top]], 12, [0, h, -6.4], SLATE);
  // 山牆的白色鑲邊
  const line = [...half, ...left];
  const edge = kind === 'cornice' || !fine ? 0 : line.length;
  for (let i = 1; i < edge; i++) g.bar([...line[i - 1]!, 0.35], [...line[i]!, 0.35], 0.19, WHITE, 3);
  if (kind === 'cornice') {
    g.box([w * 1.02, 0.9, 1.3], [0, h + 0.3, 0.3], WHITE);
    if (rand() > 0.4) {
      g.box([1.8, 2, 2], [0, h + 1.2, -1.6], WHITE);
      panel(g, 1.1, 1.4, [0, h + 1.5, -0.55], PANE);
    }
  } else if (fine) {
    // 頂樓的閣樓窗與吊貨用的橫樑
    panel(g, 1.1, 1.7, [0, h + 0.9, 0.42], WHITE);
    panel(g, 0.8, 1.4, [0, h + 1.05, 0.55], rand() > 0.5 ? PANE : DARK);
    g.box([0.25, 0.25, 1.6], [0, h + 3.3, 1], SLATE);
    if (kind === 'neck') for (const s of [-1, 1]) g.extrude([[0, 0], [s * w * 0.21, 0], [s * w * 0.12, 0.9], [s * w * 0.03, 2.4], [0, 2.4]], 0.5, [s * w * 0.24, h + 0.6, 0.2], WHITE);
  }
  const cols = w > 7.4 ? 4 : 3;
  const gap = (w - 0.7) / cols;
  for (let f = 0; f <= floors; f++) {
    const y = f ? 4.6 + (f - 1) * 3.3 : 1;
    const tall = f ? 2.5 - f * 0.17 : 2.7;
    const home = rand() > 0.42; // 整層有人在家時一起亮
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * gap;
      if (!f && c === (floors % 2 ? 0 : cols - 1)) {
        panel(g, gap * 0.72, 3.5, [x, 0.4, 0.45], WHITE);
        panel(g, gap * 0.5, 2.6, [x, 0.4, 0.6], { color: 0x1e4034, light: 0xffc880, power: 0.2 });
        panel(g, gap * 0.5, 0.6, [x, 3.1, 0.6], PANE);
        continue;
      }
      if (fine) panel(g, gap * 0.74, tall, [x, y, 0.45], WHITE);
      const look = home ? (rand() > 0.24 ? { ...PANE, power: 0.55 + rand() * 0.55 } : DARK) : rand() > 0.82 ? PANE : DARK;
      if (fine) {
        // 白色十字窗框把玻璃分成上下兩段
        panel(g, gap * 0.54, tall * 0.3, [x, y + tall * 0.64, 0.6], look);
        panel(g, gap * 0.54, tall * 0.5, [x, y + tall * 0.07, 0.6], look);
      } else panel(g, gap * 0.56, tall * 0.85, [x, y + tall * 0.07, 0.45], look);
    }
  }
}

const KINDS: Gable[] = ['step', 'neck', 'bell', 'spout', 'neck', 'bell', 'cornice', 'step'];
const BIG = 3.05;

/** 沿著岸邊緊密相連的一排 */
function row(k: Kit, from: number, to: number, r: number, fine: boolean, scale = BIG) {
  const rand = k.random;
  let last = -1;
  const deg = (m: number) => ((m * scale) / r / Math.PI) * 180;
  for (let b = from; ; ) {
    const w = 5.8 + rand() * 2.4;
    if (b + deg(w) > to) break;
    let i = Math.floor(rand() * KINDS.length);
    if (KINDS[i] === KINDS[last]) i = (i + 1) % KINDS.length;
    last = i;
    k.at({ bearing: b + deg(w) / 2, r, y: 5, scale }, (g) => canalHouse(g, w, 3 + Math.floor(rand() * 2.3), KINDS[i]!, BRICK[Math.floor(rand() * BRICK.length)]!, fine));
    b += deg(w + 0.08);
  }
}

/** 沿著運河往深處排的兩列房子 */
function canal(k: Kit, left: number, right: number) {
  const rand = k.random;
  for (const [edge, side] of [[left, 1], [right, -1]] as const)
    for (let r = 945; r < 1240; ) {
      const w = 6 + rand() * 2.2;
      const out = (Math.atan((24 + 6) / r) / Math.PI) * 180;
      k.at({ bearing: edge - side * out * 0.4, r, y: 5, turn: side * 90, scale: BIG }, (g) => canalHouse(g, w, 3 + Math.floor(rand() * 2), KINDS[Math.floor(rand() * KINDS.length)]!, BRICK[Math.floor(rand() * BRICK.length)]!, false));
      r += w * BIG;
    }
}

/** 西教堂：磚砌高塔往上逐層縮小，頂端是藍金色的皇冠 */
function westerkerk(g: Pen) {
  const brick: Look = { color: 0x8a5a44, light: 0xffb27a, power: 0.42 };
  const stone: Look = { color: 0xd8ccb0, light: 0xffe2ac, power: 0.62 };
  const lead: Look = { color: 0x5f7078, light: 0xc8dce0, power: 0.3 };
  const gold: Look = { color: 0xffcf60, light: 0xffc64a, power: 0.8, wash: 'even' };
  const hole: Look = { color: 0x241c1c, light: 0xffb060, power: 0.16, wash: 'even' };
  // 教堂本體：長屋頂，側面兩道有白色扶壁的山牆
  g.box([56, 21, 22], [-35, 0, -6], brick);
  g.gable(57, 10, 24, [-35, 21, -6], { color: 0x4a545c, light: 0x90a8b8, power: 0.14, wash: 'even' });
  for (const x of [-52, -24]) {
    g.in({ at: [x, 0, 7] }, (s) => {
      s.extrude([[-7, 0], [7, 0], [7, 21], [4.4, 24], [3, 29], [0, 31], [-3, 29], [-4.4, 24], [-7, 21]], 6, [0, 0, 0], brick);
      for (const dx of [-6.6, 6.6]) s.box([1.3, 22, 1.4], [dx, 0, 3], stone);
      s.tube([[-7, 21, 3.2], [-4.4, 24, 3.2], [-3, 29, 3.2], [0, 31.4, 3.2], [3, 29, 3.2], [4.4, 24, 3.2], [7, 21, 3.2]], 0.5, stone);
      panel(s, 6, 15, [0, 6, 3.3], { color: 0x5a4a34, light: 0xffcf8a, power: 0.5, wash: 'even' });
    });
  }
  g.box([13, 41, 13], [0, 0, 0], brick);
  for (const x of [-6, 6]) for (const z of [-6, 6]) g.box([1.6, 41, 1.6], [x * 1.02, 0, z * 1.02], stone);
  const tier = (w: number, y: number, h: number, post: number) => {
    g.box([w, h, w], [0, y, 0], { ...stone, power: 0.34 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.cylinder(post, post * 0.9, h, [(x * w) / 2, y, (z * w) / 2], stone, 8);
    g.box([w * 1.28, 0.9, w * 1.28], [0, y + h, 0], stone);
    for (const turn of [0, 90, 180, 270]) g.in({ turn }, (s) => s.extrude([[-w * 0.36, 0], [w * 0.36, 0], [w * 0.36, h * 0.62], [w * 0.2, h * 0.76], [-w * 0.2, h * 0.76], [-w * 0.36, h * 0.62]], 0.3, [0, y + h * 0.06, w / 2 + 0.2], hole));
  };
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (const x of [-2, 2]) panel(s, 2.2, 8, [x, 29, 6.7], hole);
      panel(s, 2.4, 4, [0, 14, 6.7], hole);
      s.box([13, 0.6, 0.8], [0, 26, 6.6], stone);
    });
  g.box([16.4, 1.4, 16.4], [0, 41, 0], stone);
  for (const x of [-7.6, 0, 7.6]) for (const z of [-7.6, 7.6]) g.cylinder(0.7, 0.2, 3.6, [x, 42.4, z], stone, 6);
  tier(9.6, 42.4, 13, 1.1);
  // 鐘面：紅底金邊
  g.box([8.4, 6, 8.4], [0, 56, 0], lead);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      panel(s, 5.2, 5.2, [0, 56.4, 4.5], gold);
      panel(s, 4.4, 4.4, [0, 56.8, 4.7], { color: 0xb8402c, light: 0xff7a50, power: 0.55, wash: 'even' });
      s.box([0.35, 2, 0.2], [0, 59, 4.8], gold);
      s.in({ at: [0, 59, 4.8], tilt: -60 }, (m) => m.box([0.35, 1.5, 0.2], [0, 0, 0], gold));
    });
  g.box([10, 0.8, 10], [0, 62, 0], stone);
  tier(6.4, 62.8, 8, 0.8);
  tier(4.6, 71.7, 6, 0.6);
  // 皇冠：藍色冠身、金色拱條與十字
  g.lathe([[2.4, 0], [3, 1], [3.3, 2.4], [2.7, 3.6], [1.2, 4.6], [0.5, 5]], [0, 78.6, 0], { color: 0x1a70b8, light: 0x1080d0, power: 0.4, wash: 'even' }, 12);
  for (let i = 0; i < 8; i++) g.in({ at: [0, 78.6, 0], turn: i * 45 }, (s) => s.tube([[0, 0.6, 3], [0, 2.4, 3.5], [0, 3.8, 2.8], [0, 5.2, 0.4]], 0.28, gold));
  g.cylinder(3.1, 3.1, 0.8, [0, 78.5, 0], gold, 12);
  g.ball(0.8, [0, 84.4, 0], gold, 8);
  g.cylinder(0.25, 0.15, 5, [0, 85, 0], gold, 5);
}

/** 木風車：石砌底座、環形平台、往上收窄的八角塔身與四片格子風帆 */
function windmill(g: Pen) {
  const stone: Look = { color: 0x8f7a62, light: 0xffc48a, power: 0.45 };
  const wood: Look = { color: 0x6f5a48, light: 0xffb878, power: 0.5 };
  const rail: Look = { color: 0xeae2d0, light: 0xffe4b8, power: 0.6, wash: 'even' };
  g.cylinder(10.5, 9.4, 11, [0, 0, 0], stone, 8);
  g.cylinder(14, 14, 0.7, [0, 11, 0], rail, 16);
  for (let i = 0; i < 16; i++) {
    const p = (r: number, y: number, k = i): Vec3 => [Math.sin((k / 8) * Math.PI) * r, y, Math.cos((k / 8) * Math.PI) * r];
    g.bar(p(13.6, 11.6), p(13.6, 13.6), 0.16, rail, 3);
    g.bar(p(13.6, 13.6), p(13.6, 13.6, i + 1), 0.16, rail, 3);
    if (i % 2) g.bar(p(9.6, 6.5), p(13.4, 11), 0.25, wood, 3);
  }
  g.cylinder(8.4, 5.2, 21, [0, 11.6, 0], wood, 8);
  for (const y of [16, 22]) for (const turn of [-22.5, 22.5]) g.in({ turn }, (s) => panel(s, 1.5, 2.2, [0, y, 8.4 - (y - 11) * 0.15], PANE));
  // 可以轉向的塔帽
  g.lathe([[5.6, 0], [5.8, 1], [5.2, 3.4], [3.4, 5.6], [1, 6.8], [0, 7]], [0, 32.6, 0], { color: 0x4a4038, light: 0xffb878, power: 0.3 }, 10);
  g.bar([0, 35.4, 0], [0, 35.8, 9], 0.8, wood, 6);
  g.in({ at: [0, 35.8, 9], tilt: 24 }, (s) => {
    for (let i = 0; i < 4; i++)
      s.in({ tilt: i * 90 }, (a) => {
        a.box([0.8, 25.5, 0.8], [0, 0, 0], rail);
        a.box([3.4, 20, 0.15], [2, 4.8, -0.2], { color: 0x8f8470, light: 0xffdcae, power: 0.16, wash: 'even' });
        for (const x of [1.4, 2.6, 3.8]) a.box([0.24, 20, 0.3], [x, 4.8, 0], rail);
        for (let y = 0; y <= 10; y++) a.box([4, 0.24, 0.3], [1.9, 4.8 + y * 2, 0], rail);
      });
    s.ball(1.2, [0, 0, 0.4], rail, 8);
  });
}

/** 石砌拱橋，拱圈與欄杆沿邊掛滿燈泡 */
function archBridge(g: Pen, w: number, arches: number, high: number) {
  const brick: Look = { color: 0x7a5a48, light: 0xffb878, power: 0.35 };
  const span = w / arches;
  const crown = (x: number) => high + 5 * (1 - (x / (w / 2)) ** 2);
  const edge = Array.from({ length: 17 }, (_, i): Point => [w / 2 - (w * i) / 16, crown(w / 2 - (w * i) / 16)]);
  const arch = (i: number, k: number, grow = 0): Point => {
    const a = (k / 10) * Math.PI;
    return [-w / 2 + span * (i + 0.5) + Math.cos(a) * (span * 0.41 + grow), 0.4 + Math.sin(a) * (high * 0.8 + grow)];
  };
  g.extrude([[-w / 2, 0], [w / 2, 0], ...edge], 22, [0, 0, 0], brick, Array.from({ length: arches }, (_, i) => Array.from({ length: 11 }, (_, k) => arch(i, k))));
  g.tube(edge.map(([x, y]): Vec3 => [x, y + 0.6, 11.4]), 0.7, WHITE);
  g.tube(edge.map(([x, y]): Vec3 => [x, y + 4, 11]), 0.35, WHITE, { sides: 3 });
  for (let i = 0; i < arches; i++) g.lamps(Array.from({ length: 19 }, (_, k): Vec3 => { const [x, y] = arch(i, (k * 10) / 18, 1.2); return [x, y, 12]; }), 0xffd890, 2.3);
  g.lamps(edge.map(([x, y]): Vec3 => [x, y + 5, 11]), 0xffd890, 2.2);
}

/** 瘦橋：白色木造開合橋，兩座門架撐著平衡桿 */
function skinnyBridge(g: Pen) {
  const white: Look = { color: 0xf6f0e4, light: 0xffecc8, power: 0.34, wash: 'even' };
  for (const s of [-1, 1]) {
    // 兩側的石拱引橋
    g.in({ at: [s * 27, 0, 0] }, (h) => h.arcade(28, 6, 6, 3, [0, 0, 0], { ...white, power: 0.24 }, { open: 0.78, rise: 0.72 }));
    g.box([28, 0.8, 6.6], [s * 27, 6, 0], white);
    g.box([5, 6.4, 7], [s * 11.5, 0, 0], { color: 0x5a4a3c, light: 0xffc080, power: 0.3 });
    for (const z of [-2.8, 2.8]) {
      g.box([0.9, 11, 0.9], [s * 10, 6.4, z], white);
      g.bar([s * 21.5, 16.2, z], [s * 0.6, 18.6, z], 0.5, white);
      g.bar([s * 1.4, 18.4, z], [s * 1.2, 7.4, z], 0.16, white, 3);
      g.string([s * 21.5, 17.2, z], [s * 0.6, 19.6, z], 12, 0xffe2a8, 2.4);
      g.string([s * 10, 7, z], [s * 10, 17, z], 6, 0xffe2a8, 2.2);
      g.bar([s * 40, 8.2, z], [s * 9, 8.6, z], 0.2, white, 3);
    }
    for (const y of [15.6, 13.6]) g.box([1, 0.8, 6.4], [s * 10, y, 0], white);
    g.box([3, 1.6, 6.4], [s * 21, 15.4, 0], white);
    g.box([9.4, 0.6, 6], [s * 4.8, 6.6, 0], { color: 0x8a7a68, light: 0xffd8a0, power: 0.4, wash: 'even' });
    for (let i = 0; i < 3; i++) g.lamps(Array.from({ length: 10 }, (_, j): Vec3 => { const a = (j / 9) * Math.PI; return [s * (17.7 + i * 9.3) + Math.cos(a) * 3.9, 1.6 + Math.sin(a) * 3.4, 3.4]; }), 0xffd890, 1.5);
  }
  g.string([-41, 7.6, 3.5], [41, 7.6, 3.5], 26, 0xffd890, 1.7);
}

/** 教堂尖塔：磚塔上接開口的鐘樓與細長尖頂 */
function steeple(g: Pen, h: number) {
  const stone: Look = { color: 0xb8a88c, light: 0xffd8a0, power: 0.5 };
  g.box([13, h * 0.42, 13], [0, 0, 0], { color: 0x7a5040, light: 0xffb27a, power: 0.36 });
  g.box([15, 1.4, 15], [0, h * 0.42, 0], stone);
  g.cylinder(6, 5.4, h * 0.14, [0, h * 0.42, 0], stone, 8);
  g.lathe([[7, 0], [5.6, 2], [3.6, 5], [3.4, 11], [4.2, 12], [3, 14], [1.6, 18], [0, h * 0.44]], [0, h * 0.56, 0], { color: 0x56666c, light: 0xb8d8dc, power: 0.36 }, 8);
  g.ball(1.1, [0, h * 1.01, 0], { color: 0xffd060, light: 0xffc850, power: 1, wash: 'even' }, 6);
}

/** 低矮的玻璃頂遊船 */
function canalBoat(g: Pen) {
  g.extrude([[-26, 3], [-22, -1], [23, -1], [27, 3.4]], 8, [0, 0, 0], { color: 0x9a2f28, light: 0xffb080, power: 0.3 });
  g.box([42, 3.2, 7], [-1, 3, 0], { color: 0x54442e, light: 0xffc878, power: 0.8, wash: 'even' });
  for (let i = 0; i < 9; i++) g.box([0.6, 3.4, 7.3], [-21 + i * 5, 3, 0], { color: 0xf0ece0, light: 0xffe0b0, power: 0.3 });
  g.box([43, 0.8, 7.4], [-1, 6.2, 0], { color: 0xe8e4da, light: 0xffe0b0, power: 0.35, wash: 'even' });
  g.lamps([[27, 5, 0], [-26, 5, 0]], 0xffe0b0, 3);
}

export default city({
  sky: { horizon: 0x2a3b68 },
  echo: 'open',
  build(k) {
    const color = 0x2b2c38;
    const far = 1480;
    k.land({ from: -180, to: -34, color });
    k.land({ from: -34, to: -26, r: far, color });
    k.land({ from: -26, to: 18, color });
    k.land({ from: 18, to: 33, r: far, color });
    k.land({ from: 33, to: 180, color });

    row(k, -25.6, 17.6, 916, true, 3.7);
    row(k, -96, -34.4, 912, false);
    row(k, 33.4, 44, 912, true);
    row(k, 58, 96, 912, false);
    canal(k, -34, -26);
    canal(k, 18, 33);
    row(k, -34, -26, far + 20, false);
    row(k, 18, 33, far + 20, false);

    k.at({ bearing: -4, r: 1030, y: 5, turn: 12, scale: 3.3 }, westerkerk);
    k.at({ bearing: 51, r: 935, y: 7, turn: -14, scale: 3.1 }, windmill);
    k.at({ bearing: -30, r: 905 }, (g) => archBridge(g, 128, 3, 15));
    k.at({ bearing: 25.5, r: 905, scale: 2.85 }, skinnyBridge);
    k.at({ bearing: -30, r: 1200 }, (g) => archBridge(g, 160, 3, 15));
    k.at({ bearing: 10.5, r: 1200, y: 5, scale: 1.5 }, (g) => steeple(g, 105));
    k.at({ bearing: -18, r: 1260, y: 5, scale: 1.4 }, (g) => steeple(g, 98));
    k.at({ bearing: 39, r: 1230, y: 5, scale: 1.4 }, (g) => steeple(g, 112));
    k.at({ bearing: -52, r: 1100, y: 5, scale: 1.5 }, (g) => steeple(g, 100));
    k.at({ bearing: 74, r: 1120, y: 5, scale: 1.4 }, (g) => steeple(g, 104));
    for (const [bearing, r, turn] of [[-14, 800, 8], [9, 835, -6], [31, 770, 20], [-44, 820, 14], [62, 820, -12]] as const) k.at({ bearing, r, turn }, canalBoat);
    // 岸邊的榆樹，疏疏落落，不擋住山牆
    k.trees({ from: -96, to: 96, count: 46, r: [879, 884], size: [15, 25], color: 0x2c4030, light: 0xffc070, power: 0.07, clear: [[-35, -25], [17, 34], [-3, 3]] });
    k.trees({ from: 45, to: 57, count: 20, r: [900, 990], size: [12, 20] });
    k.blocks({ from: 96, to: 264, count: 84, height: [20, 40], width: [20, 40], colors: BRICK, roof: 'gable', roofColor: 0x33303a, light: 0xffb878, power: 0.1 });
    k.trees({ from: 96, to: 264, count: 80, size: [12, 24] });
    k.quay({ from: -180, to: -35, step: 1.6, y: 13 });
    k.quay({ from: -25, to: 17.5, step: 1.6, y: 13 });
    k.quay({ from: 34, to: 180, step: 1.6, y: 13 });
  },
});
