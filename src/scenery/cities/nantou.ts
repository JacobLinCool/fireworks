import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const TILE: Look = { color: 0xc8842c, light: 0xffaa3c, power: 0.34, wash: 'even' };
const RED: Look = { color: 0xa83424, light: 0xff7038, power: 0.5 };
const RAIL: Look = { color: 0xf2ece0, light: 0xffeccc, power: 0.62, wash: 'even' };
const GOLD: Look = { color: 0xf0c050, light: 0xffcc5a, power: 0.9, wash: 'even' };

/** 八角翹角的屋簷：八片往內凹的斜面，角落往上翹 */
function octRoof(g: Pen, outer: number, inner: number, h: number, y: number, lift: number, lit = 5) {
  const pos: number[] = [];
  const corner = (r: number, i: number, yy: number): Vec3 => { const a = ((i + 0.5) * Math.PI) / 4; return [Math.sin(a) * r, yy, Math.cos(a) * r]; };
  const mid = (a: Vec3, b: Vec3, yy: number): Vec3 => [(a[0] + b[0]) / 2, yy, (a[2] + b[2]) / 2];
  const tri = (...p: Vec3[]) => p.forEach((q) => pos.push(...q));
  for (let i = 0; i < 8; i++) {
    const [a, b] = [corner(outer, i, y + lift), corner(outer, i + 1, y + lift)];
    const m = mid(a, b, y);
    const waist = outer * 0.45 + inner * 0.55;
    const [c, d] = [corner(waist, i, y + h * 0.42 + lift * 0.3), corner(waist, i + 1, y + h * 0.42 + lift * 0.3)];
    const cm = mid(c, d, y + h * 0.4);
    const [e, f] = [corner(inner, i, y + h), corner(inner, i + 1, y + h)];
    tri(a, m, c, c, m, cm, m, b, cm, cm, b, d, c, cm, e, cm, f, e, cm, d, f);
    const [ua, ub, um] = [[a[0], a[1] - 1.1, a[2]], [b[0], b[1] - 1.1, b[2]], [m[0], m[1] - 1.1, m[2]]] as [Vec3, Vec3, Vec3];
    tri(ua, um, a, a, um, m, um, ub, m, m, ub, b);
    tri(um, ua, [0, y + 1, 0], ub, um, [0, y + 1, 0]);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.mesh(geo, { color: 0x8a4a30, light: 0xffa060, power: 0.17, wash: 'even' });
  // 戧脊與簷角的小燈
  for (let i = 0; i < 8; i++) g.bar(corner(outer, i, y + lift + 0.4), corner(inner, i, y + h + 0.4), 0.6, { ...GOLD, power: 0.4 }, 3);
  g.lamps(Array.from({ length: lit }, (_, i): Vec3 => corner(outer + 0.6, (i + 5) % 8, y + lift - 1.5)), 0xffd890, 1.9);
}

/** 八角形的稜柱，平面朝向正前方 */
const oct = (g: Pen, r: number, s: number, h: number, y: number, look: Look) => g.in({ turn: 22.5 }, (p) => p.cylinder(r, s, h, [0, y, 0], look, 8));

/** 慈恩塔：赭黃色的塔基開白色拱門，上面一層層深色瓦、赭黃牆與白欄杆，塔頂是金色寶頂 */
function pagoda(g: Pen) {
  const stone: Look = { color: 0xd8d4cc, light: 0xffe8cc, power: 0.4 };
  // 白色石欄的臺基與正面石階
  g.box([150, 9, 110], [0, 0, 6], stone);
  // 順著山坡一階階退縮的石牆，中間是長石階
  g.box([182, 13, 116], [0, -13, 12], { ...stone, color: 0x9a988c, power: 0.13 });
  g.box([200, 60, 118], [0, -73, 16], { color: 0x40584c, light: 0xffe0b0, power: 0.02, wash: 'even' });
  for (let i = 0; i < 22; i++) if (i < 9 || i > 12) g.mesh(new THREE.IcosahedronGeometry(9 + g.random() * 4, 0), { color: 0x35604c, light: 0xffd8a0, power: 0.07 }, [-104 + i * 9.9, -34 - g.random() * 9, 78 + g.random() * 5]);
  for (let i = 0; i < 13; i++) g.box([34, 3, 4], [0, -3 - i * 2.2, 64 + i * 3.4], { ...stone, color: 0xa8a49c, power: 0.3 });
  for (const s of [-1, 1]) {
    g.bar([s * 19, 7, 62], [s * 19, -24, 108], 1.7, RAIL);
    for (const [y, z, w] of [[0, 68, 60], [-13, 78, 82]] as const) { g.box([w, 1.6, 1.8], [s * (21 + w / 2), y + 5, z], { ...RAIL, power: 0.4 }); for (let i = 0; i <= 7; i++) g.box([1.8, 6.4, 1.8], [s * (21 + (i * w) / 7), y, z], { ...RAIL, power: 0.4 }); }
    for (let i = 0; i < 4; i++) g.lathe([[0, 0], [4.6, 2], [4, 10], [0, 24]], [s * (34 + i * 15), -13, 73], { color: 0x3a6a48, light: 0xffe0a8, power: 0.13 }, 6);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) g.box([2, 7, 2], [s * (20 + i * 8.8), 9, 60], RAIL);
    g.box([56, 1.8, 2], [s * 47, 14.6, 60], RAIL);
    g.box([56, 1.2, 1.6], [s * 47, 11.4, 60], RAIL);
  }
  g.box([34, 9, 8], [0, 0, 60], stone);
  // 赭色塔基
  oct(g, 37, 32, 34, 9, { color: 0xc88a3c, light: 0xffbc60, power: 0.5 });
  for (const turn of [0, 45, -45, 90, -90]) g.in({ turn }, (p) => {
    const arch = (w: number, h: number): Point[] => [[-w, 0], [w, 0], [w, h - w], ...Array.from({ length: 9 }, (_, i): Point => [Math.cos((i / 8) * Math.PI) * w, h - w + Math.sin((i / 8) * Math.PI) * w]), [-w, h - w]];
    const big = turn === 0;
    p.in({ at: [0, big ? 9 : 19, 33.4], lean: -7.5 }, (q) => {
      q.extrude(arch(big ? 8.4 : 5, big ? 22 : 11), 2, [0, 0, 0], RAIL);
      q.extrude(arch(big ? 5.6 : 3.2, big ? 18.6 : 8.6), 2.8, [0, 0, 0], { color: 0x6a2c1c, light: 0xffc060, power: 0.95, wash: 'even' });
    });
  });
  // 塔身往上略收，每層高度也略減
  let y = 43;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const k = 1 - i * 0.034;
    const r = 29 * k;
    // 照片上最下面與最上面兩道屋簷靠得很近，中間沒有欄杆
    const plain = i === 0 || i === n - 2;
    const h = plain ? 6 : 13;
    octRoof(g, r * 1.5, r * 0.98, 7.6, y, 2.6, plain ? 0 : 5);
    const base = y + 7.2;
    if (i === n - 1) { octRoof(g, r * 1.02, 3, 11, base - 1, 1.6, 0); y = base + 10; break; }
    oct(g, r * 1.2, r * 1.22, 1.4, base, { color: 0x8a2c20, light: 0xff9048, power: 0.45, wash: 'even' });
    oct(g, r * 0.9, r * 0.9, h, base, { color: 0xc88a3c, light: 0xffb458, power: 0.36, wash: 'even', windows: { color: 0xffd28a, on: 0.4, size: [7, h], power: 0.5 } });
    for (let c = 0; c < 8; c++) {
      const [a, b] = [((c + 0.5) * Math.PI) / 4, ((c + 1.5) * Math.PI) / 4];
      const at = (t: number, rr: number, yy: number): Vec3 => [(Math.sin(a) * (1 - t) + Math.sin(b) * t) * rr, yy, (Math.cos(a) * (1 - t) + Math.cos(b) * t) * rr];
      if (Math.cos((a + b) / 2) < -0.3) continue; // 背面看不到
      if (!plain) {
        g.bar(at(0, r * 1.2, base + 5.4), at(1, r * 1.2, base + 5.4), 0.8, RAIL);
        g.bar(at(0, r * 1.2, base + 2.4), at(1, r * 1.2, base + 2.4), 1.7, { ...RAIL, power: 0.5 });
      }
      g.bar(at(0, r * 1.16, base), at(0, r * 1.16, base + h), 1.05, RED, 5);
      for (const t of [0.34, 0.66]) g.bar(at(t, r * 1.02, base), at(t, r * 1.02, base + h), 0.7, RED, 4);
    }
    y = base + h - 1;
  }
  // 寶頂
  g.lathe([[4, 0], [6, 2.4], [3.6, 5], [7, 9], [7.4, 13], [4.4, 17], [2.2, 19], [3, 21.4], [1, 25], [0, 33]], [0, y - 3, 0], GOLD, 14);
  g.lamps([[0, y + 32, 0]], 0xff3b2a, 6, true);
}

