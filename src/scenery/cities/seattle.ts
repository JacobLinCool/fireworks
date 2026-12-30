import * as THREE from 'three';
import { city, shoreline, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const WHITE: Look = { color: 0xf0ece2, light: 0xfff0d8, power: 0.36 };

/** 太空針塔：三組往內收腰的雙腳，頂端張開托住飛碟形的瞭望臺 */
function needle(g: Pen) {
  // 腳離中心的距離：底部張開，在三分之二高的地方最細，再往外張開
  const lean = (y: number) => 4.2 + 13.4 * Math.max(0, 1 - y / 112) ** 1.6 + 6.2 * Math.max(0, (y - 112) / 44) ** 2;
  g.cylinder(30, 28, 4, [0, 0, 0], { color: 0x8a8c94, light: 0xffd8a8, power: 0.4 }, 32);
  const core: Look = { color: 0x9aa0ac, light: 0xffc88c, power: 0.18, wash: 'even' };
  for (let k = 0; k < 3; k++) g.in({ turn: k * 120 + 30 }, (s) => s.box([3.4, 152, 3.4], [0, 2, 2.6], core));
  for (let y = 12; y < 150; y += 9) g.cylinder(4.4, 4.4, 0.9, [0, y, 0], { ...core, power: 0.55 }, 6);
  for (let k = 0; k < 3; k++)
    g.in({ turn: k * 120 + 12 }, (s) => {
      for (const side of [-1, 1]) {
        const pos: number[] = [];
        const n = 22;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * 157, ((i + 1) / n) * 157];
          const quad = (y: number): Vec3[] => {
            const r = lean(y);
            const x = side * (1.4 + 2.4 * (1 - y / 157) + 1.8 * Math.max(0, (y - 112) / 44) ** 2);
            const [w, d] = [0.85, 1.7];
            return [[x - w, y, r + d], [x + w, y, r + d], [x + w, y, r - d], [x - w, y, r - d]];
          };
          const [p, q] = [quad(a), quad(b)];
          for (let j = 0; j < 4; j++) {
            const m = (j + 1) % 4;
            pos.push(...p[j]!, ...p[m]!, ...q[j]!, ...q[j]!, ...p[m]!, ...q[m]!);
          }
        }
        s.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { ...WHITE, wash: 'even', power: 0.36 });
      }
      for (const y of [30, 60, 84, 104, 124, 140]) s.box([6.4, 1.6, 1.6], [0, y, lean(y)], WHITE);
      s.bar([0, 60, 2], [0, 60, lean(60)], 0.8, WHITE);
    });
  // 三十公尺高的小平臺
  g.lathe([[7, 0], [15.5, 1.5], [15.5, 3.6], [6, 4.6]], [0, 29, 0], { ...WHITE, power: 0.5, wash: 'even' }, 32);
  g.lathe([[12, 0], [12, 3]], [0, 26.4, 0], { color: 0x6a5030, light: 0xffc270, power: 0.6, wash: 'even' }, 24);
  // 飛碟：下緣的放射骨架、玻璃餐廳、外伸的白環、瞭望臺與屋頂
  g.lathe([[7, 0], [12, 1.4], [17.5, 5]], [0, 149, 0], { color: 0xc8c0b0, light: 0xffd8a8, power: 0.55 }, 40);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.bar([Math.cos(a) * 7, 149.4, Math.sin(a) * 7], [Math.cos(a) * 22.4, 156.4, Math.sin(a) * 22.4], 0.45, { ...WHITE, power: 0.5 }, 3);
  }
  g.cylinder(17.6, 18.2, 3.6, [0, 154, 0], { color: 0x6a4a28, light: 0xffb45a, power: 0.8, wash: 'even' }, 40);
  g.lathe([[17, 0], [23, 0.2], [23.4, 0.9], [23, 1.6], [17, 2]], [0, 157.4, 0], { ...WHITE, power: 0.6, wash: 'even' }, 40);
  g.cylinder(16.4, 15.4, 3.4, [0, 159.2, 0], { color: 0x5a4630, light: 0xffbf70, power: 0.6, wash: 'even' }, 40);
  g.lathe([[18, 0], [18.4, 0.7], [15, 2.3], [9, 4.4], [6.4, 5.6], [5.6, 8], [4.6, 8.6], [0, 9]], [0, 162.4, 0], { color: 0xe0dccf, light: 0xffeccc, power: 0.32, wash: 'even' }, 40);
  g.cylinder(3.4, 2, 4, [0, 171, 0], WHITE, 12);
  g.cylinder(0.9, 0.25, 15, [0, 175, 0], { color: 0xffffff, light: 0xffffff, power: 1, wash: 'even' }, 6);
  g.lamps(Array.from({ length: 36 }, (_, i): Vec3 => [Math.cos((i / 36) * Math.PI * 2) * 23.6, 158.4, Math.sin((i / 36) * Math.PI * 2) * 23.6]), 0xffe0a8, 2.2);
  g.lamps([[0, 190.5, 0]], 0xff3b2a, 9, true);
}

