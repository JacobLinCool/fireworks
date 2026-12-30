import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** 固定的雜訊，讓岩石表面有自然的凹凸 */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [s(x - i), s(y - j)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}

/** 三仙臺的八拱橋：橋面跟著拱一起起伏，像海龍的背，拱與拱在橋墩上相接 */
function dragonBridge(g: Pen) {
  const skin: Look = { color: 0xb8d8d4, light: 0xa8f0e8, power: 0.5 };
  const edge: Look = { color: 0xd8f0ec, light: 0xe0fff4, power: 0.95, wash: 'even' };
  const rail: Look = { color: 0xd86a4a, light: 0xffa070, power: 0.6, wash: 'even' };
  const span = 66;
  const foot = 17;
  const rise = 27;
  const n = 14;
  for (let k = 0; k < 8; k++)
    g.in({ at: [(3.5 - k) * span, 0, 0] }, (s) => {
      const top = (t: number): Point => [t * span * 0.5, foot + 7 + rise * (1 - t * t)];
      const low = (t: number): Point => [t * span * 0.44, foot + (rise - 0.5) * (1 - t * t) ** 0.9];
      const ts = Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1);
      s.extrude([...ts.map(low), ...ts.map(top).reverse()], 12, [0, 0, 0], skin);
      for (const z of [-6.4, 6.4]) {
        s.tube(ts.map((t): Vec3 => [top(t)[0], top(t)[1], z]), 0.8, edge);
        s.tube(ts.map((t): Vec3 => [top(t)[0], top(t)[1] + 6, z]), 0.7, rail);
        for (const t of ts) s.bar([top(t)[0], top(t)[1], z], [top(t)[0], top(t)[1] + 6, z], 0.5, rail, 3);
      }
      s.lamps(ts.filter((_, i) => i % 4 === 3).map((t): Vec3 => [top(t)[0], top(t)[1] + 7, 7]), 0xffe0a0, 3);
      if (k < 7) { s.box([9, foot + 3, 13], [-span / 2, -2, 0], skin); s.box([15, 5, 19], [-span / 2, -2, 0], { color: 0x8a8c88, light: 0xa8f0e8, power: 0.3 }); }
    });
  // 兩端的引道階梯
  for (const s of [-1, 1]) g.extrude([[0, 0], [s * 46, 0], [s * 46, 6], [0, foot + 7]], 12, [s * 4 * span, 0, 0], skin);
}

/** 一座岩峰：下緩上陡的火山岩，岩壁在上、草坡在下 */
function crag(g: Pen, w: number, h: number, d: number, seed: number, lean = 0) {
  const n = 40;
  const m = 16;
  const p = (i: number, j: number): Vec3 => {
    const a = ((i % n) / n) * Math.PI * 2;
    const t = j / m;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = (1 - t ** 1.9) ** 0.56 * (1 - 0.18 * t) * (1 + 0.24 * noise(c * 1.7 + seed, s * 1.7 + t * 2) + 0.17 * noise(c * 4 + seed, s * 4 + t * 6) + 0.07 * noise(c * 11, s * 11 + t * 15));
    return [c * w * r + lean * t * w, h * t * (1 + 0.1 * noise(c * 2 + seed, s * 2) * t), s * d * r];
  };
  // 由裸岩到草分成七階，交界才不會有鋸齒
  const tones: number[][] = Array.from({ length: 7 }, () => []);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)];
      for (const [k, t] of [[b, a, c], [b, c, e]].entries()) {
        const [u, v, w2] = t.map((q) => new THREE.Vector3(...q)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
        const flat = Math.abs(v.sub(u).cross(w2.sub(u)).normalize().y);
        // 越平緩草越多，山腳也多半是草，陡壁露出火山岩
        const green = flat * 1.4 + 0.02 + 0.5 * Math.max(0, 0.3 - j / m) + 0.42 * noise(i * 0.5 + seed, j * 0.45) + 0.16 * (hash(i * 2 + k, j) - 0.5);
        tones[Math.max(0, Math.min(6, Math.floor(green * 7)))]!.push(...t.flat());
      }
    }
  const make = (l: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
  const mix = (x: number, y: number, t: number) => new THREE.Color(x).lerp(new THREE.Color(y), t).getHex();
  tones.forEach((l, i) => { if (l.length) g.mesh(make(l), { color: mix(0x68645a, 0x38583c, i / 6), light: mix(0xd8ccb0, 0x98b880, i / 6), power: 0.13 - i * 0.008, wash: 'even' }); });
}

