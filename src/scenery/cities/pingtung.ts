import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Vec3 } from '../kit';

const WHITE: Look = { color: 0xf2f2ee, light: 0xffecca, power: 0.34 };
const TRIM: Look = { color: 0xf8f8f4, light: 0xffeccc, power: 0.36, wash: 'even' };
const DARK: Look = { color: 0x2c3440, light: 0xffc880, power: 0.5, wash: 'even' };

/** 固定的雜訊，讓岩石與山壁有自然的凹凸 */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [s(x - i), s(y - j)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}

/** 鵝鑾鼻燈塔：白色鐵造圓塔，上寬的陽臺、欄杆與黑頂燈室 */
function lighthouse(g: Pen) {
  g.cylinder(21, 20, 5, [0, 0, 0], WHITE, 28);
  g.lathe([[16.5, 5], [15.8, 9], [15.2, 11], [14, 50], [12.2, 92], [11.8, 99]], [0, 0, 0], WHITE, 32);
  // 鐵板接縫的橫線
  for (const [y, r] of [[24, 15.05], [44, 14.4], [64, 13.6], [82, 12.9]] as const) g.cylinder(r, r, 0.8, [0, y, 0], { ...WHITE, power: 0.12 }, 32);
  g.lathe([[11.8, 98], [13.2, 100], [13.4, 103], [18.6, 111], [20, 112]], [0, 0, 0], { ...WHITE, power: 0.26, wash: 'even' }, 32);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; g.bar([Math.sin(a) * 13.2, 101, Math.cos(a) * 13.2], [Math.sin(a) * 19.4, 111.4, Math.cos(a) * 19.4], 0.6, { ...WHITE, power: 0.14 }, 3); }
  g.cylinder(20.4, 20.4, 7.5, [0, 112, 0], TRIM, 32);
  g.cylinder(21, 21, 1.2, [0, 119.5, 0], TRIM, 32);
  g.cylinder(10.5, 10, 10, [0, 119, 0], WHITE, 24);
  g.cylinder(12.6, 12.6, 1.4, [0, 129, 0], TRIM, 24);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.bar([Math.sin(a) * 12.2, 130, Math.cos(a) * 12.2], [Math.sin(a) * 12.2, 136, Math.cos(a) * 12.2], 0.4, TRIM, 3); }
  g.tube(Array.from({ length: 20 }, (_, i): Vec3 => [Math.sin((i / 20) * 6.2832) * 12.2, 136, Math.cos((i / 20) * 6.2832) * 12.2]), 0.5, TRIM, { closed: true });
  // 燈室透出強光，外面有細窗框
  g.cylinder(7.4, 7.4, 12, [0, 130, 0], { color: 0xfff0c0, light: 0xffe6a0, power: 0.95, wash: 'even' }, 16);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.box([0.7, 12, 0.7], [Math.sin(a) * 7.7, 130, Math.cos(a) * 7.7], DARK); }
  g.lathe([[8.8, 0], [8.2, 2], [5, 6], [1.6, 8], [1.6, 10], [0.6, 11]], [0, 142, 0], { color: 0xc8ccd0, light: 0xfff0d8, power: 0.22, wash: 'even' }, 16);
  g.bar([0, 152, 0], [0, 159, 0], 0.5, TRIM);
  // 頂端的風向儀：一支橫的箭
  const vane: Look = { color: 0x5a5e64, light: 0xffe8c0, power: 0.3, wash: 'even' };
  g.bar([-5, 158, 0], [5.5, 158, 0], 0.4, vane);
  g.extrude([[-7.5, 155.8], [-3.6, 157.2], [-3.6, 158.8], [-7.5, 160.2]], 0.5, [0, 0, 0], vane);
  g.extrude([[8, 158], [4.6, 159.8], [4.6, 156.2]], 0.5, [0, 0, 0], vane);
  g.lamps([[0, 136, 9]], 0xfff2c8, 30);
  g.lamps([[0, 136, 0]], 0xffe8b0, 18);
  // 三角楣的門與直排小窗
  g.box([8, 12, 3], [0, 5, 15], TRIM);
  g.extrude([[-5.4, 0], [5.4, 0], [0, 3.2]], 3, [0, 17, 15], TRIM);
  g.box([4.4, 9, 1], [0, 5, 16.4], { color: 0x5a6068, light: 0xffc070, power: 0.6, wash: 'even' });
  for (const [y, z] of [[34, 14.6], [56, 14], [78, 13.1], [93, 12.3]] as const) g.box([2.8, 4.6, 1], [0, y, z], DARK);
}