/** 拉魯島：湖中小島，中間一叢老樹，外圍是一圈長滿水草的浮田與步道 */
function lalu(g: Pen) {
  const soil: Look = { color: 0x4a5a3c, light: 0xffd8a0, power: 0.12, wash: 'even' };
  const green: Look = { color: 0x5a8a48, light: 0xd8ff9a, power: 0.2, wash: 'even' };
  g.mesh(new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(36, 4, 18), soil);
  // 浮田圍成的橢圓，留一個缺口讓水進來
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    if (i > 7 && i < 10) continue;
    g.in({ at: [Math.cos(a) * 82, 0, Math.sin(a) * 36], turn: g.random() * 180 }, (p) => {
      p.cylinder(8 + p.random() * 4, 7, 1.7, [0, 0, 0], green, 7);
      for (let k = 0; k < 4; k++) p.in({ at: [(p.random() - 0.5) * 11, 1.6, (p.random() - 0.5) * 11], tilt: (p.random() - 0.5) * 26 }, (q) => q.cylinder(0.9, 0, 3 + q.random() * 3.4, [0, 0, 0], green, 3));
    });
  }
  g.tube(Array.from({ length: 30 }, (_, i): Vec3 => [Math.cos((i / 30) * Math.PI * 2) * 95, 1.4, Math.sin((i / 30) * Math.PI * 2) * 45]), 0.8, { color: 0xa88a60, light: 0xffc880, power: 0.5, wash: 'even' }, { closed: true });
  g.lamps(Array.from({ length: 18 }, (_, i): Vec3 => [Math.cos((i / 18) * Math.PI * 2) * 95, 4, Math.sin((i / 18) * Math.PI * 2) * 45]), 0xffd08a, 3.2);
  for (const [x, z, h] of [[-15, 0, 16], [-5, -5, 14.5], [9, 2, 15.5], [18, -3, 12.5], [-25, 3, 10], [2, 7, 11], [27, 2, 9]] as const) {
    g.cylinder(1.2, 0.8, h * 0.5, [x, 3, z], { color: 0x6a5240, light: 0xffc080, power: 0.5 }, 5);
    for (let k = 0; k < 4; k++) g.mesh(new THREE.IcosahedronGeometry(h * (0.2 + g.random() * 0.1), 1), { color: 0x4a7a48, light: 0xffe0a0, power: 0.24 }, [x + (g.random() - 0.5) * h * 0.5, 3 + h * (0.55 + g.random() * 0.22), z + (g.random() - 0.5) * h * 0.4]);
  }
  g.lamps([[-10, 5, 13], [12, 5, 13], [0, 5, 15]], 0xffb868, 5);
}

