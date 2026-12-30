import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const MARBLE: Look = { color: 0xeadcb8, light: 0xffd890, power: 0.6 };
const BRIGHT: Look = { color: 0xf6e8c8, light: 0xffe0a0, power: 0.78 };
const INNER: Look = { color: 0xd0b888, light: 0xffc06a, power: 0.5 };
const GROOVE: Look = { color: 0xb89c6c, light: 0xffb860, power: 0.28, wash: 'even' };

const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);

/** 石柱：有凹槽、往上收細。order 決定柱頭：doric 是圓盤與方板，corinthian 是高的葉飾柱頭 */
function column(g: Pen, r: number, h: number, at: Vec3, order: 'doric' | 'corinthian' = 'doric', look = MARBLE) {
  const n = 24;
  const ring = Array.from({ length: n }, (_, i): Point => { const a = (i / n) * Math.PI * 2; const k = i % 2 ? 0.88 : 1; return [Math.cos(a) * k, Math.sin(a) * k]; });
  const pos: number[] = [];
  const q = r * 0.8;
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % n]!];
    pos.push(a[0] * r, 0, a[1] * r, a[0] * q, h, a[1] * q, b[0] * r, 0, b[1] * r, b[0] * r, 0, b[1] * r, a[0] * q, h, a[1] * q, b[0] * q, h, b[1] * q);
  }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look, at);
  const [x, y, z] = at;
  if (order === 'doric') {
    g.cylinder(q * 0.98, r * 1.2, r * 0.5, [x, y + h, z], BRIGHT, 12);
    g.box([r * 2.5, r * 0.4, r * 2.5], [x, y + h + r * 0.5, z], BRIGHT);
  } else {
    g.lathe([[q, 0], [q * 1.1, r], [q * 1.55, r * 2.2]], [x, y + h, z], BRIGHT, 10);
    g.box([r * 2.7, r * 0.4, r * 2.7], [x, y + h + r * 2.2, z], BRIGHT);
    g.cylinder(r * 1.3, r * 1.15, r * 0.5, at, BRIGHT, 12);
  }
}

/** 一段額枋與三槽板。長度沿 x */
function entablature(g: Pen, from: number, to: number, y: number, z: number, step: number, cornice = true) {
  const w = to - from;
  const x = (from + to) / 2;
  g.box([w, 1.3, 1.8], [x, y, z], MARBLE);
  g.box([w, 1.4, 1.6], [x, y + 1.3, z], GROOVE);
  for (let p = from + step / 4; p < to; p += step / 2) g.box([0.95, 1.4, 0.35], [p, y + 1.3, z + 0.9], BRIGHT);
  if (cornice) g.box([w + 0.6, 0.6, 2.7], [x, y + 2.7, z + 0.2], BRIGHT);
}