/** 三仙臺島：低平的珊瑚礁平台上立著三座岩峰，兩大一小 */
function island(g: Pen) {
  const n = 44;
  const ring = (k: number, y: number) => Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * Math.PI * 2; const r = k * (1 + 0.12 * noise(Math.cos(a) * 3, Math.sin(a) * 3)); return [Math.cos(a) * 235 * r, y, Math.sin(a) * 105 * r]; });
  const rings = [ring(1.08, -3), ring(1, 6), ring(0.9, 9), ring(0.5, 18)];
  const low: number[] = [];
  const green: number[] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; const [a, b, c, d] = [rings[j]![i]!, rings[j]![e]!, rings[j + 1]![i]!, rings[j + 1]![e]!]; (j ? green : low).push(...b, ...a, ...c, ...b, ...c, ...d); }
  for (let i = 0; i < n; i++) green.push(...rings[3]![(i + 1) % n]!, ...rings[3]![i]!, 0, 20, 0);
  const make = (l: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
  g.mesh(make(low), { color: 0x5c5248, light: 0xffc890, power: 0.13, wash: 'even' });
  g.mesh(make(green), { color: 0x3c5c3c, light: 0xb0c878, power: 0.12, wash: 'even' });
  g.in({ at: [24, 8, -10] }, (s) => crag(s, 104, 158, 56, 3.1, 0.14));
  g.in({ at: [-108, 8, -14] }, (s) => { crag(s, 88, 128, 52, 8.4, 0.04); s.in({ at: [6, 84, 0] }, (q) => crag(q, 26, 78, 24, 5.5, -0.1)); }); // 左峰頂上有一根突起的岩柱
  g.in({ at: [-184, 6, 14] }, (s) => crag(s, 34, 66, 28, 14.2, -0.1));
  for (let i = 0; i < 34; i++) { const a = g.random() * 6.28; const r = 0.98 + g.random() * 0.24; g.in({ at: [Math.cos(a) * 235 * r, -1, Math.sin(a) * 105 * r], scale: [1.7, 0.7, 1] }, (s) => s.mesh(new THREE.IcosahedronGeometry(5 + g.random() * 9, 0), { color: 0x5c5248, light: 0xffc890, power: 0.1 })); }
}

