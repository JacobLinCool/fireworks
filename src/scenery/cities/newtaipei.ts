import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const WHITE: Look = { color: 0xf0eef4, light: 0xffe6f2, power: 0.5, wash: 'even' };

/** 兩端粗細不同的桿子 */
function limb(g: Pen, a: Vec3, b: Vec3, ra: number, rb: number, look: Look, sides = 8) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const dir = q.clone().sub(p);
  const m = new THREE.CylinderGeometry(rb, ra, dir.length(), sides).translate(0, dir.length() / 2, 0);
  m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())).translate(...a);
  g.mesh(m, look);
}

/** 情人橋：微微拱起的白色步行橋，單座 A 字橋塔往主跨彎，鋼索從塔頂往兩側散開 */
function loversBridge(g: Pen) {
  const half = 215;
  const deck = (x: number) => 14 + 26 * (1 - (x / half) ** 2);
  const n = 30;
  for (let i = 0; i < n; i++) {
    const [a, b] = [-half + (i * 2 * half) / n, -half + ((i + 1) * 2 * half) / n];
    const [ya, yb] = [deck(a), deck(b)];
    // 橋身斷面是梭形：上寬下窄
    g.extrude([[a, ya - 5], [b, yb - 5], [b, yb], [a, ya]], 24, [0, 0, 0], WHITE);
    g.extrude([[a, ya - 8], [b, yb - 8], [b, yb - 5], [a, ya - 5]], 13, [0, 0, 0], { color: 0xd8d4e2, light: 0xb06cff, power: 0.5, wash: 'even' });
    for (const z of [-12.4, 12.4]) {
      g.extrude([[a, ya - 3], [b, yb - 3], [b, yb + 0.2], [a, ya + 0.2]], 1, [0, 0, z], { color: 0xffffff, light: 0xff4fc0, power: 1, wash: 'even' });
      g.bar([a, ya + 5, z], [b, yb + 5, z], 0.6, WHITE, 3);
      g.bar([a, ya, z], [a, ya + 5, z], 0.5, WHITE, 3);
    }
  }
  g.lamps(Array.from({ length: 44 }, (_, i): Vec3 => { const x = -half + (i * 2 * half) / 43; return [x, deck(x) + 5, 13]; }), 0xffc9ea, 2.4);
  // 橋塔：兩腳跨在橋面兩側，往上收在一起，塔身帶弧度
  const foot = 78;
  const px = (t: number) => foot - 46 * t ** 1.7;
  const pz = (t: number) => 43 - 38.5 * t ** 0.85;
  const py = (t: number) => t * 188;
  const tint = [0xff4fae, 0xff5fc4, 0xe070ff, 0xb07cff, 0x9a94ff, 0xb8b4ff, 0xe8dcff, 0xffeef8, 0xffffff];
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const [t, u] = [i / 9, (i + 1) / 9];
      limb(g, [px(t), py(t), pz(t) * s], [px(u), py(u), pz(u) * s], 8.6 - 4.4 * t, 8.6 - 4.4 * u, { color: 0xf6f2fa, light: tint[i]!, power: 0.5, wash: 'even' });
    }
  limb(g, [px(1), py(1) - 24, 0], [px(1), py(1) + 5, 0], 6, 4, { ...WHITE, power: 0.8 });
  for (const t of [0.62, 0.74, 0.86]) g.bar([px(t), py(t), -pz(t)], [px(t), py(t), pz(t)], 2, WHITE, 6);
  g.box([34, 12, 106], [foot, 0, 0], { color: 0xb8b4c0, light: 0xff7ac8, power: 0.4 });
  const cable: Look = { color: 0xe8e8f4, light: 0xcdbcff, power: 0.55, wash: 'even' };
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const t = 0.97 - i * 0.05;
      const top: Vec3 = [px(t), py(t), pz(t) * s];
      for (const x of [-150 + i * 27, 196 - i * 15]) g.bar(top, [x, deck(x), 11 * s], 0.65, cable, 3);
    }
  // 兩端的上橋階梯與橋墩
  for (const x of [-half, half]) {
    for (let i = 0; i < 6; i++) g.box([9, 14 - i * 2.3, 26], [x + Math.sign(x) * (4 + i * 8), 0, 0], { color: 0xc8c2b8, light: 0xffd0a0, power: 0.35 });
  }
  g.cylinder(9, 7, 26, [-96, 0, 0], WHITE, 10);
  g.lamps([[px(1), py(1) + 10, 0]], 0xff3b2a, 7, true);
}

