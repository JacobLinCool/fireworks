import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
/** 固定的雜訊，讓山壁有自然的溝谷 */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [s(x - i), s(y - j)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}
const fbm = (x: number, y: number) => noise(x, y) * 0.6 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.14;

interface Cliff { from: number; tip: number; r: number; back: number; top: number; seed: number; fade: number; taper?: boolean }

/** 一座直落入海的山：右端是陡降的山鼻，正面是大理岩峭壁，較緩的地方長著樹 */
function cliff(k: Kit, o: Cliff) {
  const n = Math.round((o.tip - o.from) * 2.5);
  const m = 19;
  const p = (i: number, j: number) => {
    // 格點稍微錯開，岩面才不會排成方格
    const free = i > 0 && i < n && j > 0 && j < m;
    const b = o.from + ((o.tip - o.from) * (i + (free ? (hash(i, j + 3) - 0.5) * 0.95 : 0))) / n;
    const t = (j + (free ? (hash(i + 7, j) - 0.5) * 0.9 : 0)) / m;
    const near = o.tip - b;
    // 稜線往海的方向先緩降再垂直切下
    const ridge = o.top * Math.min(1, 0.06 + (near / 15) ** 0.62) * (1 + 0.2 * noise(b * 0.13 + o.seed, 2) + 0.06 * noise(b * 0.6 + o.seed, 7));
    const left = o.taper ? THREE.MathUtils.smoothstep(b, o.from, o.from + 7) : 1;
    const gully = Math.abs(noise(b * 0.42 + o.seed, t * 0.7)) * 0.75 + 0.25 * Math.abs(noise(b * 1.1 + o.seed, t * 1.6));
    const y = t === 0 ? -3 : left * ridge * Math.min(1, t ** 0.62) * (1 - 0.32 * gully * (1 - t) - 0.05) + fbm(b * 0.9, t * 9 + o.seed) * 13 * (1 - t);
    const r = o.r + o.back * t + 60 * gully * (1 - t);
    return new THREE.Vector3(Math.sin(b * RAD) * r, y, -Math.cos(b * RAD) * r);
  };
  // 由草木到白色大理岩分成八階，交界才不會有鋸齒
  const tones: number[][] = Array.from({ length: 8 }, () => []);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = [p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)] as const;
      for (const t of [[q[0], q[1], q[2]], [q[2], q[1], q[3]]] as const) {
        const c = new THREE.Vector3().crossVectors(t[1].clone().sub(t[0]), t[2].clone().sub(t[0])).normalize();
        const y = (t[0].y + t[1].y + t[2].y) / 3;
        // 越靠近海面越裸露，坡度緩的地方才有樹
        // 上半部大多是樹，偶爾露出一大片崩塌的岩壁
        const slide = noise(i * 0.16 + o.seed * 3, j * 0.1 + o.seed);
        const bare = 0.5 - Math.abs(c.y) * 0.45 + 0.8 * (0.36 - y / o.top) + 0.62 * slide + 0.3 * noise(i * 0.5 + o.seed, j * 0.5) + 0.12 * (hash(i, j) - 0.5);
        const list = tones[Math.max(0, Math.min(7, Math.floor(bare * 8)))]!;
        for (const v of t) list.push(v.x, v.y, v.z);
      }
    }
  const mix = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
  tones.forEach((list, i) => {
    if (list.length) k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3)), { color: mix(0x2e4e3c, 0xa4a49e, i / 7), light: mix(0x68907c, 0xd0d4d8, i / 7), power: (0.07 + i * 0.011) * o.fade, wash: 'even' });
  });
}