/** 熱氣球：一瓣瓣不同顏色的球囊，燃燒器把裡面照亮 */
function balloon(g: Pen, colors: number[], r: number) {
  const profile: Point[] = [[0.16, 0], [0.34, 0.2], [0.68, 0.56], [0.93, 0.94], [1, 1.28], [0.95, 1.62], [0.76, 1.94], [0.42, 2.18], [0, 2.26]];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length]!;
    g.mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x * r, y * r)), 2, (i / n) * Math.PI * 2, (Math.PI * 2) / n), { color: c, light: c, power: 0.72 }, [0, r * 0.42, 0]);
  }
  g.box([r * 0.24, r * 0.18, r * 0.24], [0, 0, 0], { color: 0x9a6a3c, light: 0xffb060, power: 0.6, wash: 'even' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.bar([x * r * 0.11, r * 0.16, z * r * 0.11], [x * r * 0.14, r * 0.46, z * r * 0.14], 0.5, { color: 0x6a5a4a }, 3);
  g.lamps([[0, r * 0.4, r * 0.18]], 0xffc060, r * 0.4);
}

export default city({
  sky: { horizon: 0x28426e },
  echo: 'mountains',
  build(k) {
    const land = { color: 0x2c4038 };
    k.land({ from: 24, to: 292, ...land });
    // 海岸山脈在右邊與背後，左邊是太平洋
    k.hills({ r: 1900, ridge: [[18, 20], [28, 170], [38, 270], [48, 360], [57, 300], [68, 420], [80, 340], [94, 390], [112, 260], [140, 200], [170, 230], [200, 150], [240, 180], [272, 90], [292, 10]], rough: 0.05, seed: 12, color: 0x25405c, lights: 60 });
    k.hills({ r: 1420, ridge: [[30, 20], [42, 110], [56, 90], [70, 150], [88, 110], [108, 60]], rough: 0.06, seed: 5, color: 0x22423f });
    // 橋從右岸斜斜通往外海的島，近的拱大、遠的拱小
    k.at({ bearing: -0.5, r: 1130, turn: -45, scale: 1.5 }, dragonBridge);
    k.at({ bearing: -22.5, r: 1510, turn: -4, scale: 1.38 }, island);
    // 右岸的礁岩岬角
    k.at({ bearing: 21.5, r: 962, y: 1 }, (g) => { crag(g, 84, 30, 60, 21, 0); g.in({ at: [80, 0, -14] }, (s) => crag(s, 90, 48, 70, 27, 0)); });
    for (let i = 0; i < 26; i++) k.at({ bearing: -10 + i * 1.05, r: 950 + ((i * 53) % 240), turn: i * 40 }, (g) => g.in({ at: [0, -2, 0], scale: [1.8, 0.6, 1] }, (s) => s.mesh(new THREE.IcosahedronGeometry(6 + ((i * 7) % 9), 0), { color: 0x5c5248, light: 0xa8e0d8, power: 0.12, wash: 'even' })));
    // 鹿野高台的熱氣球：有的停在草地上，有的升空
    k.at({ bearing: 52, r: 985 }, (g) => g.lathe([[330, 0], [260, 9], [170, 14], [0, 16]], [0, 3, 60], { color: 0x4a7044, light: 0xa8c880, power: 0.07, wash: 'even' }, 30));
    const sets: [number, number, number, number, number[]][] = [
      [38, 930, 18, 33, [0xff5a48, 0xffd050]], [43.5, 960, 108, 29, [0x58b8ff, 0xf8f8ff, 0x3868e8]], [49, 915, 18, 36, [0xffc838, 0xff7830, 0xe83848]],
      [55, 990, 165, 26, [0xf060b0, 0xffe0f0]], [59, 930, 18, 33, [0x60d078, 0xf8f060]], [66, 960, 86, 30, [0xb070ff, 0x60d8ff, 0xffffff]], [72, 940, 15, 35, [0xff6858, 0xffffff]], [81, 990, 128, 27, [0xffa030, 0x9040d0]],
      [34, 1130, 185, 25, [0xff8a40, 0xfff0a0, 0x38b0a0]],
    ];
    for (const [bearing, r, y, size, colors] of sets) k.at({ bearing, r, y }, (g) => balloon(g, colors, size));
    k.blocks({ from: 62, to: 118, count: 40, r: [1090, 1250], height: [10, 26], roof: 'gable', roofColor: 0x5c4444, colors: [0xa89a88, 0x8a7a70], windows: { color: 0xffc880, on: 0.5 } });
    k.blocks({ from: 118, to: 285, count: 60, height: [10, 26], roof: 'gable', roofColor: 0x5c4444 });
    k.trees({ from: 27, to: 90, count: 130, r: [1130, 1330], size: [14, 30], color: 0x2a5444 });
    k.trees({ from: 86, to: 290, count: 110, kind: 'palm', size: [16, 28], color: 0x2c5a44 });
    k.quay({ from: 34, to: 290, step: 2.4 });
    for (const [b, r, y] of [[-46, 820, 0], [-60, 940, 0], [-74, 880, 0], [-36, 1500, 0]] as const)
      k.at({ bearing: b, r, y, turn: 16 }, (g) => { // 夜釣的漁船
        g.extrude([[-14, 5], [17, 8], [12, 0], [-12, 0]], 8, [0, 0, 0], { color: 0xe8ecf4, light: 0xc8e8ff, power: 0.4, wash: 'even' });
        g.box([9, 7, 6], [-5, 5, 0], { color: 0xf0f0f4, light: 0xffe8c0, power: 0.7 });
        g.string([-11, 17, 0], [14, 15, 0], 8, 0xe0fff0, 3.8);
      });
  },
});