/** 遊艇與漁船。len 是船長 */
function boat(g: Pen, len: number, hull: number, squid = false) {
  const w = len * 0.24;
  const out: Point[] = [[-len / 2, 0], [len * 0.36, 0], [len / 2, len * 0.15], [-len / 2, len * 0.12]];
  g.extrude(out, w, [0, 0, 0], { color: hull, light: 0xffe2c0, power: 0.35, wash: 'even' });
  g.box([len * 0.36, len * 0.12, w * 0.7], [-len * 0.08, len * 0.12, 0], { color: 0xe8ecf2, light: 0xfff0d8, power: 0.3, windows: { on: 0.9, size: [3, 3], power: 0.8 } });
  g.box([len * 0.2, len * 0.07, w * 0.6], [-len * 0.06, len * 0.24, 0], { color: 0xe8ecf2, light: 0xfff0d8, power: 0.3 });
  g.bar([-len * 0.04, len * 0.3, 0], [-len * 0.04, len * 0.5, 0], 0.5, { color: 0xcfd4dc }, 3);
  if (squid) g.string([-len * 0.36, len * 0.34, 0], [len * 0.36, len * 0.34, 0], 7, 0xd8f0ff, 3.4);
  else g.lamps([[-len * 0.04, len * 0.5, 0], [len * 0.3, len * 0.2, 0]], 0xffe0b0, 2.6);
}

// 九份的山坡。房子要貼著坡面，所以稜線不加亂數起伏
const HILL = { r: 975, depth: 470, ridge: [[17, 0], [22, 70], [28, 150], [34, 205], [40, 250], [46, 330], [51, 372], [56, 330], [62, 240], [70, 180], [80, 120], [92, 0]] as Point[] };
const ground = (b: number, t: number) => {
  const i = Math.max(1, HILL.ridge.findIndex((p) => p[0] >= b));
  const [p, q] = [HILL.ridge[i - 1]!, HILL.ridge[i]!];
  const h = p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
  return t < 0.45 ? -2 + (h * 0.528 + 2) * (t / 0.45) : h * (0.528 + (0.472 * (t - 0.45)) / 0.55);
};

/** 山坡上一道道的擋土牆與山路，房子才像是站在坡上 */
function terraces(k: Kit, edge: (b: number, t: number) => Vec3, from: number, to: number, rows: number[]) {
  for (const t of rows) {
    const pos: number[] = [];
    for (let b = from; b < to; b += 1.5) {
      const [p, q] = [edge(b, t), edge(b + 1.5, t)];
      if (p[1] < 6 && q[1] < 6) continue;
      const [a, c, d, e] = [[p[0], p[1] - 9, p[2]], [q[0], q[1] - 9, q[2]], [p[0], p[1] + 3, p[2]], [q[0], q[1] + 3, q[2]]];
      pos.push(...a, ...c, ...d, ...d, ...c, ...e);
    }
    if (pos.length) k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0x7a786c, light: 0xffb878, power: 0.075, wash: 'even' });
  }
}