/** 平滑的隨機起伏，0–1，用來做岩脊與雪線 */
const noise = (x: number, y: number) => {
  const hash = (a: number, b: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const rough = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 5) * 0.16;

/** 雷尼爾山：獨自矗立的大火山，山頂寬而不平，岩脊把冰河一道道隔開，左肩是小塔荷馬峰 */
function rainier(g: Pen) {
  const outline: Point[] = [[0, 636], [70, 628], [130, 590], [210, 505], [320, 405], [440, 312], [590, 214], [760, 126], [930, 54], [1120, 0]];
  const cone = (d: number) => {
    const i = Math.max(1, outline.findIndex((p) => p[0] >= d));
    if (d >= 1120) return 0;
    const [p, q] = [outline[i - 1]!, outline[i]!];
    return p[1] + ((q[1] - p[1]) * (d - p[0])) / (q[0] - p[0]);
  };
  const height = (x: number, z: number) => {
    // 右坡比左坡長，山的正面也不是正圓
    const d = Math.hypot(x > 0 ? x / 1.24 : x / 1.08, z * 1.45);
    const a = Math.atan2(z * 1.45, x);
    let h = cone(d * (0.92 + 0.2 * noise(a * 2.6 + 7, 1)));
    const slope = Math.sin(Math.PI * Math.min(1, h / 640)) ** 0.7;
    // 從山頂往下的岩脊
    h += (1 - Math.abs(rough(a * 5.4 + d * 0.0012, d * 0.0035) * 2 - 1) - 0.62) * 150 * slope;
    // 山頂三個高低不同的峰
    h += (rough(x * 0.014 + 3, z * 0.014) - 0.5) * 60 * Math.min(1, h / 450) - (x < 0 ? Math.max(0, h - 560) * 0.42 : 0);
    const peak = (cx: number, cz: number, top: number, wide: number) => top - Math.hypot(x - cx, (z - cz) * 1.2) * (top / wide);
    return Math.max(0, h, peak(-395, 90, 420, 330), peak(-150, 60, 575, 470));
  };
  const [nx, nz] = [128, 24];
  const spot = (i: number, j: number): Vec3 => {
    const x = -1230 + (i / nx) * 2640;
    const z = 800 - (j / nz) ** 0.8 * 940;
    const wobble = (noise(i * 3.7, j * 5.3) - 0.5) * 16;
    return [x + wobble, height(x + wobble, z), z];
  };
  const parts: number[][] = [[], [], [], [], []];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, b, c, d] = [spot(i, j), spot(i + 1, j), spot(i, j + 1), spot(i + 1, j + 1)];
      for (const t of [[a, b, c], [c, b, d]] as const) {
        const [x, y, z] = [0, 1, 2].map((k) => (t[0]![k]! + t[1]![k]! + t[2]![k]!) / 3) as [number, number, number];
        if (y < 1) continue;
        const angle = Math.atan2(z * 1.45, x);
        const cleaver = 1 - Math.abs(rough(angle * 5.4 + Math.hypot(x, z) * 0.0012, Math.hypot(x, z) * 0.0035) * 2 - 1);
        const s = y / 640 + (0.72 - cleaver) * 0.75 + (noise(x * 0.02, z * 0.02) - 0.5) * 0.2;
        parts[s > 0.6 ? 0 : s > 0.46 ? 1 : s > 0.34 ? 2 : s > 0.24 ? 3 : 4]!.push(...t[0]!, ...t[1]!, ...t[2]!);
      }
    }
  const looks: Look[] = [
    { color: 0xffffff, light: 0xb4c4f0, power: 0.42, wash: 'even' },
    { color: 0xd8e0f4, light: 0x9cb0e8, power: 0.31, wash: 'even' },
    { color: 0x98a6cc, light: 0x7488c8, power: 0.22, wash: 'even' },
    { color: 0x5c6a98, light: 0x5468a8, power: 0.15, wash: 'even' },
    { color: 0x38466e, light: 0x3c4e88, power: 0.1, wash: 'even' },
  ];
  parts.forEach((p, i) => p.length && g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), looks[i]));
}