/** 燈塔旁的白色辦公房舍與圍牆，正面是一排圓拱 */
function station(g: Pen) {
  g.arcade(108, 22, 5, 8, [-76, 6, 12], WHITE, { open: 0.66, rise: 0.76, base: 3 });
  g.box([106, 20, 28], [-76, 6, -5], { color: 0x9aa4b0, light: 0xffc078, power: 0.5, wash: 'even' });
  g.box([112, 3, 40], [-76, 27, -2], TRIM);
  g.arcade(40, 22, 28, 3, [58, 6, -8], WHITE, { open: 0.5, rise: 0.7, base: 3 });
  g.box([38, 18, 20], [58, 6, -8], { color: 0x9aa4b0, light: 0xffc078, power: 0.45, wash: 'even' });
  g.box([44, 3, 32], [58, 27, -8], TRIM);
  // 圍牆有槍眼，中間是門柱
  for (const [x, w] of [[-80, 126], [68, 100]] as const) {
    g.box([w, 9, 3], [x, 0, 34], WHITE);
    g.box([w + 1, 1.2, 4], [x, 9, 34], TRIM);
    for (let i = 0; i < w / 9 - 1; i++) g.box([1.8, 3, 0.6], [x - w / 2 + 8 + i * 9, 4, 35.6], DARK);
  }
  for (const x of [-14, 14]) { g.box([6, 14, 6], [x, 0, 34], WHITE); g.box([7.4, 1.4, 7.4], [x, 14, 34], TRIM); }
}

/** 大尖山：長滿草木的緩坡山體，頂端突起一塊裸露的石灰岩 */
function peak(k: Kit) {
  // 由草木到裸岩分成六階，交界才自然
  const pos: number[][] = Array.from({ length: 6 }, () => []);
  k.at({ bearing: 31, r: 1560, y: 0 }, (g) => {
    const n = 84;
    const m = 24;
    const slope = (x: number, z: number) => 172 * Math.max(0, 1 - Math.abs(x - 0.02) ** 2.7) ** 1.2 * Math.max(0, 1 - z * z) ** 0.8 * (1 + 0.17 * noise(x * 4.5 + 3, z * 2));
    const p = (i: number, j: number) => {
      const x = (i / n) * 2 - 1;
      const z = (j / m) * 2 - 1;
      // 寬緩的山體頂著一塊方方圓圓的巨岩，兩旁各有一小截低矮的岩尖
      const base = slope(x, z);
      const boulder = Math.exp(-(Math.hypot((x - 0.1) / 0.17, z / 0.4) ** 7));
      const y = base + 138 * boulder * (1 - 14 * (x - 0.12) ** 2) + 44 * Math.exp(-(((x + 0.09) / 0.05) ** 2) - (z / 0.3) ** 2) + 26 * Math.exp(-(((x - 0.32) / 0.045) ** 2) - (z / 0.3) ** 2);
      return new THREE.Vector3(x * 560, y * (1 + 0.03 * noise(x * 9, z * 5)) + noise(x * 24, z * 9) * y * 0.035, -z * 250);
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const q = [p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)] as const;
        for (const t of [[q[0], q[1], q[2]], [q[2], q[1], q[3]]]) {
          const c = new THREE.Vector3().crossVectors(t[1]!.clone().sub(t[0]!), t[2]!.clone().sub(t[0]!)).normalize();
          const y = (t[0]!.y + t[1]!.y + t[2]!.y) / 3;
          const mid = (t[0]!.x + t[1]!.x + t[2]!.x) / 1680;
          const bare = (y - slope(mid, -(t[0]!.z + t[1]!.z + t[2]!.z) / 750) - 6) / 34 + 0.3 * noise(i * 0.8, j * 0.8) + 0.2 * (0.4 - Math.abs(c.y));
          for (const v of t) pos[Math.max(0, Math.min(5, Math.floor(bare * 6)))]!.push(v.x, v.y, v.z);
        }
      }
    const mix = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
    pos.forEach((l, i) => { if (l.length) g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3)), { color: mix(0x34563e, 0x64665c, i / 5), light: mix(0x7ca070, 0xb0b0a0, i / 5), power: 0.07 + i * 0.004, wash: 'even' }); });
  });
}