function jiufen(k: Kit) {
  k.hills({ ...HILL, rough: 0, color: 0x3c5a50 });
  terraces(k, (b, t) => { const [a, r] = [(b * Math.PI) / 180, HILL.r + HILL.depth * t]; return [Math.sin(a) * r, ground(b, t), -Math.cos(a) * r]; }, 18, 90, Array.from({ length: 11 }, (_, i) => 0.032 + i * 0.052));
  const wall = [0x6a5a50, 0x7a6a58, 0x54505a, 0x8a7a68];
  for (let row = 0; row < 11; row++) {
    const t = 0.05 + row * 0.052;
    for (let b = 21 + (row % 2); b < 82; b += 1.7 + k.random() * 0.7) {
      if (b > 27 && b < 37 && row < 3) continue;
      if (k.random() < (b > 52 ? 0.6 : 0.12)) continue;
      const tt = t + (k.random() - 0.5) * 0.02;
      const [w, h] = [20 + k.random() * 13, 13 + k.random() * 13];
      k.at({ bearing: b, r: HILL.r + HILL.depth * tt, y: ground(b, tt) - 7, turn: (k.random() - 0.5) * 30 }, (g) => {
        g.box([w, h + 7, 17], [0, 0, 0], { color: wall[Math.floor(k.random() * 4)]!, light: 0xff9a4a, power: 0.2, windows: { color: k.random() < 0.7 ? 0xffb060 : 0xffdca8, on: 0.3 + k.random() * 0.4, size: [4.6, 5], power: 0.85 } });
        g.gable(w * 1.12, 6, 21, [0, h + 7, 0], { color: 0x2c2a30 });
      });
    }
    // 沿著山路的燈籠
    if (row % 2) k.lamps(Array.from({ length: 34 }, (_, i): Vec3 => {
      const b = 23 + i * 0.95;
      const r = HILL.r + HILL.depth * (t + 0.026);
      return [Math.sin((b * Math.PI) / 180) * (r - 16), ground(b, t + 0.026) + 7, -Math.cos((b * Math.PI) / 180) * (r - 16)];
    }), row % 4 === 1 ? 0xff5a2a : 0xffb050, 3.4);
  }
}

/** 山城茶樓：木造樓房一層層往後退，每層屋簷下都掛著紅燈籠 */
function teahouse(g: Pen) {
  const wood: Look = { color: 0x5a3422, light: 0xff8a3c, power: 0.4, windows: { color: 0xffbf68, on: 0.92, size: [7, 11], power: 0.95 } };
  const roof: Look = { color: 0x3c4a44, light: 0xff9a5a, power: 0.12, wash: 'even' };
  const rail: Look = { color: 0x7a3222, light: 0xff6a30, power: 0.6, wash: 'even' };
  g.box([150, 16, 60], [0, 0, 0], { color: 0x6a6660, light: 0xffa860, power: 0.4 });
  const floors = [[132, 44, 16], [118, 38, 42], [100, 32, 68], [70, 26, 94]] as const;
  floors.forEach(([w, d, y], i) => {
    const z = -i * 5;
    g.box([w, 20, d], [0, y, z], wood);
    g.eaves(w + 16, i === 3 ? 20 : 7, d + 18, [0, y + 19, z], roof, { ridge: i === 3 ? 0.6 : 0.86, lift: 4 });
    g.box([w + 7, 2, 2], [0, y + 6, z + d / 2 + 5], rail);
    for (let c = 0; c <= 8; c++) g.box([1.8, 19, 1.8], [-w / 2 - 2 + (c * (w + 4)) / 8, y, z + d / 2 + 5], rail);
    const n = Math.floor(w / 9);
    for (let c = 0; c < n; c++) {
      const x = -w / 2 + 4 + (c * (w - 8)) / (n - 1);
      g.ball(2.7, [x, y + 14, z + d / 2 + 9], { color: 0xff4020, light: 0xff3a18, power: 2, wash: 'even' }, 6);
    }
    g.string([-w / 2, y + 14, z + d / 2 + 11], [w / 2, y + 14, z + d / 2 + 11], n, 0xff5028, 4.2);
  });
  // 旁邊的石階，兩側燈籠一路往上
  for (let i = 0; i < 12; i++) g.box([20, 9 + i * 8, 9], [88, 0, 34 - i * 8], { color: 0x7c746a, light: 0xff9a50, power: 0.3 });
  for (const x of [76, 100]) g.string([x, 20, 38], [x, 122, -56], 15, 0xff4a24, 4);
}