/** 太魯閣牌樓：四根紅柱、白色大理石夾柱，中間屋頂高、兩側低，鋪金橘色琉璃瓦 */
function archway(g: Pen) {
  const red: Look = { color: 0xd8301f, light: 0xff5434, power: 0.62 };
  const marble: Look = { color: 0xe4e4e0, light: 0xfff0dc, power: 0.6 };
  const paint: Look = { color: 0x2f7f86, light: 0x50c0c0, power: 0.55, wash: 'even' };
  const gold: Look = { color: 0xe8b050, light: 0xffc050, power: 0.85, wash: 'even' };
  const tile: Look = { color: 0xd8802c, light: 0xffa040, power: 0.45, wash: 'even' };
  const roof = (w: number, h: number, d: number, y: number) => {
    g.box([w * 0.86, 2.4, d * 0.62], [0, y - 2.2, 0], paint);
    g.eaves(w, h, d, [0, y, 0], tile, { ridge: 0.84, lift: 2.6, curve: 1.2 });
    g.box([w * 0.84, 2.2, 2.2], [0, y + h - 0.8, 0], gold);
    for (const s of [-1, 1]) { g.bar([s * w * 0.42, y + h, 0], [s * w * 0.45, y + h + 4.6, 0], 1.2, gold); for (const z of [-1, 1]) g.bar([s * w * 0.42, y + h, 0], [s * w * 0.52, y + 3.4, z * d * 0.52], 0.7, gold); }
    // 屋簷下一排斗拱，屋面一條條的瓦壟
    for (let i = 0; i <= w / 3.4; i++) { const x = (i / (w / 3.4) - 0.5) * w * 0.84; g.box([1.5, 2.4, d * 0.74], [x, y - 2.4, 0], i % 2 ? gold : red); g.bar([x, y + h, 0.6], [x * 1.12, y + 0.9 + 2.2 * Math.abs((x * 2) / w) ** 3, d * 0.49], 0.42, { ...tile, power: 0.75 }, 3); }
  };
  for (const s of [-1, 1]) {
    for (const [x, h] of [[21, 46], [44, 36]] as const) {
      g.cylinder(2.7, 2.5, h, [s * x, 0, 0], red, 12);
      g.box([5, 14, 13], [s * x, 0, 0], marble);
      for (const z of [-1, 1]) { g.extrude([[-2.5, 0], [2.5, 0], [2.5, 4], [-2.5, 4]], 6, [s * x, 0, z * 8.5], marble); g.bar([s * x, 13, z * 6], [s * x, 3, z * 11], 2, marble); }
      g.box([6.4, 5, 6.4], [s * x, h - 6, 0], paint);
    }
    // 側間的額枋
    g.box([20, 3, 3.6], [s * 32.5, 26, 0], red);
    g.box([20, 4, 2.6], [s * 32.5, 29, 0], paint);
    g.box([20, 2, 3.6], [s * 32.5, 33, 0], red);
    for (const x of [26, 39]) g.extrude([[-3.4, 0], [3.4, 0], [x < 30 ? -3.4 : 3.4, -5]], 2, [s * x, 26, 0], gold);
  }
  g.box([40, 3.4, 4], [0, 31, 0], red);
  g.box([40, 7, 2.8], [0, 34.4, 0], { color: 0xb02818, light: 0xff5434, power: 0.5, wash: 'even' });
  g.box([24, 5, 1], [0, 35.4, 1.9], gold);
  g.box([40, 3, 4], [0, 41.4, 0], red);
  for (const x of [-1, 1]) g.extrude([[0, 0], [x * 7, 0], [0, -7]], 2, [-x * 18.4, 31, 0], gold);
  roof(62, 10, 22, 48);
  for (const s of [-1, 1]) g.in({ at: [s * 37, 0, 0] }, (p) => {
    const w = 30;
    p.box([w * 0.82, 2.2, 13], [0, 35.6, 0], paint);
    p.eaves(w, 7.5, 19, [0, 37.8, 0], tile, { ridge: 0.8, lift: 2.4, curve: 1.2 });
    p.box([w * 0.8, 1.9, 2], [0, 44.6, 0], gold);
    for (let i = 0; i <= 8; i++) { const x = (i / 8 - 0.5) * w * 0.82; p.box([1.4, 2.2, 14], [x, 35.4, 0], i % 2 ? gold : red); p.bar([x, 45, 0.5], [x * 1.12, 38.8 + 2 * Math.abs((x * 2) / w) ** 3, 9.3], 0.4, { ...tile, power: 0.75 }, 3); }
    p.bar([s * w * 0.4, 45, 0], [s * w * 0.44, 49, 0], 1, gold);
    for (const z of [-1, 1]) p.bar([s * w * 0.4, 45, 0], [s * w * 0.52, 41, z * 9.6], 0.7, gold);
  });
  g.box([110, 1, 60], [0, -0.6, 10], { color: 0x5a5a60, light: 0xffc890, power: 0.25, wash: 'even' });
  g.lamps([[-21, 1, 16], [21, 1, 16], [-44, 1, 16], [44, 1, 16]], 0xffe0b0, 6);
}