/** 帕德嫩神廟：正面八柱、側面十七柱，山牆只剩兩角，南側中段缺了柱頂 */
function parthenon(g: Pen) {
  const s = 4.29;
  const h = 9.7;
  const [w, l] = [7 * s, 16 * s];
  // 三層台階
  for (const i of [0, 1, 2]) g.box([w + 5.6 - i * 1.4, 0.56, l + 5.6 - i * 1.4], [0, i * 0.56, -l / 2], { ...MARBLE, power: 0.5 - i * 0.08 });
  const floor = 1.68;
  const top = floor + h + 0.86;
  for (let i = 0; i < 8; i++) for (const z of [0, -l]) column(g, 0.98, h, [-w / 2 + i * s, floor, z]);
  for (let i = 1; i < 16; i++) {
    column(g, 0.98, h, [-w / 2, floor, -i * s]);
    // 南面中段在爆炸中倒塌，幾根柱子只剩半截
    const broken = i === 7 || i === 8;
    if (broken) column(g, 0.98, i === 7 ? 6 : 4.2, [w / 2, floor, -i * s]);
    else column(g, 0.98, h, [w / 2, floor, -i * s]);
  }
  entablature(g, -w / 2 - 1, w / 2 + 1, top, 0, s);
  g.in({ at: [0, 0, -l], turn: 180 }, (b) => entablature(b, -w / 2 - 1, w / 2 + 1, top, 0, s));
  g.in({ at: [w / 2, 0, 0], turn: 90 }, (e) => {
    entablature(e, -1, 6.35 * s, top, 0, s);
    entablature(e, 8.65 * s, l + 1, top, 0, s);
  });
  g.in({ at: [-w / 2, 0, 0], turn: -90 }, (e) => {
    entablature(e, -l - 1, -10.6 * s, top, 0, s);
    entablature(e, -9.4 * s, 1, top, 0, s, false);
  });
  // 正面的山牆：左右兩角與殘缺的中段
  const base = top + 3.3;
  const slope = (x: number) => 4.4 * (1 - Math.abs(x) / (w / 2 + 1.4));
  const face = (points: Point[], z: number, look: Look) => g.extrude(points.map(([x, y]) => [x, base + y] as const), 1.5, [0, 0, z], look);
  face([[-w / 2 - 1.4, 0], [-3.2, 0], [-3.4, slope(3.4)], [-5, slope(5) - 0.6], [-6.4, slope(6.4)], [-8.6, slope(8.6)], [-9.8, slope(9.8) - 0.5]], 0, MARBLE);
  face([[-3.2, 0], [5.4, 0], [5.2, 1.5], [3.6, 1.2], [2.2, 2.4], [0.6, 1.9], [-1.6, 3], [-3.3, 2.6]], 0, { ...MARBLE, power: 0.44 });
  face([[5.4, 0], [w / 2 + 1.4, 0], [9.6, slope(9.6)], [8.4, slope(8.4) - 0.3], [7, slope(7)], [5.8, 1.9]], 0, MARBLE);
  for (const [a, b] of [[-w / 2 - 1.4, -3.4], [7, w / 2 + 1.4]] as const) g.bar([a, base + slope(a) + 0.2, 0.3], [b, base + slope(b) + 0.2, 0.3], 0.5, BRIGHT);
  // 山牆裡殘存的雕像
  for (const [x, k] of [[-10.6, 0.7], [-8.4, 1], [10.8, 0.8]] as const) g.in({ at: [x, base, 1.1], scale: k }, (f) => { f.lathe([[0.6, 0], [0.5, 1], [0.25, 1.7]], [0, 0, 0], BRIGHT, 6); f.ball(0.3, [0, 1.9, 0], BRIGHT, 5); });
  g.extrude([[-w / 2 - 1.4, 0], [-4, 0], [-5.4, slope(5.4)], [-9, slope(9)]], 1.5, [0, base, -l], MARBLE);
  // 內殿：前後各六柱，牆體由內部的燈照亮
  for (let i = 0; i < 6; i++) for (const z of [-4.8, -l + 4.8]) column(g, 0.82, h - 0.7, [-10.4 + i * 4.16, floor + 0.7, z]);
  g.box([24, 1.7, 1.6], [0, floor + h + 0.6, -4.8], MARBLE);
  g.box([24, 1.7, 1.6], [0, floor + h + 0.6, -l + 4.8], MARBLE);
  for (const [x, z, d, y] of [[-10.2, -20, 22, 9.6], [10.2, -17, 16, 9], [-10.2, -54, 14, 7.4], [10.2, -56, 12, 8.6]] as const) g.box([1.3, y, d], [x, floor, z], INNER);
  g.box([7.6, 9.4, 1.3], [-6.4, floor, -9.4], INNER);
  g.box([7.6, 9.4, 1.3], [6.4, floor, -9.4], INNER);
  g.lamps([[-5, 3, -4], [5, 3, -4], [0, 3, -30], [0, 3, -48], [6, 3, -40]], 0xffc070, 4);
}