/** 哥倫比亞中心：近乎全黑的玻璃樓，三片弧面高低錯開，由左到右一段段變矮 */
function columbia(g: Pen) {
  const look: Look = { color: 0x161a26, light: 0x7088c0, power: 0.07, wash: 'even', windows: { color: 0xffe4b8, on: 0.4, size: [4.2, 4.4], power: 0.66 } };
  const edge: Look = { color: 0xd0d8e8, light: 0xcfe0ff, power: 0.6, wash: 'even' };
  // 每一段的正面往內凹，兩側是平的樓角
  for (const [x, w, d, h] of [[-16, 34, 44, 274], [12, 26, 38, 222], [32, 18, 32, 168]] as const) {
    const arc = Array.from({ length: 7 }, (_, i): Point => {
      const t = i / 6;
      return [-w / 2 + w * t, -d / 2 + 6 * Math.sin(Math.PI * t)];
    });
    const plan: Point[] = [...arc, [w / 2, d / 2 - 6], [w / 2 - 5, d / 2], [-w / 2 + 5, d / 2], [-w / 2, d / 2 - 6]];
    g.in({ at: [x, 0, 0], lean: -90 }, (s) => s.extrude(plan, h, [0, 0, h / 2], look));
    g.in({ at: [x, h, 0], lean: -90 }, (s) => s.extrude(plan, 1.6, [0, 0, 0.8], edge));
    for (const s of [-1, 1]) g.box([0.9, h, 0.9], [x + (s * w) / 2, 0, d / 2 - 6], { ...edge, power: 0.24 });
  }
  g.lamps([[-26, 280, 0], [-6, 280, 0]], 0xff3b2a, 6, true);
}

/** 史密斯塔：白色老高樓，金字塔形的尖頂 */
function smithTower(g: Pen) {
  const wall: Look = { color: 0xe4dccc, light: 0xffe4b8, power: 0.4, windows: { color: 0xffdca0, on: 0.45, size: [3.6, 4.4], power: 0.7 } };
  g.box([44, 70, 34], [0, 0, 0], wall);
  g.box([22, 52, 22], [0, 70, 0], wall);
  g.cylinder(17, 14.6, 5, [0, 122, 0], { ...wall, windows: undefined }, 4);
  g.cylinder(14.6, 1.4, 30, [0, 127, 0], { color: 0xf0e8d8, light: 0xfff0d0, power: 0.7 }, 4);
  g.ball(2, [0, 158, 0], { color: 0xffffff, light: 0x80a8ff, power: 2, wash: 'even' }, 8);
}

/** 渡輪：低矮的白色船身，兩層客艙整排亮燈 */
function ferry(g: Pen) {
  const hull: Look = { color: 0xe8ece8, light: 0xfff0d8, power: 0.38, wash: 'even' };
  g.extrude([[-46, 5], [-40, 0], [40, 0], [46, 5], [44, 9], [-44, 9]], 17, [0, 0, 0], hull);
  g.box([92, 1.4, 17.6], [0, 5, 0], { color: 0x2f7a5a, light: 0x5fd0a0, power: 0.4, wash: 'even' });
  g.box([74, 4.4, 14], [0, 9, 0], { ...hull, windows: { color: 0xffdca0, on: 0.95, size: [4.4, 4.4], power: 1 } });
  g.box([60, 3.8, 12], [0, 13.4, 0], { ...hull, windows: { color: 0xffdca0, on: 0.9, size: [4, 3.8], power: 1 } });
  for (const x of [-26, 26]) g.box([8, 3, 9], [x, 17.2, 0], { ...hull, windows: { color: 0xffe8c0, on: 1, size: [3, 3], power: 0.8 } });
  g.box([5, 4.6, 5], [0, 17.2, 0], { color: 0x2f7a5a, light: 0x5fd0a0, power: 0.4 });
}

/** 碼頭：伸進水裡的長棚屋，尖山牆朝向水面 */
function pier(g: Pen) {
  g.box([48, 4, 96], [0, 0, 0], { color: 0x5a4a40, light: 0xffc88a, power: 0.25 });
  g.extrude([[-18, 0], [18, 0], [18, 9], [0, 16], [-18, 9]], 78, [0, 4, -4], { color: 0x9a4438, light: 0xffb070, power: 0.34, windows: { color: 0xffd890, on: 0.7, size: [6, 7], power: 0.7 } });
  g.string([-22, 7, 46], [22, 7, 46], 6, 0xffd9a0, 3);
}

