import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const TILE: Look = { color: 0x565c68, light: 0xffd8a8, power: 0.13, wash: 'even' };
const WOOD: Look = { color: 0x8a5a38, light: 0xffa850, power: 0.62 };
const UNDER: Look = { color: 0xa8703f, light: 0xffae58, power: 0.62, wash: 'even' };
const DARK: Look = { color: 0x4a3226, light: 0xffa050, power: 0.22 };
const PAPER: Look = { color: 0xe8d0a0, light: 0xffc070, power: 0.85, wash: 'even' };
const VERMILION: Look = { color: 0xe2502a, light: 0xff6a30, power: 0.62 };

/** 一層屋簷：四面斜坡往內凹、四角翹起，簷底的椽木由下往上照亮 */
function skirt(g: Pen, w: number, d: number, run: number, rise: number, at: Vec3, o: { roof?: Look; under?: Look; lift?: number; drop?: number } = {}) {
  const side = 8;
  const pos: number[] = [];
  const lift = o.lift ?? 2;
  const drop = o.drop ?? 1;
  const ring = (t: number, down = 0): Vec3[] => {
    const [x, z] = [w / 2 - run * t, d / 2 - run * t];
    const c = [[-x, z], [x, z], [x, -z], [-x, -z]] as const;
    return c.flatMap((p, i) => Array.from({ length: side }, (_, k): Vec3 => {
      const q = c[(i + 1) % 4]!;
      const s = k / side;
      return [p[0] + (q[0] - p[0]) * s, rise * t ** 1.35 + lift * (1 - t) ** 2 * Math.abs(s * 2 - 1) ** 2.6 - down, p[1] + (q[1] - p[1]) * s];
    }));
  };
  const band = (a: Vec3[], b: Vec3[]) => a.forEach((p, i) => {
    const k = (i + 1) % a.length;
    pos.push(...p, ...a[k]!, ...b[i]!, ...b[i]!, ...a[k]!, ...b[k]!);
  });
  const flush = (l: Look) => g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos.splice(0), 3)), l, at);
  for (const [a, b] of [[0, 0.33], [0.33, 0.66], [0.66, 1]] as const) band(ring(a), ring(b));
  band(ring(0, drop), ring(0));
  flush(o.roof ?? TILE);
  band(ring(0, drop), ring(0.85, rise * 0.8 + drop));
  flush(o.under ?? UNDER);
}