export default city({
  sky: { horizon: 0x2c3a70 },
  echo: 'open',
  build(k) {
    k.land({ from: 13, to: 285, color: 0x27303c });
    // 對岸的觀音山與八里
    k.hills({ r: 2150, ridge: [[-84, 0], [-74, 60], [-66, 150], [-60, 235], [-56, 225], [-51, 330], [-47, 300], [-43, 385], [-39, 405], [-36, 350], [-31, 285], [-27, 290], [-22, 190], [-16, 100], [-10, 38], [-4, 0]], color: 0x2a3b68, rough: 0.025, depth: 420 });
    k.lamps(Array.from({ length: 95 }, (_, i): Vec3 => {
      const a = ((-82 + i * 0.75) * Math.PI) / 180;
      return [Math.sin(a) * 2080, 9 + k.random() * 34, -Math.cos(a) * 2080];
    }), 0xffbf7a, 4.5);
    k.at({ bearing: -2, r: 1006, turn: 33, scale: 1.4 }, loversBridge);
    // 防波堤與木棧道
    for (let b = -44; b < -14; b += 3.6) k.at({ bearing: b, r: 945 + Math.abs(b + 12) * 1.6 }, (g) => {
      g.box([66, 9, 34], [0, -2, 0], { color: 0x565a66, light: 0xffc48a, power: 0.16 });
      g.string([-24, 16, 14], [24, 16, 14], 3, 0xffd8a0, 3.2);
    });
    k.at({ bearing: -46, r: 1005 }, (g) => {
      g.lathe([[9, 0], [6, 34], [8, 35], [8, 38], [4, 38], [4, 46], [5, 47], [0, 53]], [0, 5, 0], { color: 0xe8e4e0, light: 0xffe0c0, power: 0.6 }, 12);
      g.lamps([[0, 48, 0]], 0xff4030, 12, true);
    });
    // 港邊的白色旅館，高低錯落
    k.at({ bearing: 21, r: 1010, turn: -12 }, (g) => {
      const wall: Look = { color: 0xe0dcd8, light: 0xffd8b0, power: 0.12, windows: { color: 0xffd9a0, on: 0.5, size: [7, 8], power: 0.65 } };
      [[-48, 44], [-18, 62], [12, 80], [42, 60]].forEach(([x, h]) => g.box([31, h!, 34], [x!, 4, 0], wall));
      g.box([126, 12, 50], [0, 4, 4], { ...wall, windows: { ...wall.windows, on: 0.8 } });
    });
    // 廣場上的紅色愛心
    k.at({ bearing: 15.6, r: 885, y: 5 }, (g) => {
      const heart = Array.from({ length: 26 }, (_, i): Vec3 => {
        const a = (i / 26) * Math.PI * 2;
        return [16 * Math.sin(a) ** 3 * 0.9, 19 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.9, 0];
      });
      g.tube(heart, 1.6, { color: 0xff3a4a, light: 0xff2a40, power: 1.2, wash: 'even' }, { closed: true, sides: 6 });
    });
    k.blocks({ from: 13.4, to: 25, count: 16, r: [1100, 1500], height: [12, 34], width: [24, 40], colors: [0x6a6470, 0x5a5c70], windows: { color: 0xffd6a0, on: 0.4 } });
    jiufen(k);
    k.at({ bearing: 32.5, r: 955, y: 4, turn: -4, scale: 1.12 }, teahouse);
    // 港內停泊的遊艇與漁船
    const hulls = [0xe8ecf4, 0x4a78b0, 0xe8ecf4, 0x3a8a70];
    for (let i = 0; i < 17; i++) k.at({ bearing: -27 + i * 2.7, r: 700 + (i % 3) * 58, turn: (i % 2 ? 0 : 180) + (k.random() - 0.5) * 40 }, (g) => boat(g, 30 + k.random() * 12, hulls[i % 4]!, i % 5 === 2));
    // 淡海新市鎮的高樓
    k.blocks({ from: -128, to: -78, count: 44, r: [900, 1250], height: [60, 170], width: [24, 36], bias: 1.1, colors: [0x6a6878, 0x5a5c70, 0x7a7078], windows: { color: 0xffd6a0, on: 0.4, size: [5, 5] }, beacon: true });
    k.blocks({ from: 84, to: 235, count: 75, height: [16, 60], colors: [0x5a5560, 0x4b5068, 0x62585a] });
    k.hills({ from: 95, to: 270, r: 1900, height: 300, seed: 12, color: 0x24335a, lights: 90 }); // 大屯山
    k.trees({ from: 12, to: 280, count: 100, clear: [[13, 40]] });
    k.trees({ from: 13, to: 26, count: 9, kind: 'palm', r: [885, 910], size: [16, 22], light: 0xffc080, power: 0.3 });
    k.quay({ from: 14, to: 285 });
  },
});