/** 涵碧樓：貼著湖岸的長條水平樓層，後面一棟白色的十層旅館 */
function hotel(g: Pen) {
  const teak: Look = { color: 0x7a5a40, light: 0xffb060, power: 0.34, windows: { color: 0xffcc84, on: 0.72, size: [9, 9], power: 0.95 } };
  const slab: Look = { color: 0xc8beb0, light: 0xffe0b8, power: 0.45, wash: 'even' };
  for (let i = 0; i < 5; i++) {
    const w = 210 - i * 9;
    g.box([w, 9, 34], [-30 - i * 2, 14 + i * 11, -i * 3], teak);
    g.box([w + 7, 1.8, 40], [-30 - i * 2, 23 + i * 11, -i * 3], slab);
  }
  g.box([224, 14, 40], [-30, 0, 0], { color: 0x6a625a, light: 0xffc080, power: 0.4 });
  for (let i = 0; i < 9; i++) g.box([2.4, 58, 2.4], [-128 + i * 24.4, 14, 18.6], { ...teak, windows: undefined, power: 0.6 });
  const white: Look = { color: 0xe4e0d8, light: 0xffe8c8, power: 0.34, windows: { color: 0xffd9a0, on: 0.5, size: [8, 8.4], power: 0.85 } };
  g.box([96, 96, 26], [118, 22, -18], white);
  g.box([22, 114, 28], [72, 22, -18], { ...white, windows: undefined });
  for (let i = 0; i < 11; i++) g.box([74, 1.6, 4], [130, 30 + i * 8.6, -3.4], { ...slab, power: 0.32 });
  g.box([112, 24, 40], [118, 0, -14], teak);
  g.box([60, 7, 20], [126, 118, -18], { ...slab, power: 0.7 });
  // 伸到湖上的無邊際泳池
  g.box([120, 3, 16], [-30, 5, 30], { color: 0x3aa0b0, light: 0x4adcf0, power: 0.7, wash: 'even' });
}