/** 伊瑞克提翁：石牆神殿，南側是六尊女像柱撐起的門廊 */
function erechtheion(g: Pen) {
  g.box([26, 1.4, 15], [0, 0, 0], { ...MARBLE, power: 0.4 });
  g.box([22, 8.4, 10.6], [0, 1.4, 0], INNER);
  g.box([22.8, 1.6, 11.6], [0, 9.8, 0], MARBLE);
  g.box([23.4, 0.5, 12.4], [0, 11.4, 0], BRIGHT);
  g.extrude([[-6.4, 0], [6.4, 0], [1.6, 2.3], [-1, 1.6], [-3.6, 1.4]], 1, [0, 11.9, 0], MARBLE);
  for (let i = 0; i < 4; i++) column(g, 0.42, 6.4, [-11.4, 3, -4 + i * 2.7], 'corinthian');
  for (let i = 0; i < 6; i++) column(g, 0.42, 7.4, [12.6, 1.4, -5 + i * 2], 'corinthian');
  // 女像柱門廊
  g.in({ at: [-5.4, 0, 7.6] }, (p) => {
    p.box([6.6, 3.4, 4.6], [0, 0, 0], MARBLE);
    p.box([6, 3.9, 0.4], [0, 3.4, -2], { color: 0x6a5030, light: 0xffb060, power: 0.4, wash: 'even' });
    for (const [x, z] of [[-2.5, 1.7], [-0.85, 1.7], [0.85, 1.7], [2.5, 1.7], [-2.5, -0.2], [2.5, -0.2]] as const) {
      p.lathe([[0.46, 0], [0.38, 1.3], [0.32, 1.8], [0.4, 2.4], [0.14, 2.75]], [x, 3.4, z], BRIGHT, 8);
      p.ball(0.26, [x, 6.4, z], BRIGHT, 6);
      p.cylinder(0.26, 0.46, 0.5, [x, 6.6, z], BRIGHT, 8);
    }
    p.box([6.8, 1.1, 4.9], [0, 7.1, 0], MARBLE);
    p.box([7.2, 0.4, 5.3], [0, 8.2, 0], BRIGHT);
  });
  // 北側較低的門廊
  g.in({ at: [-13.6, 0, -4] }, (p) => {
    for (const x of [-3.4, 0]) for (const z of [-3, 3]) column(p, 0.44, 6, [x, 0, z], 'corinthian');
    p.box([8, 1.4, 8.4], [-1, 7.2, 0], MARBLE);
  });
}

/** 山門：六根多立克柱的正面，兩側突出翼樓 */
function propylaea(g: Pen) {
  for (let i = 0; i < 6; i++) g.box([44 - i * 1.2, 1.1, 13 - i * 1.4], [0, -6.6 + i * 1.1, 11], { ...MARBLE, power: 0.36 });
  for (let i = 0; i < 6; i++) column(g, 0.8, 8.2, [(i - 2.5) * 3.9 + (i > 2 ? 0.7 : -0.7), 0, 5]);
  for (const x of [-10.8, 10.8]) g.box([1.4, 9, 17], [x, 0, -4.6], INNER);
  g.box([20, 8.4, 1.2], [0, 0, -9], INNER);
  g.box([23, 2.3, 2], [0, 8.9, 5], MARBLE);
  g.box([24, 0.6, 3], [0, 11.2, 5], BRIGHT);
  g.extrude([[-11.6, 0], [-1, 0], [-3.4, 2.6], [-6, 2]], 1.2, [0, 11.8, 5], MARBLE);
  for (const s of [-1, 1]) {
    g.box([10, s < 0 ? 8.4 : 5.6, 11], [s * 17.6, 0, 8], INNER);
    for (const z of [6, 9, 12]) column(g, 0.55, 5.4, [s * 12.4, 0, z]);
    g.box([11.4, 1.5, 12.4], [s * 17.4, 6.2, 8], MARBLE);
  }
  // 勝利女神小神廟，立在突出的石台上
  g.in({ at: [27, -8, 13] }, (n) => {
    n.box([11, 8, 13], [0, 0, 0], MARBLE);
    n.box([5.4, 4.6, 5], [0, 8, -0.6], INNER);
    for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const z of [-3.6, 2.8]) column(n, 0.34, 3.7, [x, 8, z], 'corinthian');
    n.box([6.4, 1.3, 8.6], [0, 12.6, -0.4], MARBLE);
    n.box([7, 0.35, 9.2], [0, 13.9, -0.4], BRIGHT);
  });
}