/** 五重塔：五層深長的屋簷，每層略微內縮，塔頂是九輪相輪 */
function pagoda(g: Pen) {
  const stone: Look = { color: 0x9a9284, light: 0xffd09a, power: 0.32 };
  g.box([21, 1.4, 21], [0, 0, 0], stone);
  g.box([17, 1.1, 17], [0, 1.4, 0], stone);
  for (let i = 0; i < 4; i++) g.box([4, 0.62, 1], [0, 1.9 - i * 0.62, 9 + i * 0.8], stone);
  let y = 2.5;
  for (let i = 0; i < 5; i++) {
    const body = 9.6 - i * 0.62;
    const eave = 20 - i * 0.95;
    const wall = i ? 3.1 : 4.7;
    // 牆、柱、門與直櫺窗
    g.box([body, wall + 1.6, body], [0, y, 0], { ...WOOD, power: 0.42 });
    for (const turn of [0, 90, 180, 270])
      g.in({ turn }, (s) => {
        for (const u of [-0.5, -0.17, 0.17, 0.5]) s.box([0.52, wall, 0.52], [u * body, y, body / 2], { ...WOOD, power: 0.85 });
        s.box([body * 0.26, wall * 0.74, 0.2], [0, y + 0.2, body / 2 + 0.05], DARK);
        for (const u of [-0.335, 0.335]) s.box([body * 0.24, wall * 0.42, 0.2], [u * body, y + wall * 0.26, body / 2 + 0.05], { color: 0xf0dcb8, light: 0xffc078, power: 0.6 });
        for (const u of [-0.38, -0.335, -0.29, 0.29, 0.335, 0.38]) s.box([0.12, wall * 0.42, 0.3], [u * body, y + wall * 0.26, body / 2 + 0.08], DARK);
        s.box([body + 0.7, 0.34, 0.5], [0, y + wall - 0.5, body / 2 + 0.1], WOOD);
        // 層層往外挑出的斗栱
        for (const u of [-0.5, -0.17, 0.17, 0.5]) for (let k = 0; k < 2; k++) s.box([0.9 + k * 0.5, 0.42, 0.9], [u * body * (1 + k * 0.08), y + wall + 0.1 + k * 0.7, body / 2 + 0.5 + k * 1.3], { ...UNDER, power: 0.85 });
        // 二樓以上的欄杆
        if (i) {
          for (const h of [0.35, 1]) s.box([body + 2.6, 0.16, 0.16], [0, y + h, body / 2 + 1.25], { ...WOOD, power: 0.8 });
          for (let k = 0; k <= 6; k++) s.box([0.15, 1.1, 0.15], [(k / 6 - 0.5) * (body + 2.6), y, body / 2 + 1.25], { ...WOOD, power: 0.8 });
        }
      });
    if (i) g.box([body + 2.8, 0.3, body + 2.8], [0, y - 0.25, 0], WOOD);
    y += wall + 1.75;
    const last = i === 4;
    skirt(g, eave, eave, last ? eave / 2 - 0.6 : (eave - body) / 2 + 0.7, last ? 5.4 : 2.05, [0, y, 0], { lift: 1.15, drop: 0.5 });
    // 四條垂脊與簷角的風鐸
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const e = eave / 2;
      const k = last ? 0.8 : e - (eave - body) / 2 - 0.7;
      const top = last ? 5.4 : 2.05;
      g.tube([[a * e, y + 1.3, b * e], [a * (e * 0.62 + k * 0.38), y + 0.35 + top * 0.27, b * (e * 0.62 + k * 0.38)], [a * k, y + top + 0.2, b * k]], 0.26, { ...TILE, power: 0.3 }, { sides: 4 });
      g.ball(0.26, [a * e, y - 0.1, b * e], { color: 0xffd070, light: 0xffc050, power: 1.1, wash: 'even' }, 5);
    }
    y += last ? 5.4 : 2.05;
  }
  // 相輪：露盤、九個圓環、水煙與寶珠
  const bronze: Look = { color: 0x9a8a60, light: 0xffcf80, power: 0.6, wash: 'even' };
  g.box([1.9, 1, 1.9], [0, y - 0.4, 0], bronze);
  g.dome(0.95, [0, y + 0.6, 0], bronze, 0.8, 10);
  g.cylinder(0.2, 0.14, 13.4, [0, y + 0.8, 0], bronze, 6);
  for (let i = 0; i < 9; i++) g.cylinder(0.98 - i * 0.055, 0.98 - i * 0.055, 0.42, [0, y + 2.1 + i * 0.92, 0], bronze, 12);
  for (const turn of [0, 90]) g.in({ at: [0, y + 10.7, 0], turn }, (s) => s.extrude([[0, 0], [0.75, 0.6], [0.5, 1.5], [0, 2.1], [-0.5, 1.5], [-0.75, 0.6]], 0.1, [0, 0, 0], bronze));
  g.ball(0.42, [0, y + 13.1, 0], bronze, 8);
  g.ball(0.32, [0, y + 14.1, 0], bronze, 8);
}

