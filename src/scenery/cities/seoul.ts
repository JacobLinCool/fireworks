import * as THREE from 'three';
import { city, shoreline, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** N 首爾塔：山頂平臺、細長的塔柱、桶形展望層，以及紅白相間的天線 */
function seoulTower(g: Pen) {
  const shaft: Look = { color: 0xf2f4f6, light: 0x5fd0ff, power: 0.62 };
  const pod: Look = { color: 0xb8c0ca, light: 0x9fd8ff, power: 0.42, wash: 'even' };
  const glass: Look = { color: 0x38465c, light: 0xffe6b0, power: 0.85, wash: 'even' };
  // 塔腳的大樓與露臺
  g.box([62, 13, 40], [0, 0, 0], { color: 0x9aa0a8, light: 0xffd9a0, power: 0.4, windows: { on: 0.9, size: [5, 5.4], power: 0.7 } });
  g.box([68, 1.6, 46], [0, 13, 0], { color: 0xc8ccd0, light: 0xffe0b0, power: 0.5, wash: 'even' });
  g.cylinder(17, 14, 6, [0, 14.6, 0], { color: 0x7ab8a0, light: 0x9fe8d0, power: 0.4 }, 20);
  g.cylinder(5.6, 4.9, 82, [0, 20, 0], shaft, 20);
  // 塔柱下段的兩圈平臺
  for (const [y, r] of [[36, 8.6], [43, 9.4]] as const) {
    g.cylinder(r * 0.75, r, 2.2, [0, y, 0], pod, 18);
    g.cylinder(r, r, 0.9, [0, y + 2.2, 0], pod, 18);
    g.lamps(Array.from({ length: 8 }, (_, i): Vec3 => [Math.cos(i * 0.785) * r, y + 3.6, Math.sin(i * 0.785) * r]), 0xbfeaff, 1.4);
  }
  // 展望層：下窄上寬的底、三圈窗帶，往上再內縮
  g.lathe([[5, 98], [9, 101], [14, 105], [14.4, 107]], [0, 0, 0], { ...pod, light: 0x6fd0ff, power: 0.8 }, 28);
  let y = 107;
  for (const [r, h] of [[14.4, 4], [14.8, 4], [14.8, 4], [14.2, 3.6]] as const) {
    g.cylinder(r - 0.6, r - 0.6, h, [0, y, 0], glass, 28);
    g.cylinder(r + 0.4, r + 0.4, 1.5, [0, y + h - 1.5, 0], pod, 28);
    y += h;
  }
  g.cylinder(11.6, 11.2, 4.6, [0, y, 0], glass, 24);
  g.cylinder(12.4, 12.4, 1.2, [0, y + 4.6, 0], pod, 24);
  g.cylinder(8.6, 7.4, 5, [0, y + 5.8, 0], pod, 20);
  y += 10.8;
  // 天線：格子段紅白相間，越往上越細
  const parts = [[4.6, 3.6, 18, 0], [3.4, 2.7, 13, 1], [2.6, 2.2, 13, 0], [2.1, 1.7, 12, 1], [1.5, 1.2, 12, 0], [1.1, 0.8, 13, 1], [0.7, 0.4, 13, 0]] as const;
  for (const [a, b, h, white] of parts) {
    const look: Look = white ? { color: 0xf6f2ec, light: 0xfff0e0, power: 0.7, wash: 'even' } : { color: 0xd8402c, light: 0xff5a3c, power: 0.8, wash: 'even' };
    if (a > 2) {
      g.cylinder(a * 0.42, b * 0.42, h, [0, y, 0], look, 6);
      for (const turn of [0, 90, 180, 270])
        g.in({ turn, at: [0, y, 0] }, (s) => {
          s.truss([[-a, 0, a], [-b, h, b]], [[a, 0, a], [b, h, b]], Math.round(h / 4.5), 0.42, look);
        });
    } else g.cylinder(a, b, h, [0, y, 0], look, 8);
    g.cylinder(b * 1.5, b * 1.5, 0.8, [0, y + h - 0.4, 0], pod, 10);
    y += h;
  }
  g.lamps([[0, y + 1, 0]], 0xff3b2a, 7, true);
  g.lamps([[0, 154, 5]], 0xff3b2a, 5, true);
  // 旁邊較矮的紅白電波塔
  g.in({ at: [-62, -4, -6] }, (s) => {
    for (const turn of [0, 90, 180, 270]) s.in({ turn }, (t) => {
      t.truss([[-8, 0, 8], [-2.6, 34, 2.6]], [[8, 0, 8], [2.6, 34, 2.6]], 5, 0.7, { color: 0xe05a30, light: 0xff6a3a, power: 0.55, wash: 'even' });
      t.truss([[-2.6, 34, 2.6], [-1, 92, 1]], [[2.6, 34, 2.6], [1, 92, 1]], 9, 0.5, { color: 0xf0d8c8, light: 0xffb090, power: 0.5, wash: 'even' });
    });
    s.lamps([[0, 94, 0]], 0xff3b2a, 5, true);
  });
}

/** 用一片片平面圍成的旋轉體。帷幕牆的窗戶只有在平面上才看得清楚 */
function facets(g: Pen, profile: Point[], at: Vec3, look: Look, sides: number) {
  const s = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides).toNonIndexed();
  s.computeVertexNormals();
  g.mesh(s, look, at);
}