/** 衛城的岩石高丘：下半是草坡，中間是陡峭岩壁，最上面圍著城牆 */
function rock(g: Pen, top: number) {
  const n = 64;
  const rand = g.random;
  const jag = Array.from({ length: n }, () => rand());
  const wob = (i: number) => jag[i % n]!;
  // 每一圈：[高度, 半徑比例, 凹凸幅度]
  const rings: [number, number, number][] = [[-3, 1.32, 0.06], [22, 1.17, 0.07], [38, 1.07, 0.05], [47, 1.01, 0.05], [66, 0.98, 0.045], [top - 13, 0.95, 0.03]];
  const at = (i: number, k: number): Vec3 => {
    const [y, f, j] = rings[k]!;
    const a = (i / n) * Math.PI * 2;
    const m = f + (wob(i + k * 7) - 0.5) * j * 2;
    return [Math.sin(a) * 262 * m, y + (k > 0 && k < 5 ? (wob(i * 3 + k) - 0.5) * 9 : 0), Math.cos(a) * 88 * m];
  };
  const build = (k: number, look: Look) => {
    const pos: number[] = [];
    for (let i = 0; i < n; i++) pos.push(...at(i, k), ...at(i + 1, k), ...at(i, k + 1), ...at(i, k + 1), ...at(i + 1, k), ...at(i + 1, k + 1));
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  };
  build(0, { color: 0x36452f, light: 0xd8c070, power: 0.03 });
  build(1, { color: 0x5a5a40, light: 0xe8b868, power: 0.12 });
  build(2, { color: 0x9a8464, light: 0xffb868, power: 0.3 });
  build(3, { color: 0xb49a74, light: 0xffbe70, power: 0.44 });
  build(4, { color: 0xb49a74, light: 0xffbe70, power: 0.34, wash: 'even' });
  // 城牆：折線狀的石牆，每隔一段有扶壁
  const wall: Look = { color: 0xd0b88c, light: 0xffc878, power: 0.5 };
  const rim = Array.from({ length: 28 }, (_, i): Point => { const a = (i / 28) * Math.PI * 2; const m = 0.95 + (wob(i * 5) - 0.5) * 0.05; return [Math.sin(a) * 262 * m, Math.cos(a) * 88 * m]; });
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length]!;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const turn = (-Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    g.in({ at: [(p[0] + q[0]) / 2, top - 20, (p[1] + q[1]) / 2], turn }, (w) => w.box([len + 1, 20 + wob(i) * 5, 4], [0, 0, 0], wall));
    g.in({ at: [p[0], top - 22, p[1]], turn }, (w) => w.box([4.4, 21, 7], [0, 0, 0], wall));
  });
  g.mesh(new THREE.CylinderGeometry(1, 1, 1, 28).scale(246, 1, 82), { color: 0xa89474, light: 0xffc070, power: 0.12, wash: 'even' }, [0, top - 1.5, 0]);
}

/** 山腳的羅馬劇場：高聳的拱窗石牆 */
function odeon(g: Pen) {
  const wall: Look = { color: 0xd6c4a2, light: 0xffcc8c, power: 0.4 };
  const glow: Look = { color: 0x8a6a40, light: 0xffb868, power: 0.34, wash: 'even' };
  panel(g, 84, 22, [0, 0, -2], glow);
  g.arcade(86, 14, 4, 9, [0, 0, 0], wall, { open: 0.56, rise: 0.8 });
  g.arcade(86, 11, 3.6, 11, [0, 14, 0], wall, { open: 0.5, rise: 0.8, base: 1.6 });
  g.arcade(26, 9, 3.4, 3, [-29, 25, 0], wall, { open: 0.5, rise: 0.8, base: 1 });
  g.arcade(17, 9, 3.4, 2, [33.5, 25, 0], wall, { open: 0.5, rise: 0.8, base: 1 });
  for (let i = 0; i < 6; i++) g.tube(Array.from({ length: 13 }, (_, k): Vec3 => { const a = (k / 12) * Math.PI; return [Math.cos(a) * (24 + i * 4), 6 + i * 3.4, -8 - Math.sin(a) * (14 + i * 4)]; }), 1.1, { ...glow, color: 0xb89468, power: 0.3 }, { sides: 3 });
}