/** 文武廟：依山而上的三進殿宇，橘黃琉璃瓦、紅牆 */
function temple(g: Pen) {
  const wall: Look = { ...RED, windows: { color: 0xffcf80, on: 0.75, size: [9, 13], power: 0.8 } };
  const base: Look = { color: 0xc4b8a4, light: 0xffd8a0, power: 0.4 };
  for (const [w, z, y, k] of [[120, 0, 0, 1], [140, -44, 24, 1.15], [128, -90, 50, 1.3]] as const) {
    g.box([w + 34, y + 9, 40], [0, 0, z], base);
    g.box([w, 17 * k, 26], [0, y + 9, z], wall);
    for (let i = 0; i <= 8; i++) g.cylinder(1.5, 1.5, 17 * k, [-w / 2 - 3 + (i * (w + 6)) / 8, y + 9, z + 16], RED, 6);
    g.eaves(w + 22, 8, 46, [0, y + 9 + 17 * k, z], TILE, { ridge: 0.8, lift: 5 });
    g.box([w * 0.7, 6, 16], [0, y + 15 + 17 * k, z], wall);
    g.eaves(w * 0.86, 16 * k, 32, [0, y + 20 + 17 * k, z], TILE, { ridge: 0.66, lift: 5 });
    g.box([w * 0.56, 1.8, 1.8], [0, y + 20 + 33 * k, z], GOLD);
  }
  for (const s of [-1, 1]) for (const [y, h] of [[0, 30], [38, 22]] as const) { // 鐘鼓樓
    g.box([22 - y * 0.12, h, 20 - y * 0.12], [s * 96, y, -8], wall);
    g.eaves(34 - y * 0.16, 11, 32 - y * 0.16, [s * 96, y + h, -8], TILE, { ridge: 0.2, lift: 4 });
  }
  for (let i = 0; i < 10; i++) g.box([26, 1.8, 4], [0, i * 0.9 - 6, 42 - i * 2.4], base);
}