/** 船帆石：立在海中的珊瑚礁岩，上寬下窄，頂上長著草 */
function sailRock(g: Pen) {
  const n = 32;
  const m = 18;
  const pos: number[] = [];
  const grass: number[] = [];
  const p = (i: number, j: number): Vec3 => {
    const a = (i % n) / n * Math.PI * 2;
    const t = j / m;
    // 斷面偏方，側壁近乎垂直，左上方往外懸出，頂上微微隆起
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const square = 1 / (Math.abs(c) ** 2.8 + Math.abs(s) ** 2.8) ** (1 / 2.8);
    const cap = t > 0.6 ? Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2.2) ** 0.62 : 1;
    const r = 50 * square * (0.88 + 0.16 * t) * cap * (1 + 0.1 * noise(c * 2.4 + 9, s * 2.4 + t * 5) + 0.1 * noise(c * 6, s * 6 + t * 11));
    // 右下方突出的一塊，像鼻子
    const nose = Math.max(0, c) ** 3 * 17 * Math.exp(-((t - 0.2) ** 2) * 90);
    return [c * r + nose - t * 6, t * 106 * (1 - 0.04 * c), s * r * 0.75];
  };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)]; (j > 13 ? grass : pos).push(...b, ...a, ...c, ...b, ...c, ...d); }
  const make = (l: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
  g.mesh(make(pos), { color: 0x645c50, light: 0xe0c0a0, power: 0.17 });
  g.mesh(make(grass), { color: 0x4a6a3c, light: 0xa8b878, power: 0.12, wash: 'even' });
  for (let i = 0; i < 16; i++) { const a = g.random() * 6.28; const r = 42 + g.random() * 60; g.in({ at: [Math.cos(a) * r, -2, Math.sin(a) * r * 0.6], scale: [1.6, 0.6, 1] }, (s) => s.mesh(new THREE.IcosahedronGeometry(6 + g.random() * 7, 0), { color: 0x6a5c4c, light: 0xffb870, power: 0.1 })); }
}

/** 岬角的草坡：海邊是礁岩，往上是平緩的草地 */
function headland(g: Pen, w: number, d: number, h: number) {
  const n = 40;
  const grass: number[] = [];
  const reef: number[] = [];
  const p = (i: number, j: number): Vec3 => {
    const a = (i / n) * Math.PI * 2;
    const t = j / 5;
    const r = 1.12 - 0.5 * t + (j < 3 ? 0.07 * noise(i * 0.9, j * 2 + 4) : 0);
    return [Math.cos(a) * w * r, [-3, h * 0.34, h * 0.42, h * 0.74, h, h][j]!, Math.sin(a) * d * r];
  };
  for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const [a, b, c, e] = [p(i, j), p((i + 1) % n, j), p(i, j + 1), p((i + 1) % n, j + 1)]; (j < 1 ? reef : grass).push(...b, ...a, ...c, ...b, ...c, ...e); }
  for (let i = 0; i < n; i++) grass.push(...p(i, 5), ...p((i + 1) % n, 5), 0, h, 0);
  const make = (l: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
  g.mesh(make(reef), { color: 0x5c5850, light: 0xd8c8a0, power: 0.07, wash: 'even' });
  g.mesh(make(grass), { color: 0x4a6840, light: 0xc0c870, power: 0.13, wash: 'even' });
}