/** 奧林匹亞宙斯神廟：十五根巨大的科林斯柱，十三根成群、兩根孤立 */
function zeus(g: Pen) {
  g.box([92, 1.2, 40], [0, 0, -8], { ...MARBLE, power: 0.22 });
  const spots: Point[] = [];
  for (let i = 0; i < 5; i++) spots.push([14 + i * 6, 0], [14 + i * 6, -6]);
  spots.push([38, -12], [32, -12], [38, -18], [-26, 0], [-14, 0]);
  for (const [x, z] of spots) column(g, 0.95, 14.4, [x, 1.2, z], 'corinthian');
  g.box([26.6, 1.7, 1.9], [26, 18, 0], BRIGHT);
  g.box([26.6, 1.7, 1.9], [26, 18, -6], BRIGHT);
  g.box([1.9, 1.7, 20], [38, 18, -9], BRIGHT);
  g.box([1.9, 1.7, 8], [14, 18, -3], BRIGHT);
  // 倒下的一根，鼓形石一節節攤在地上
  for (let i = 0; i < 9; i++) g.in({ at: [-3 + i * 1.7, 2.1, 5], tilt: 78 }, (s) => s.cylinder(0.95, 0.92, 1.3, [0, -0.6, 0], MARBLE, 10));
  g.lamps(spots.map(([x, z]): Vec3 => [x, 2, z + 2]), 0xffc878, 2);
}

/** 哈德良拱門 */
function hadrian(g: Pen) {
  g.arcade(13.5, 9.4, 2.6, 1, [0, 0, 0], MARBLE, { open: 0.48, rise: 0.88 });
  g.box([14.2, 0.9, 3.2], [0, 9.4, 0], BRIGHT);
  g.arcade(13.5, 6.2, 1.4, 3, [0, 10.3, 0], MARBLE, { open: 0.66, rise: 0.94 });
  for (const x of [-6.4, -2.2, 2.2, 6.4]) g.box([0.8, 6.2, 1.8], [x, 10.3, 0], BRIGHT);
  g.box([14.2, 0.8, 2.4], [0, 16.5, 0], BRIGHT);
  g.extrude([[-3, 0], [3, 0], [0, 1.6]], 1.4, [0, 17.3, 0], MARBLE);
}

/** 利卡維托斯山頂的白色小教堂與鐘塔 */
function chapel(g: Pen) {
  const white: Look = { color: 0xf8f4ea, light: 0xfff0d0, power: 0.7 };
  const tile: Look = { color: 0xb87850, light: 0xffb888, power: 0.4, wash: 'even' };
  // 光禿的岩頂，往下收進山坡
  g.cylinder(27, 15.5, 13, [-1, -12, 0], { color: 0x6e6856, light: 0xffc880, power: 0.2, wash: 'down' }, 9);
  g.box([28, 2.4, 14], [-1, 0, 0], { color: 0xd8ccb0, light: 0xffd8a0, power: 0.5 });
  g.box([17, 7, 9], [0, 2, 0], white);
  g.gable(17.6, 3, 10, [0, 9, 0], tile);
  g.cylinder(3.2, 3.2, 4.4, [2, 10, 0], white, 8);
  g.cylinder(3.7, 0, 2.4, [2, 14.4, 0], tile, 8);
  for (const x of [-5, 0, 5]) panel(g, 1.4, 3.4, [x, 4, 4.6], { color: 0x5a4020, light: 0xffb850, power: 0.8, wash: 'even' });
  g.box([4, 11, 4], [-11.6, 0, 2], white);
  g.arcade(4.4, 4.6, 3, 1, [-11.6, 11, 2], white, { open: 0.5, rise: 0.8 });
  g.cylinder(3, 0, 2.6, [-11.6, 15.6, 2], tile, 4);
  for (const [x, y] of [[2, 16.8], [-11.6, 18.2]] as const) { g.box([0.3, 2, 0.3], [x, y, x < 0 ? 2 : 0], white); g.box([1.2, 0.3, 0.3], [x, y + 1.2, x < 0 ? 2 : 0], white); }
}