/** 樂天世界塔：修長、略微鼓起再收尖的塔身，正面有一道縫，塔頂裂開成兩片 */
function lotteTower(g: Pen) {
  const h = 392;
  const r = (t: number) => 33 * (1 - 0.72 * t ** 2.1) + 2.4 * Math.sin(t * Math.PI);
  const glass: Look = { color: 0x7f9cbc, light: 0x9cc8f4, power: 0.2, wash: 'even', windows: { color: 0xf6f0e4, on: 0.42, size: [3.6, 4.2], power: 0.5 } };
  facets(g, Array.from({ length: 13 }, (_, i): Point => [r((i / 12) * 0.9), (i / 12) * 0.9 * h]), [0, 0, 0], glass, 18);
  // 垂直的收邊線條
  const rib: Look = { color: 0xe8f0fa, light: 0xcfe6ff, power: 0.5, wash: 'even' };
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283;
    g.tube(Array.from({ length: 10 }, (_, k): Vec3 => { const t = (k / 9) * 0.9; return [Math.sin(a) * (r(t) + 0.4), t * h, Math.cos(a) * (r(t) + 0.4)]; }), 0.55, rib, { sides: 3 });
  }
  // 塔冠：兩片弧形外殼，中間留縫，透出燈光
  g.cylinder(r(0.9) - 2.5, 4.5, h * 0.085, [0, h * 0.9, 0], { color: 0xfff4e0, light: 0xfff0d0, power: 1.15, wash: 'even' }, 20);
  const pos: number[] = [];
  for (const side of [0, Math.PI])
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 5; j++) {
        const p = (u: number, v: number): Vec3 => {
          const a = side + 0.3 + (u / 10) * (Math.PI - 0.6);
          const t = 0.9 + (v / 5) * 0.1;
          const q = r(t) * (1 - (v / 5) ** 3 * 0.25);
          return [Math.sin(a) * q, t * h, Math.cos(a) * q];
        };
        const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)];
        pos.push(...a, ...b, ...c, ...c, ...b, ...d);
      }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xc8dcf0, light: 0xbfe0ff, power: 0.6, wash: 'even' });
  // 裙樓
  g.box([128, 34, 60], [34, 0, 0], { color: 0x8c98a8, light: 0xffe0b8, power: 0.24, windows: { on: 0.7, size: [6, 6], power: 0.6 } });
  g.lamps([[-6, h + 3, 0], [6, h + 3, 0]], 0xff3b2a, 6, true);
}