export default city({
  sky: { horizon: 0x26426e },
  echo: 'mountains',
  build(k) {
    // 後方的中央山脈，一直連到右側的花蓮平原後面
    k.hills({ r: 2600, ridge: [[-120, 160], [-90, 420], [-70, 640], [-52, 560], [-36, 660], [-20, 430], [-10, 300], [0, 170], [8, 60]], rough: 0.05, seed: 6, color: 0x28406a });
    k.hills({ r: 2400, ridge: [[17, 20], [24, 210], [32, 400], [40, 520], [50, 430], [62, 600], [76, 480], [92, 560], [112, 330], [140, 130], [165, 20]], rough: 0.05, seed: 9, color: 0x26406a });
    // 清水斷崖：一座接一座的山鼻，越遠越淡
    cliff(k, { from: -5, tip: 20, r: 1960, back: 420, top: 330, seed: 31, fade: 0.5 });
    cliff(k, { from: -14, tip: 15, r: 1580, back: 380, top: 385, seed: 17, fade: 0.7 });
    cliff(k, { from: -30, tip: 8.5, r: 1240, back: 340, top: 410, seed: 4.6, fade: 0.9 });
    cliff(k, { from: -100, tip: -2.5, r: 965, back: 330, top: 405, seed: 12.3, fade: 1 });
    // 崖腳狹長的礫石灘與白浪
    for (const [r, a, b] of [[950, -58, -7], [1222, -5, 5.5]] as const) {
      const shore: Vec3[] = [];
      for (let x = a; x <= b; x += 1.5) { const q = r + 14 * noise(x * 0.3, 3); shore.push([Math.sin(x * RAD) * q, 1, -Math.cos(x * RAD) * q]); }
      k.tube(shore, 5, { color: 0x9a9a98, light: 0xd8e4f0, power: 0.16, wash: 'even' });
      k.tube(shore.map(([x, , z]) => [x * 0.988, 0.4, z * 0.988] as const), 1.6, { color: 0xf0f8ff, light: 0xd8f0ff, power: 0.45, wash: 'even' });
    }
    // 蘇花公路的燈，在山腰上斷斷續續
    const road = (b: number, r: number, y: number): Vec3 => [Math.sin(b * RAD) * r, y, -Math.cos(b * RAD) * r];
    k.lamps(Array.from({ length: 29 }, (_, i) => road(-62 + i * 1.9, 968, 62 + 8 * Math.sin(i * 0.5))), 0xffb860, 5);
    k.lamps(Array.from({ length: 9 }, (_, i) => road(-5 + i * 1.3, 1245, 66)), 0xffb860, 4.5);
    // 右岸：牌樓、七星潭弧形海灣與花蓮市
    const bay = (b: number) => (b < 38 ? 885 + (b < 23 ? (23 - b) * 60 : 0) : 885 + 330 * Math.sin((Math.min(1, (b - 38) / 62)) * Math.PI) ** 0.8);
    k.land({ from: 22, to: 250, r: bay, color: 0x2a3c3a });
    k.at({ bearing: 29, r: 975, y: 5, scale: 1.9 }, archway);
    cliff(k, { from: 21.5, tip: 45, r: 1130, back: 260, top: 175, seed: 52, fade: 0.8, taper: true });
    const beach: Vec3[] = [];
    for (let b = 39; b <= 100; b += 2) beach.push(road(b, bay(b) - 8, 0.5));
    k.tube(beach, 9, { color: 0xb0b0b4, light: 0xd8e0f0, power: 0.2, wash: 'even' });
    k.tube(beach.map(([x, , z]) => [x * 0.985, 0.4, z * 0.985] as const), 1.8, { color: 0xf0f8ff, light: 0xd8f0ff, power: 0.5, wash: 'even' });
    k.lamps(beach.map(([x, , z]) => [x * 1.03, 12, z * 1.03] as const), 0xffc987, 4);
    k.blocks({ from: 48, to: 108, count: 80, r: [1240, 1480], height: [14, 62], colors: [0x8a8a90, 0x6a7080, 0x9a8478], windows: { color: 0xffd8a0, on: 0.5 } });
    k.blocks({ from: 108, to: 248, count: 70, height: [14, 40] });
    k.trees({ from: 23, to: 38, count: 50, r: [1050, 1110], size: [18, 34], color: 0x2a5040 });
    k.trees({ from: 40, to: 104, count: 110, r: [1225, 1260], size: [12, 22], kind: 'pine', color: 0x2a5044 });
    k.trees({ from: 104, to: 250, count: 80, kind: 'palm', size: [14, 24] });
    k.quay({ from: 23, to: 37, step: 1.6, r: 884 });
    k.quay({ from: 106, to: 248 });
    k.hills({ from: 150, to: 262, r: 2500, height: 120, seed: 4, color: 0x243c60 });
    for (const [b, r] of [[16, 760], [7, 830], [60, 900]] as const)
      k.at({ bearing: b, r, turn: -14 }, (g) => { // 賞鯨船
        g.extrude([[-16, 5], [20, 7], [14, 0], [-14, 0]], 9, [0, 0, 0], { color: 0xf0f0f4, light: 0xffe8c8, power: 0.5, wash: 'even' });
        g.box([18, 5, 7], [-3, 5, 0], { color: 0xf0f0f4, light: 0xffd8a0, power: 0.6, windows: { on: 0.9, size: [3.4, 5] } });
        g.lamps([[-14, 12, 0], [0, 15, 0], [16, 11, 0]], 0xffe8b0, 5);
      });
  },
});