/** 白色平頂房屋：層層疊疊，陽台外挑，屋頂有小水塔 */
function whiteHouses(k: Kit, from: number, to: number, r: readonly [number, number], count: number, high: readonly [number, number], clear: Point[] = []) {
  const rand = k.random;
  const paint = [0xf0ece2, 0xe4dccc, 0xf4efe6, 0xd8cdb8, 0xe8e4e0];
  for (let i = 0; i < count; i++) {
    const bearing = from + ((to - from) * (i + rand())) / count;
    if (clear.some(([a, b]) => bearing > a && bearing < b)) continue;
    const t = rand();
    const [w, d] = [18 + rand() * 18, 16 + rand() * 8];
    const h = high[0] + (high[1] - high[0]) * rand() ** 1.6;
    const floors = Math.max(1, Math.round(h / 6));
    k.at({ bearing, r: r[0] + (r[1] - r[0]) * t, y: 4 + t * 4, turn: (rand() - 0.5) * 40 }, (g) => {
      const look: Look = { color: paint[Math.floor(rand() * paint.length)]!, light: 0xffc47c, power: 0.24, windows: { color: 0xffc070, on: 0.34, size: [4.4, 5.6], power: 0.75 } };
      g.box([w, h, d], [0, 0, 0], look);
      if (r[0] < 1100) for (let f = 1; f < floors; f++) g.box([w * 0.94, 0.7, d + 3.4], [0, (h / floors) * f, 0], { color: 0xf4f0e8, light: 0xffd8a0, power: 0.12, wash: 'even' });
      g.box([w * 0.36, 3.4, d * 0.4], [w * 0.2, h, 0], { ...look, windows: undefined });
      if (rand() > 0.5) g.cylinder(1.3, 1.3, 2.4, [-w * 0.26, h, 0], { color: 0xc0c8d0 }, 6);
    });
  }
}