/** 光化門：花崗石城臺、三個拱門，上面兩層深色瓦頂的門樓，兩邊接著宮牆 */
function gwanghwamun(g: Pen) {
  const stone: Look = { color: 0xe0d6c2, light: 0xffe0b0, power: 0.46 };
  const tile: Look = { color: 0x3a4048, light: 0xd0e0f0, power: 0.055, wash: 'even' };
  const plaster: Look = { color: 0xf0ece0, light: 0xfff0d0, power: 0.32, wash: 'even' };
  const green: Look = { color: 0x4f9a80, light: 0xa8f0c8, power: 0.36, wash: 'even' };
  const red: Look = { color: 0x9c3a28, light: 0xff8a50, power: 0.55 };
  g.arcade(134, 40, 44, 3, [0, 0, 0], stone, { open: 0.38, rise: 0.74 });
  for (const x of [-44.6, 0, 44.6]) g.box([19, 30, 1.5], [x, 0, -14], { color: 0x6a3a26, light: 0xffa858, power: 0.34 });
  for (const y of [9.6, 19.4, 29.2]) for (const x of [-67 + 7, -22.3, 22.3, 60]) g.box([x < -50 || x > 50 ? 13 : 24, 0.5, 0.6], [x, y, 22.1], { ...stone, power: 0.16 });
  g.box([137, 1.8, 47], [0, 38.6, 0], stone);
  // 女牆：深色磚面上一格格白色花紋
  g.box([134, 6.5, 2], [0, 40.4, 21.6], { color: 0x5a4c44, light: 0xffc890, power: 0.3 });
  for (let i = 0; i < 17; i++) g.box([4.2, 3.2, 0.6], [-64 + i * 8, 42, 22.8], plaster);
  const hall = (w: number, d: number, h: number, y: number) => {
    g.box([w, h, d], [0, y, 0], { color: 0x3f6a58, light: 0xffb870, power: 0.32, windows: { color: 0xffce88, on: 0.95, size: [4.6, h * 1.02], power: 0.55 } });
    for (let i = 0; i <= 5; i++) for (const z of [-d / 2 - 1.2, d / 2 + 1.2]) g.cylinder(1.3, 1.3, h, [(i / 5 - 0.5) * (w + 2), y, z], red, 8);
    g.box([w + 5, 3, d + 5], [0, y + h - 2.6, 0], green);
    for (let i = 0; i < 22; i++) g.box([1.5, 2.6, 2.6], [(i / 21 - 0.5) * (w + 6), y + h + 0.2, d / 2 + 4], { ...green, power: 0.6 });
  };
  const roof = (w: number, h: number, d: number, y: number, ridge: number) => {
    g.eaves(w, h * 0.4, d, [0, y - 0.6, 0], { color: 0x2f6654, light: 0xe0d090, power: 0.2, wash: 'even' }, { ridge, lift: 7 });
    g.eaves(w, h, d, [0, y + 0.9, 0], tile, { ridge, lift: 7, curve: 1.2 });
    // 屋簷角往上翹的垂脊，抹上白灰
    for (const x of [-1, 1]) g.tube([[x * w * 0.495, y + 8.6, d * 0.49], [x * w * (0.25 + ridge * 0.25), y + 1.6 + h * 0.44, d * 0.25], [x * w * ridge * 0.5, y + 1.6 + h, 0]], 0.9, { ...plaster, power: 0.34 }, { smooth: true, sides: 5, segments: 8 });
  };
  hall(104, 28, 14, 41);
  roof(150, 22, 62, 55.5, 0.7);
  g.box([100, 16, 25], [0, 60, 0], { color: 0x3f6a58, light: 0xffb870, power: 0.3 });
  hall(98, 24, 10.5, 67);
  roof(142, 30, 56, 78, 0.68);
  g.box([97, 2.6, 2.4], [0, 108.4, 0], plaster);
  for (const x of [-48, 48]) g.box([3, 6, 3], [x, 108, 0], plaster);
  g.box([17, 6.4, 1.4], [0, 71, 18.6], { color: 0x201814, light: 0xffc860, power: 0.35, wash: 'even' });
  // 宮牆
  for (const s of [-1, 1]) {
    g.box([92, 22, 9], [s * 113, 0, 0], { ...stone, power: 0.32 });
    g.gable(94, 6, 15, [s * 113, 22, 0], tile);
  }
}