/** 清水寺本堂：檜皮大屋頂，舞臺由一排排高大木柱撐在山坡上 */
function kiyomizu(g: Pen) {
  const bark: Look = { color: 0x7a5a48, light: 0xffb878, power: 0.11, wash: 'even' };
  const post: Look = { color: 0x8a5c3a, light: 0xffa04a, power: 0.6 };
  // 懸造：五排直柱，中間穿過一層層橫木
  for (const z of [14, 24, 34]) for (let i = 0; i <= 10; i++) g.cylinder(0.95, 0.9, 46, [-50 + i * 10, 0, z], { ...post, power: 0.4 + z * 0.012 }, 6);
  for (let j = 1; j < 5; j++) {
    for (const z of [14, 24, 34.6]) g.box([106, 1.3, 1], [0, j * 9.4, z], post);
    for (let i = 0; i <= 10; i++) g.box([1, 1.3, 30], [-50 + i * 10, j * 9.4 - 1.4, 20], post);
  }
  // 舞臺與兩側的翼廊
  g.box([110, 2, 46], [0, 46, 14], { ...post, power: 0.6, wash: 'even' });
  for (const h of [2.2, 4.6]) g.box([110, 0.6, 0.6], [0, 48 + h, 36.6], { ...post, power: 0.9 });
  for (let i = 0; i <= 14; i++) g.box([0.6, 5.4, 0.6], [-55 + i * 7.86, 48, 36.6], { ...post, power: 0.9 });
  g.box([86, 14, 36], [0, 48, -10], { ...PAPER, power: 0.55 });
  for (let i = 0; i <= 9; i++) g.cylinder(0.9, 0.9, 15, [-45 + i * 10, 48, 11], post, 6);
  for (const x of [-38, 38]) for (const z of [18, 30]) for (const e of [-11, 0, 11]) g.cylinder(0.8, 0.8, 14, [x + e, 48, z], post, 6);
  // 大屋頂：先是一圈緩緩的屋簷，再往上是很高的四坡頂
  g.eaves(124, 36, 72, [0, 62, -10], bark, { ridge: 0.42, lift: 3, curve: 1.12 });
  skirt(g, 124, 72, 16, 5, [0, 61.6, -10], { roof: bark, lift: 3, drop: 1.4 });
  g.box([56, 2.6, 3.4], [0, 97, -10], { ...bark, power: 0.4 });
  for (const x of [-28, 28]) g.box([2, 5, 4.4], [x, 96.6, -10], { ...bark, power: 0.55 });
  // 往舞臺兩側伸出的翼廊，山牆朝前
  for (const x of [-38, 38]) {
    skirt(g, 38, 34, 10, 4.5, [x, 61, 22], { roof: bark, lift: 2.4, drop: 1.2 });
    g.in({ at: [x, 64.6, 16], turn: 90 }, (s) => s.gable(34, 12, 26, [0, 0, 0], bark));
    g.extrude([[-10, 0], [10, 0], [0, 9]], 0.8, [x, 65, 33.2], { color: 0xc09060, light: 0xffc078, power: 0.6 });
    for (const k of [-1, 1]) g.bar([x, 76.8, 33.6], [x + k * 13.4, 64.6, 33.6], 0.8, { ...bark, power: 0.6 }, 4);
  }
}

/** 一座鳥居：上緣微彎的笠木、貫，柱腳漆黑。寬度以柱距為 1 */
function torii(g: Pen, w: number, h: number, sides = 12) {
  const r = w * 0.075;
  for (const x of [-w / 2, w / 2]) {
    g.cylinder(r * 1.12, r, h * 0.94, [x, 0, 0], VERMILION, sides);
    g.cylinder(r * 1.5, r * 1.4, h * 0.13, [x, 0, 0], { color: 0x1c1818, light: 0xffa060, power: 0.1 }, sides);
  }
  const beam = (y: number, half: number, up: number, t: number): Point[] => {
    const xs = sides > 6 ? [-1, -0.6, -0.2, 0.2, 0.6, 1] : [-1, 0, 1];
    return [...xs.map((u): Point => [u * half, y + up * u * u]), ...xs.reverse().map((u): Point => [u * half * 1.02, y + t + up * u * u])];
  };
  g.extrude(beam(h * 0.93, w * 0.74, h * 0.045, h * 0.06), r * 2.4, [0, 0, 0], VERMILION);
  g.extrude(beam(h * 0.99, w * 0.79, h * 0.05, h * 0.035), r * 3.2, [0, 0, 0], { color: 0x2a2020, light: 0xffa060, power: 0.16 });
  g.box([w * 1.24, h * 0.06, r * 1.3], [0, h * 0.72, 0], VERMILION);
  if (sides > 6) g.box([w * 0.1, h * 0.16, r * 1.5], [0, h * 0.775, 0], VERMILION);
}