/** 山坡上的市區：樓越往上坡越高 */
function downtown(k: Kit, from: number, to: number, count: number, r: Point, height: Point, clear: Point[]) {
  const rand = k.random;
  const colors = [0x4c5a6c, 0x5e6a78, 0x7a7470, 0x3a4658, 0x8a8478];
  for (let i = 0; i < count; i++) {
    const b = from + ((to - from) * (i + 0.2 + rand() * 0.6)) / count;
    const d = r[0] + (r[1] - r[0]) * rand();
    const w = 28 + rand() * 20;
    if (clear.some(([p, q]) => b + 1.6 > p && b - 1.6 < q)) continue;
    const h = height[0] + (height[1] - height[0]) * rand() ** 1.2;
    const look: Look = { color: colors[i % 5]!, windows: { color: i % 3 ? 0xffe0b0 : 0xe0ecff, on: 0.32 + rand() * 0.25, size: [4.2, 4.6], power: 0.75 } };
    k.at({ bearing: b, r: d, y: 4 + (d - 900) * 0.06, turn: (rand() - 0.5) * 14 }, (g) => {
      if (i % 4 === 0) g.cylinder(w * 0.6, w * 0.6, h, [0, 0, 0], look, 8);
      else {
        g.box([w, h * 0.82, w * 0.8], [0, 0, 0], look);
        g.box([w * 0.74, h * 0.18, w * 0.62], [0, h * 0.82, 0], look);
      }
      if (i % 5 === 2) g.cylinder(w * 0.5, 0, w * 0.5, [0, h, 0], { color: 0x9ac0b0, light: 0xc0ffe0, power: 0.45 }, 4);
      if (h > 140) g.lamps([[0, h + 5, 0]], 0xff3b2a, 5, true);
    });
  }
}

export default city({
  sky: { horizon: 0x2b426a },
  echo: 'mountains',
  build(k) {
    // 左端的岸線慢慢往外彎，不是一刀切斷
    const shore = (b: number) => shoreline(b) + Math.max(0, -58 - b) ** 2 * 6;
    k.land({ from: -74, to: 250, color: 0x27303a, r: shore });
    // 左邊是普吉特灣，對岸有奧林匹克山脈
    k.hills({ r: 2300, color: 0x2a3a66, rough: 0.1, ridge: [[-128, 0], [-118, 150], [-106, 240], [-98, 200], [-90, 280], [-82, 220], [-74, 170], [-62, 90], [-54, 0]] });
    k.hills({ from: 45, to: 250, r: 1900, height: 170, seed: 11, color: 0x22344e, lights: 160 });
    k.at({ bearing: 17, r: 2400, scale: 0.95 }, rainier);
    k.at({ bearing: -5, r: 975, y: 6, scale: 1.9 }, needle);
    k.at({ bearing: 35, r: 1120, y: 10 }, columbia);
    k.at({ bearing: 47, r: 1000, y: 5 }, smithTower);
    k.at({ bearing: -29, r: 905, y: -1 }, (g) => {
      g.box([170, 6, 60], [0, 0, -4], { color: 0x5a4a40, light: 0xffc88a, power: 0.25 });
      g.wheel(62, [0, 6, 0], { color: 0xf0f4ff, light: 0xb8d0ff, power: 0.7, wash: 'even' }, { cabins: 42, lamp: 0x7fb0ff, spokes: 21 });
      // 輪輻上的彩色燈條
      for (let i = 0; i < 21; i++) {
        const a = (i / 21) * Math.PI * 2;
        g.string([Math.cos(a) * 16, 75.4 + Math.sin(a) * 16, 1], [Math.cos(a) * 56, 75.4 + Math.sin(a) * 56, 1], 6, i % 3 === 0 ? 0x54e08a : i % 3 === 1 ? 0x4a9cff : 0xd0e4ff, 3.4);
      }
      g.box([46, 11, 26], [58, 6, 0], { color: 0x8a5a44, light: 0xffc080, power: 0.4, windows: { color: 0xffd890, on: 0.8, size: [6, 8], power: 0.8 } });
    });
    for (const b of [-39.5, -18, 23, 30]) k.at({ bearing: b, r: 908, y: -1 }, pier);
    k.at({ bearing: -55, r: 760, turn: 14, scale: 1.05 }, ferry);
    k.at({ bearing: 15, r: 800, turn: -10, scale: 0.9 }, ferry);
    downtown(k, 22, 62, 52, [1010, 1330], [70, 205], [[31, 39], [44.6, 49.4]]);
    downtown(k, 8, 22, 10, [960, 1050], [24, 48], []);
    downtown(k, -50, 24, 44, [1000, 1240], [34, 112], [[-9, -1], [-33, -25]]);
    k.blocks({ from: 60, to: 105, count: 30, height: [20, 80], beacon: true });
    k.blocks({ from: -60, to: -50, count: 8, height: [14, 34], roof: 'gable', width: [16, 28], colors: [0x9a9084, 0x7a8088] });
    k.blocks({ from: 105, to: 250, count: 60, height: [12, 34], width: [16, 30], roof: 'gable' });
    k.trees({ kind: 'pine', from: -61, to: -46, count: 60, size: [18, 34], r: [935, 1080], color: 0x1c3a30 });
    k.trees({ kind: 'pine', from: -16, to: 7, count: 44, size: [12, 22], r: [886, 935], color: 0x1f4034, clear: [[-7.2, -2.8]] });
    k.trees({ kind: 'pine', from: 58, to: 250, count: 150, size: [16, 34], color: 0x1c382e });
    k.quay({ from: -60, to: 250 });
  },
});