/** 漢江上的橋：低平的橋面，側邊噴出彩虹色的水柱 */
function fountainBridge(g: Pen) {
  const deck: Look = { color: 0x8a92a0, light: 0xffd9a0, power: 0.34, wash: 'even' };
  const half = 330;
  g.box([half * 2, 3, 20], [0, 19, 0], deck);
  g.box([half * 2, 1.2, 1], [0, 22, 10], { color: 0xd8e0ea, light: 0xbfe0ff, power: 0.6, wash: 'even' });
  for (let i = 0; i <= 14; i++) g.box([6, 21, 15], [-half + 12 + i * ((half * 2 - 24) / 14), -2, 0], { color: 0x9a9a9a, light: 0xb0c8ff, power: 0.34 });
  g.string([-half, 28, -8], [half, 28, -8], 44, 0xffc27a, 3.2);
  g.string([-half, 23.6, 6], [half, 23.6, 6], 70, 0xfff0d8, 1.9);
  g.string([-half, 23.6, -4], [half, 23.6, -4], 60, 0xff4a38, 1.6);
  // 水柱：從橋側往外拋、落到水面
  const n = 128;
  const color = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const hue = (u * 1.7) % 1;
    const x = (u - 0.5) * (half * 2 - 40);
    const reach = 24 + 5 * Math.sin(i * 0.5);
    const light = color.setHSL(hue, 1, 0.52).getHex();
    const at = (t: number): Vec3 => [x, 19 + 7 * t - 25 * t * t, 11 + reach * t];
    const pos: number[] = [];
    const w = 1.6;
    for (let j = 0; j < 5; j++) {
      const [a, b] = [at(j / 5), at((j + 1) / 5)];
      const [c, d] = [w * (0.35 + j * 0.13), w * (0.48 + j * 0.13)];
      pos.push(a[0] - c, a[1], a[2], a[0] + c, a[1], a[2], b[0] - d, b[1], b[2], b[0] - d, b[1], b[2], a[0] + c, a[1], a[2], b[0] + d, b[1], b[2]);
    }
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xffffff, light, power: 0.85, wash: 'down' });
  }
}

/** 板式公寓：一整排同樣高度的長條樓，是首爾最常見的街景 */
function apartments(g: Pen, w: number, h: number) {
  const wall: Look = { color: 0xb8bcc4, light: 0xffe0c0, power: 0.07, windows: { color: 0xffe6bc, on: 0.5, size: [4.4, 4.2], power: 0.6 } };
  g.box([w, h, 15], [0, 0, 0], wall);
  g.box([2.2, h + 3, 16], [-w / 2, 0, 0], { color: 0xd8dce2, light: 0xffe0c0, power: 0.12 });
  g.box([2.2, h + 3, 16], [w / 2, 0, 0], { color: 0xd8dce2, light: 0xffe0c0, power: 0.12 });
  for (const x of [-w / 4, w / 4]) g.box([7, 6, 9], [x, h, 0], { color: 0xb8bcc4 });
}

const namsan: Point[] = [[-24, 0], [-19, 34], [-14, 66], [-9.5, 98], [-6, 114], [-2, 114], [2, 102], [6, 94], [10, 66], [14, 32], [18, 0]];
const crest = (b: number) => {
  const i = Math.max(1, namsan.findIndex((p) => p[0] >= b));
  const [p, q] = [namsan[i - 1]!, namsan[i]!];
  return p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
};
/** 南山坡面的高度，t 是從山腳到山頂的比例 */
const slope = (b: number, t: number) => crest(b) * (t < 0.45 ? (0.528 * t) / 0.45 : 0.528 + (0.472 * (t - 0.45)) / 0.55);
/** 漢江在右側往遠處延伸 */
const river = (b: number) => (b > 16 && b < 66 ? 1060 : shoreline(b));