/** 町家：低矮的木造連棟，正面是格子窗，一樓、二樓各有一道灰瓦屋簷 */
function machiya(g: Pen, w: number, tall: number, near: boolean) {
  const tone = [0x6a4630, 0x5a3c2a, 0x7a5a40, 0xa08a68][Math.floor(g.random() * 4)]!;
  const wall: Look = { color: tone, light: 0xffb064, power: 0.3 };
  g.box([w, tall, 20], [0, 0, 0], wall);
  g.box([w * 1.02, 1, 5], [0, tall * 0.5, 11.5], TILE);
  g.gable(w * 1.05, 7.5, 27, [0, tall, 0], TILE);
  g.box([w * 1.06, 1, 1.6], [0, tall + 7, 0], { ...TILE, power: 0.25 });
  const lit = g.random();
  g.box([w * 0.52, tall * 0.33, 0.6], [-w * 0.16, 1.4, 10.1], { ...PAPER, power: lit < 0.75 ? 0.75 : 0.16 });
  g.box([w * 0.2, tall * 0.4, 0.6], [w * 0.3, 0.4, 10.1], { color: 0x8a4a34, light: 0xff9a50, power: 0.5 });
  g.box([w * 0.76, tall * 0.2, 0.6], [0, tall * 0.62, 10.1], { ...PAPER, power: lit > 0.4 ? 0.6 : 0.14 });
  // 格子窗的木條只畫在第一排看得清楚的房子
  if (near)
    for (let i = 0; i < 7; i++) {
      const bar = (x: number, h: number, y: number) => g.mesh(new THREE.PlaneGeometry(0.7, h), DARK, [x, y + h / 2, 10.7]);
      bar(-w * 0.4 + i * w * 0.08, tall * 0.33, 1.4);
      bar((i / 6 - 0.5) * w * 0.72, tall * 0.2, tall * 0.62);
    }
  if (g.random() < 0.45) g.lamps([[w * 0.42, tall * 0.42, 13]], 0xff6a38, 2.6);
}