/** 遊湖的白色雙層船 */
function ferry(g: Pen) {
  const white: Look = { color: 0xf2f4f8, light: 0xfff0dc, power: 0.42, wash: 'even' };
  g.extrude([[-26, 0], [18, 0], [30, 7], [-27, 5.4]], 11, [0, 0, 0], white);
  g.box([36, 5.6, 9], [-6, 5.6, 0], { ...white, windows: { color: 0xffe0a4, on: 0.95, size: [4, 7], power: 1 } });
  g.box([40, 0.8, 10], [-6, 11.2, 0], white);
  g.box([13, 5, 7], [5, 12, 0], { ...white, windows: { color: 0xbfe4ff, on: 1, size: [4, 6], power: 0.6 } });
  g.string([-24, 13, 0], [-2, 13, 0], 5, 0xffd890, 2.8);
  g.lamps([[8, 20, 0]], 0xffffff, 4);
}

const HILL = { r: 905, depth: 330, ridge: [[-27, 0], [-22, 34], [-16, 66], [-10, 112], [-5, 146], [-1.5, 154], [3, 150], [8, 118], [13, 78], [18, 48], [23, 20], [27, 0]] as Point[] };

/** 貼著山坡的樹，讓近處的山看起來是林子 */
function wood(k: Kit, o: { r: number; depth: number; ridge: Point[] }, count: number, clear: Point = [0, 0], light?: number) {
  const [from, to] = [o.ridge[0]![0], o.ridge.at(-1)![0]];
  for (let i = 0; i < count; i++) {
    const b = from + k.random() * (to - from);
    const t = 0.04 + k.random() * 0.96;
    if (b > clear[0] && b < clear[1] && (t > 0.5 || (t > 0.3 && Math.abs(b + 1.8) < 1.5))) continue; // 塔與正面石階前不長樹
    const at = Math.max(1, o.ridge.findIndex((p) => p[0] >= b));
    const [p, q] = [o.ridge[at - 1]!, o.ridge[at]!];
    const h = p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
    const y = t < 0.45 ? -2 + (h * 0.528 + 2) * (t / 0.45) : h * (0.528 + (0.472 * (t - 0.45)) / 0.55);
    k.at({ bearing: b, r: o.r + o.depth * t, y: y - 4, turn: k.random() * 90 }, (g) => {
      const s = 9 + g.random() * 9;
      const look: Look = { color: [0x2c5248, 0x35604c, 0x274a4a][i % 3]!, light, power: 0.08 };
      if (i % 4 === 0) g.cylinder(s * 0.42, 0, s * 2.3, [0, 0, 0], look, 5);
      else g.mesh(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.95, 1), look, [0, s * 0.8, 0]);
    });
  }
}