export default city({
  sky: { horizon: 0x28396c },
  echo: 'mountains',
  build(k) {
    k.land({ r: river, color: 0x2a2f3e });
    const rand = k.random;
    // 北漢山：花崗岩的尖峰
    k.hills({ r: 2250, ridge: [[-100, 150], [-80, 230], [-66, 330], [-58, 300], [-51, 470], [-48.5, 560], [-46, 480], [-43.5, 590], [-41, 610], [-38, 450], [-33, 420], [-28, 300], [-18, 260], [-8, 330], [2, 240], [16, 300], [30, 210], [44, 280], [60, 330], [80, 210], [100, 180]], rough: 0.05, seed: 19, color: 0x2a3866 });
    k.hills({ from: -72, to: -14, r: 1500, height: 260, seed: 33, color: 0x22315a, lights: 60 });
    k.hills({ from: 100, to: 260, r: 1700, height: 260, seed: 7, color: 0x22315a, lights: 80 });
    // 南山與山頂的塔，山坡上有沿著城牆往上的燈
    k.hills({ r: 885, depth: 250, ridge: namsan, rough: 0, color: 0x22362f });
    k.at({ bearing: -4, r: 1110, y: 108, scale: 1.38 }, seoulTower);
    for (let i = 0; i < 260; i++) {
      const b = -22 + rand() * 38;
      const t = 0.05 + rand() * 0.93;
      if (Math.abs(b + 4) < 2 && t > 0.8) continue;
      k.trees({ from: b, to: b, count: 1, r: [885 + 250 * t, 885 + 250 * t], y: slope(b, t) - 2, size: [13, 22], color: [0x2c4a3a, 0x27433a, 0x3a5038][i % 3]!, light: 0xffc070, power: t < 0.3 ? 0.06 : 0.02 });
    }
    const wall: Vec3[] = [];
    for (let i = 0; i < 34; i++) {
      const t = i / 33;
      const b = 13.5 - 15.5 * t + Math.sin(t * 9) * 1.2;
      const r = 900 + 215 * t;
      const y = slope(b, (r - 885) / 250) + 12;
      wall.push([Math.sin(b * 0.0174533) * r, y, -Math.cos(b * 0.0174533) * r]);
    }
    k.lamps(wall, 0xffb858, 3.4);
    // 纜車線
    k.string([Math.sin(-0.3) * 905, 34, -Math.cos(-0.3) * 905], [Math.sin(-0.105) * 1085, 122, -Math.cos(-0.105) * 1085], 22, 0xbfe4ff, 2.4, 5);
    k.at({ bearing: -34, r: 975, y: 5, scale: 1.42 }, gwanghwamun);
    k.at({ bearing: 27, r: 1160, y: 5 }, lotteTower);
    k.at({ bearing: 42, r: 945, turn: 6 }, (g) => g.in({ scale: [1, 1.75, 1.35] }, fountainBridge));
    // 江邊整排的公寓、江南的高樓
    for (let i = 0; i < 30; i++) {
      const b = [31 + rand() * 34, 66 + rand() * 30, -72 - rand() * 28][i % 3]!;
      const at = river(b) + 24 + (i % 4) * 46;
      const group = 42 + (Math.floor(b / 6) % 3) * 12;
      k.at({ bearing: b, r: at, y: 5, turn: (Math.floor(b / 6) % 2) * 30 - 15 }, (g) => apartments(g, 52 + rand() * 24, group + rand() * 8));
    }
    const clear: Point[] = [[-46, -22], [-23, 17], [23, 32]];
    k.blocks({ from: 16, to: 66, count: 42, r: [1200, 1420], height: [60, 210], bias: 1.6, width: [26, 44], clear: [[24, 30]], windows: { color: 0xe8efff, on: 0.45, power: 0.6 }, beacon: true });
    k.blocks({ from: 66, to: 100, count: 30, r: [1010, 1250], height: [40, 140], beacon: true });
    k.blocks({ from: -100, to: -46, count: 48, r: [905, 1180], height: [24, 120], bias: 2.2, clear, beacon: true });
    k.blocks({ from: -46, to: -22, count: 26, r: [1130, 1300], height: [40, 120], bias: 2, beacon: true });
    k.blocks({ from: 100, to: 260, count: 80, height: [18, 80], beacon: true });
    // 南山腳下的紅磚住宅，沿著山坡往上
    for (let i = 0; i < 64; i++) {
      const b = i % 2 ? -21 + rand() * 9 : 6 + rand() * 9;
      const t = 0.06 + rand() * 0.34;
      const w = 13 + rand() * 9;
      k.at({ bearing: b, r: 885 + 250 * t, y: slope(b, t) - 4, turn: rand() * 40 - 20 }, (g) => {
        const h = 15 + rand() * 9;
        g.box([w, h, w * 0.8], [0, 0, 0], { color: [0x9a5a44, 0xa87a5c, 0xb8a890][i % 3]!, light: 0xffb880, power: 0.2, windows: { on: 0.55, size: [4.4, 4.6], power: 0.8 } });
        g.box([w * 1.04, 1, w * 0.84], [0, h, 0], { color: 0x4a8a74, light: 0x9fe0c0, power: 0.1, wash: 'even' });
      });
    }
    k.trees({ from: -100, to: -24, count: 60, clear: [[-44, -24]] });
    k.trees({ from: 18, to: 100, count: 70, clear: [[16, 66]] });
    k.trees({ from: 100, to: 260, count: 80 });
    k.quay({ from: -100, to: 16 });
    k.quay({ from: 66, to: 260, step: 2.6 });
    k.quay({ from: 17, to: 65, r: 1060, step: 1.3 });
  },
});