export default city({
  sky: { horizon: 0x26386a },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x2c2f38 });
    const rand = k.random;
    // 東山連峰。右側是如意嶽，坡面上點著「大」字
    k.hills({ r: 2100, height: 330, seed: 23, color: 0x22315a });
    k.hills({ from: -100, to: 100, r: 1480, height: 190, seed: 41, color: 0x20304a });
    const crest = 430;
    k.hills({ r: 1360, depth: 420, ridge: [[2, 0], [7, 150], [11, 290], [15.5, crest], [19.5, crest], [24, 320], [30, 210], [38, 150], [47, 0]], rough: 0, color: 0x22343e });
    const fire = (b: number, t: number): Vec3 => {
      const r = 1360 + 420 * t - 7;
      const y = crest * (0.528 + (0.472 * (t - 0.45)) / 0.55) + 5;
      return [Math.sin((b * Math.PI) / 180) * r, y, -Math.cos((b * Math.PI) / 180) * r];
    };
    const strokes: Point[][] = [
      [[14.6, 0.745], [20.6, 0.79]],
      [[18.1, 0.93], [17.4, 0.79], [16.2, 0.645], [13.7, 0.5]],
      [[17.4, 0.77], [18.7, 0.65], [20.1, 0.55], [22.1, 0.5]],
    ];
    for (const line of strokes)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!];
        const n = Math.max(3, Math.round(Math.hypot((b[0] - a[0]) * 26, (b[1] - a[1]) * 420) / 12));
        k.lamps(Array.from({ length: n }, (_, j) => fire(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n)), 0xff8a28, 7);
      }
    // 西邊山上的鳥居形送火
    const west: Point[] = [];
    for (let u = -3; u <= 3; u += 0.5) west.push([u, 1], [u * 0.8, 0.72]);
    for (let v = 0; v < 1; v += 0.12) west.push([-1.9, v], [1.9, v]);
    k.hills({ r: 1500, depth: 300, ridge: [[-78, 0], [-70, 150], [-62, 250], [-55, 235], [-46, 130], [-38, 0]], rough: 0.02, color: 0x21323e });
    k.at({ bearing: -61, r: 1560, y: 92 }, (g) => g.lamps(west.map(([x, y]): Vec3 => [x * 19, y * 86, -y * 60]), 0xff8a28, 6.5));

    k.at({ bearing: -3, r: 985, y: 14, turn: 16, scale: 6.3 }, pagoda);
    // 清水寺立在樹木茂密的山坡上
    k.hills({ r: 880, depth: 190, ridge: [[20, 0], [24, 34], [28, 62], [34, 74], [40, 66], [46, 30], [50, 0]], rough: 0.04, seed: 4, color: 0x24382e });
    k.at({ bearing: 33, r: 955, y: -10, turn: -8, scale: 1.8 }, kiyomizu);
    // 送火在八月，樹都是夏天的綠色
    const maple = { color: 0x4a7a40, light: 0xe8e080, power: 0.09 };
    k.trees({ from: 24, to: 43, count: 46, r: [880, 892], y: 4, size: [16, 38], ...maple });
    k.trees({ from: 25.5, to: 41, count: 44, r: [970, 984], y: 18, size: [24, 38], ...maple, power: 0.08 });
    k.trees({ from: 21, to: 48, count: 60, r: [975, 1050], y: 40, size: [16, 30], color: 0x2c4a34, clear: [[27, 39]] });
    // 稻荷山的千本鳥居：一座大鳥居，後面的隊列蜿蜒上山
    k.hills({ r: 900, depth: 230, ridge: [[-42, 0], [-36, 60], [-29, 128], [-23, 142], [-18, 96], [-13, 0]], rough: 0.02, seed: 13, color: 0x263a30 });
    k.at({ bearing: -24, r: 905, y: 5 }, (g) => torii(g, 62, 66));
    const road: Vec3[] = [[-23, 940, 24], [-20.2, 958, 38], [-20.5, 982, 54], [-24, 1000, 66], [-28.4, 1020, 78], [-29.6, 1046, 94], [-26.4, 1070, 108], [-23.4, 1090, 120]];
    const curve = new THREE.CatmullRomCurve3(road.map((p) => new THREE.Vector3(...p)));
    for (let i = 0; i < 50; i++) {
      const [p, q] = [curve.getPointAt(i / 49), curve.getPointAt(Math.min(1, i / 49 + 0.01))];
      const turn = (Math.atan2((q.x - p.x) * 17, q.y - p.y) * 180) / Math.PI;
      k.at({ bearing: p.x, r: p.y, y: p.z - 6, turn: -turn * 0.62 }, (g) => {
        torii(g, 19, 22, 4);
        if (i % 5 === 0) g.lamps([[0, 14, 1]], 0xffb060, 4);
      });
    }
    for (let i = 0; i < 90; i++) {
      const b = -39 + rand() * 24;
      const r = 925 + rand() * 190;
      if (road.some(([x, y]) => Math.abs(x - b) < 2.6 && Math.abs(y - r) < 26) || (r < 1000 && Math.abs(b + 22) < 5)) continue;
      const h = Math.max(0, 1 - Math.abs(b + 25) / 14) * 120;
      k.trees({ from: b, to: b, count: 1, r: [r, r], y: 2 + (h * (r - 900)) / 230, size: [15, 26], color: 0x2a4634, kind: rand() < 0.5 ? 'pine' : 'round' });
    }
    // 沿河的町家，全是兩層樓的灰瓦屋頂
    const row = (from: number, to: number, r: number, y: number) => {
      for (let b = from; b < to; ) {
        const w = 24 + rand() * 13;
        const step = ((w + 1.5) / r) * 57.3;
        k.at({ bearing: b + step / 2, r: r + rand() * 5, y, turn: (rand() - 0.5) * 3 }, (g) => machiya(g, w, 15 + rand() * 5, r < 910 && Math.abs(b) < 24));
        b += step;
      }
    };
    row(-19.4, -10.4, 900, 5);
    row(4.4, 20.6, 900, 5);
    row(-90, -40, 905, 5);
    row(50, 90, 905, 5);
    row(5.5, 19, 962, 20);
    row(-72, -46, 965, 18);
    k.blocks({ from: 95, to: 265, count: 80, height: [11, 24], width: [22, 40], roof: 'gable', roofColor: 0x4a505c, colors: [0x5a4030, 0x7a5a40, 0x8a7a64], windows: { on: 0.4, size: [5, 7], color: 0xffbe70 } });
    // 寺院的圍牆、松樹與河邊的柳樹
    k.at({ bearing: -3, r: 893, y: 5 }, (g) => {
      for (const x of [-74, 74]) {
        g.box([92, 9, 3], [x, 0, 0], { color: 0xe0c898, light: 0xffc884, power: 0.42 });
        g.gable(95, 3.6, 8, [x, 9, 0], TILE);
      }
    });
    k.at({ bearing: -3, r: 985 }, (g) => g.box([170, 14, 150], [0, 0, 0], { color: 0x8f877a, light: 0xffcf98, power: 0.26 }));
    k.trees({ from: -10, to: 4, count: 34, r: [905, 928], size: [15, 27], kind: 'pine', color: 0x2c5240, light: 0xffb070, power: 0.08, clear: [[-5, -1]] });
    k.trees({ from: -92, to: 92, count: 30, r: [878, 884], size: [9, 14], color: 0x3f6a48, light: 0xffd890, power: 0.1, clear: [[-28, -20], [-9, 3], [24, 43]] });
    k.trees({ from: 95, to: 265, count: 60, color: 0x243c34 });
    k.quay({ step: 2.2, color: 0xffb060, size: 2.6 });
  },
});