export default city({
  sky: { horizon: 0x2f3c68 },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x35322f });
    // 遠處環繞的伊米托斯山與帕尼薩山
    k.hills({ from: -110, to: 110, r: 2350, height: 380, seed: 23, color: 0x2a315a });
    k.hills({ from: 110, to: 250, r: 2350, height: 200, seed: 9, color: 0x2a315a });
    k.hills({ ridge: [[22, 0], [28, 88], [32, 176], [34.2, 242], [35.8, 267], [37.8, 267], [39.6, 238], [43, 150], [48, 92], [57, 0]], r: 1170, depth: 230, color: 0x2e3d31, rough: 0.05 });
    k.hills({ ridge: [[60, 0], [66, 52], [73, 78], [80, 66], [92, 0]], r: 985, depth: 150, color: 0x2f4032, rough: 0.05 });

    k.at({ bearing: 0, r: 1016, y: 4 }, (g) => {
      rock(g, 94);
      g.in({ at: [34, 93, -8], turn: -37, scale: 3.65 }, (s) => s.in({ at: [-4, 0, 26] }, parthenon));
      g.in({ at: [-108, 93, -12], turn: 16, scale: 2.4 }, erechtheion);
      g.in({ at: [-196, 93, 4], turn: -24, scale: 2.1 }, propylaea);
    });
    k.at({ bearing: -7.6, r: 906, y: 5, turn: 6 }, odeon);
    k.at({ bearing: 36.8, r: 1398, y: 262, scale: 2 }, chapel);
    // 上山的之字形步道
    k.at({ bearing: 36.8, r: 1290, y: 0 }, (g) => {
      const path: Point[] = [[70, 128], [-46, 146], [52, 166], [-30, 186], [30, 206], [-12, 222]];
      for (let i = 1; i < path.length; i++) g.string([path[i - 1]![0], path[i - 1]![1] + 6, 24 - i * 14], [path[i]![0], path[i]![1] + 6, 12 - i * 14], 8, 0xffc070, 3);
    });
    k.at({ bearing: -30, r: 960, y: 6, scale: 3.1 }, zeus);
    k.at({ bearing: -43.5, r: 925, y: 6, scale: 3, turn: 14 }, hadrian);
    // 菲洛帕波斯山上的紀念碑
    k.at({ bearing: 73.5, r: 1130, y: 76, scale: 2.2 }, (g) => {
      g.box([10, 5, 4], [0, 0, 0], MARBLE);
      for (const x of [-4.2, -1.4, 1.4, 4.2]) g.box([0.8, 6.4, 2], [x, 5, 0], BRIGHT);
      g.box([8, 6.4, 0.8], [-0.6, 5, -0.4], INNER);
      g.box([8, 1, 2.6], [-1, 11.4, 0], BRIGHT);
    });

    whiteHouses(k, -96, 96, [890, 940], 84, [11, 20], [[-15, 15], [-39, -21], [-46.5, -40.5]]);
    whiteHouses(k, -16, 16, [884, 896], 15, [9, 14], [[-11.5, -4]]);
    whiteHouses(k, -96, 58, [965, 1080], 74, [15, 30], [[-18.5, 18.5], [-39, -21]]);
    whiteHouses(k, -96, 40, [1130, 1300], 84, [20, 42], [[-16, 16]]);
    whiteHouses(k, 95, 265, [1145, 1240], 66, [12, 28]);
    // 橄欖樹、松樹與筆直的絲柏
    k.trees({ from: -15.5, to: 15.5, count: 80, r: [898, 932], y: 10, size: [10, 17], color: 0x3a4a30, light: 0xe8c878, power: 0.07, clear: [[-11, -4.2]] });
    k.trees({ from: -18, to: 18, count: 34, r: [892, 925], y: 8, size: [16, 26], kind: 'cypress', color: 0x26382c, light: 0xe8c878, power: 0.06, clear: [[-11, -4.2]] });
    k.trees({ from: -41, to: -20, count: 40, r: [884, 905], size: [9, 15], color: 0x3a4a30, light: 0xe8c878, power: 0.07, clear: [[-35, -25]] });
    k.trees({ from: 26, to: 52, count: 46, r: [1190, 1270], y: 40, size: [16, 26], kind: 'pine', color: 0x223428 });
    k.trees({ from: 62, to: 90, count: 34, r: [1000, 1060], y: 22, size: [12, 22], kind: 'pine', color: 0x263a2c });
    k.trees({ from: 90, to: 270, count: 80, size: [10, 18], color: 0x34442e });
    // 白色遊艇
    for (const [bearing, r] of [[-22, 835], [17, 845], [45, 830], [-60, 840], [52, 846], [-54, 850]] as const)
      k.at({ bearing, r, turn: 24 }, (g) => {
        g.extrude([[-15, 3.4], [-13, -1], [12, -1], [17, 4]], 5, [0, 0, 0], { color: 0xf0f2f4, light: 0xffe8c8, power: 0.3 });
        g.box([13, 2.6, 3.8], [-2, 3.4, 0], { color: 0xe0e4e8, light: 0xffd8a0, power: 0.6, wash: 'even' });
        g.cylinder(0.35, 0.2, 21, [2, 3, 0], { color: 0xf0f0f0, light: 0xffe8c8, power: 0.3 }, 4);
        g.lamps([[2, 24, 0]], 0xffe8c0, 2);
      });
    k.quay({ step: 1.8 });
  },
});