export default city({
  sky: { horizon: 0x24446e },
  echo: 'open',
  build(k) {
    // 左邊是巴士海峽的開闊海面，右邊是墾丁的海岸
    k.land({ from: 14, to: 215, color: 0x2c4034 });
    k.at({ bearing: -3, r: 1015 }, (g) => headland(g, 270, 112, 24));
    k.at({ bearing: -2, r: 985, y: 23, scale: 1.72 }, lighthouse);
    k.at({ bearing: -2, r: 985, y: 23, scale: 1.3 }, station);
    peak(k);
    k.hills({ r: 2000, ridge: [[12, 20], [22, 90], [36, 120], [46, 170], [58, 140], [74, 210], [92, 170], [120, 90], [150, 30]], seed: 3, color: 0x22404e });
    k.at({ bearing: -27, r: 945 }, sailRock);
    // 遠處的貓鼻頭岬角
    k.hills({ r: 2300, ridge: [[-88, 4], [-80, 60], [-66, 74], [-52, 44], [-44, 4]], seed: 11, color: 0x233f58, lights: 14 });
    // 墾丁大街的旅店與沙灘燈火
    k.blocks({ from: 40, to: 100, count: 54, r: [930, 1150], height: [14, 44], colors: [0xd8d0c0, 0xb8a898, 0x8fa8b0, 0xc89878], windows: { color: 0xffd090, on: 0.55 }, light: 0xffc890, power: 0.12 });
    k.blocks({ from: 17, to: 40, count: 14, r: [1050, 1200], height: [9, 16], roof: 'hip', roofColor: 0x8a4838, colors: [0xd8d0c0], light: 0xffc890, power: 0.15 });
    k.blocks({ from: 100, to: 210, count: 36, height: [12, 30] });
    k.at({ bearing: 25, r: 868 }, (g) => g.in({ scale: [1, 1, 0.12] }, (s) => s.cylinder(190, 180, 5.4, [0, 0, 0], { color: 0xc8b088, light: 0xffd8a0, power: 0.14, wash: 'even' }, 30))); // 貝殼沙灘
    k.trees({ from: 14, to: 62, count: 64, r: [885, 930], kind: 'palm', size: [22, 38], color: 0x3c7050, light: 0xd0d880, power: 0.22 });
    k.trees({ from: 62, to: 210, count: 80, kind: 'palm', size: [18, 32], color: 0x2c5a44 });
    k.trees({ from: 14, to: 60, count: 110, r: [1160, 1330], size: [10, 20], color: 0x2c5040 });
    k.at({ bearing: -3, r: 1015, y: 21 }, (g) => {
      for (const [x, z] of [[-226, 10], [-205, -20], [-190, 24], [168, 20], [188, -12], [204, 14]] as const)
        g.in({ at: [x * 0.86, 0, z] }, (s) => { const h = 34 + s.random() * 14; s.cylinder(1.3, 0.9, h, [0, 0, 0], { color: 0x7a644c, light: 0xffd090, power: 0.4 }, 5); for (let i = 0; i < 9; i++) { const a = i * 0.7; const [c, d] = [Math.cos(a) * 13, Math.sin(a) * 13]; const leaf: Look = { color: 0x4c8a58, light: 0xd0e080, power: 0.28, wash: 'even' }; s.bar([0, h, 0], [c * 0.6, h + 4, d * 0.6], 1.2, leaf, 3); s.bar([c * 0.6, h + 4, d * 0.6], [c, h - 4, d], 0.9, leaf, 3); } });
    });
    for (const [b, r] of [[-44, 760], [-61, 830], [-15, 720]] as const)
      k.at({ bearing: b, r, turn: 20 }, (g) => { // 漁船
        g.extrude([[-13, 5], [15, 7], [11, 0], [-11, 0]], 7, [0, 0, 0], { color: 0xe8e8f0, light: 0xbfe0ff, power: 0.4, wash: 'even' });
        g.box([8, 6, 5], [-4, 5, 0], WHITE);
        g.string([-10, 15, 0], [12, 13, 0], 7, 0xe8ffe8, 3.4);
      });
    k.quay({ from: 15, to: 214 });
  },
});