export default city({
  sky: { horizon: 0x2a4a72, zenith: 0x060c24 },
  echo: 'mountains',
  build(k) {
    // 湖的四周都是山：遠處是高大的中央山脈，近處是墨綠色的丘陵
    k.hills({ r: 2500, height: 760, seed: 41, color: 0x2e4a74, depth: 400 });
    k.hills({ r: 1900, height: 420, seed: 27, color: 0x27466a, depth: 420 });
    k.hills({ r: 1300, height: 190, seed: 12, color: 0x22434e, depth: 300, lights: 80 });
    k.land({ from: 27, to: 333, r: (b) => (Math.cos((b * Math.PI) / 180) > 0.2 ? 905 : 1130), height: 4, color: 0x24403a });
    // 沙巴蘭山與山頂的慈恩塔
    k.hills({ ...HILL, rough: 0, color: 0x28504a });
    wood(k, HILL, 320, [-7.5, 4], 0xffd8a0);
    k.at({ bearing: -1.8, r: 1168, y: 128, scale: 1.2 }, pagoda);
    k.lamps(Array.from({ length: 24 }, (_, i): Vec3 => { const t = i / 23; const b = ((-9 + 6 * t + Math.sin(t * 13) * 1.7) * Math.PI) / 180; const r = 915 + t * 205; return [Math.sin(b) * r, 9 + t ** 0.9 * 118, -Math.cos(b) * r]; }), 0xffc47a, 4); // 上山步道的燈
    k.at({ bearing: 13.5, r: 740, turn: -4, scale: 1.22 }, lalu);
    k.at({ bearing: 39, r: 935, y: 6, turn: 5, scale: 1.12 }, hotel);
    k.at({ bearing: -38, r: 960, y: 10, turn: -4, scale: 1.18 }, temple);
    // 右邊飯店後的山與左邊廟後的山
    const right = { r: 985, depth: 260, ridge: [[29, 0], [36, 88], [46, 138], [56, 96], [66, 150], [78, 104], [90, 160], [102, 0]] as Point[] };
    const left = { r: 1080, depth: 260, ridge: [[-102, 0], [-90, 140], [-76, 96], [-62, 170], [-50, 150], [-38, 184], [-29, 60], [-25, 0]] as Point[] };
    for (const h of [right, left]) { k.hills({ ...h, rough: 0, color: 0x264c48, lights: 26 }); wood(k, h, 150); }
    // 水社與伊達邵：湖畔的旅店小鎮與碼頭
    for (const [a, b] of [[51, 72], [-74, -52]] as const) k.blocks({ from: a, to: b, count: 17, r: [915, 985], height: [18, 46], width: [22, 36], colors: [0x8a7c6c, 0x9c9284, 0x6c6a70], windows: { color: 0xffd49a, on: 0.6, size: [5.5, 5.5] }, roof: 'hip', roofColor: 0x6a3a2a });
    for (const c of [61, -63]) for (let i = 0; i < 5; i++) k.at({ bearing: c - 6 + i * 3, r: 862 }, (g) => {
      const plank: Look = { color: 0x8a6c50, light: 0xffc480, power: 0.38, wash: 'even' };
      g.box([6, 1.4, 86], [0, 3, 0], plank);
      g.box([34, 1.4, 6], [0, 3, 40], plank);
      for (const z of [-30, -5, 20, 42]) g.box([1.2, 6, 1.2], [3, -1, z], plank);
      g.string([0, 8, -36], [0, 8, 42], 5, 0xffcf8c, 3.2);
      if (i % 2 === 0) g.in({ at: [16, 0, 10], turn: 84 }, ferry);
      // 船屋：水上的木造小屋
      else g.in({ at: [-17, 0, 26] }, (p) => { p.box([22, 2, 17], [0, 0, 0], plank); p.box([16, 8, 11], [0, 2, 0], { color: 0x7a5438, light: 0xffb060, power: 0.4, windows: { color: 0xffd08a, on: 0.9, size: [5, 7], power: 1 } }); p.gable(21, 6, 15, [0, 10, 0], { color: 0x5a4a3c, light: 0xffc080, power: 0.14 }); });
    });
    for (const [b, r, t] of [[-17, 720, 160], [3, 830, 12], [27, 690, -20], [-34, 800, 20], [44, 760, 190], [-50, 690, 10]] as const) k.at({ bearing: b, r, turn: t, scale: 1.1 }, ferry);
    // 湖邊步道的燈與背後的山村
    k.quay({ from: 28, to: 332, r: 905, step: 2.6, color: 0xffc27a });
    k.blocks({ from: 100, to: 260, count: 36, height: [12, 30], roof: 'hip', roofColor: 0x5a3a30, windows: { color: 0xffd49a, on: 0.45 } });
    k.trees({ from: 100, to: 260, count: 130, kind: 'pine', size: [18, 34], color: 0x27504a });
    k.trees({ from: 72, to: 100, count: 34, r: [912, 975], size: [14, 26], color: 0x2c5a4c });
    k.trees({ from: -100, to: -75, count: 34, r: [912, 1060], size: [14, 26], color: 0x2c5a4c });
  },
});
