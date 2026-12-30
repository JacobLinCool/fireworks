import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const H = 108;

/** 壺形開口的半寬。t 是高度比例：底部外張、中段收腰、上方鼓出、最頂端再收 */
const PROFILE: Point[] = [[0, 0.49], [0.05, 0.47], [0.11, 0.42], [0.18, 0.34], [0.25, 0.26], [0.33, 0.205], [0.42, 0.182], [0.51, 0.18], [0.58, 0.195], [0.64, 0.235], [0.69, 0.3], [0.74, 0.38], [0.785, 0.43], [0.825, 0.44], [0.865, 0.41], [0.9, 0.33], [0.935, 0.25], [0.965, 0.21], [1, 0.19]];
const jug = (t: number) => {
  const i = Math.max(1, PROFILE.findIndex((p) => p[0] >= t));
  const [p, q] = [PROFILE[i - 1]!, PROFILE[i]!];
  return (p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0])) * H;
};
const STEPS = Array.from({ length: 33 }, (_, i) => i / 32);

/**
 * 臺中國家歌劇院的一面外牆：灰色混凝土被一個個壺形開口切開，開口鑲著白邊、裡面是玻璃。
 * open 是第幾個開口沒有玻璃，直接看得到往內捲的白色曲牆。
 */
function facade(g: Pen, left: number, right: number, jugs: readonly { x: number; k: number; open?: boolean }[]) {
  const wall: Look = { color: 0x8c8280, light: 0xe0c8d8, power: 0.085 };
  const edge = (x: number, k: number, s: number): Point[] => STEPS.map((t) => [x + s * jug(t) * k, t * H]);
  const lines = [[[left, 0], [left, H]] as Point[], ...jugs.flatMap((j) => [edge(j.x, j.k, -1), edge(j.x, j.k, 1)]), [[right, 0], [right, H]] as Point[]];
  for (let i = 0; i < lines.length; i += 2) g.extrude([...lines[i]!, ...[...lines[i + 1]!].reverse()], 9, [0, 0, 0], wall);
  // 牆上零星的圓形小窗
  for (let i = 0; i < 42; i++) {
    const [x, y] = [left + 8 + g.random() * (right - left - 16), 8 + g.random() * (H - 16)];
    if (jugs.some((j) => Math.abs(x - j.x) < jug(y / H) * j.k + 5)) continue;
    g.in({ at: [x, y, 4.8], lean: 90 }, (p) => p.cylinder(1.1, 1.1, 0.4, [0, 0, 0], { color: 0xffe8c0, light: 0xffdca0, power: 0.8, wash: 'even' }, 8));
  }
  for (const j of jugs) {
    const white: Look = { color: 0xffffff, light: 0xfff2dc, power: 0.62, wash: 'even' };
    for (const s of [-1, 1]) g.tube(edge(j.x, j.k, s).map(([x, y]): Vec3 => [x, y, 5]), 1.5, white, { sides: 5 });
    const inside = (z: number, shrink: number, look: Look) => g.extrude([...edge(j.x, j.k * shrink, -1), ...edge(j.x, j.k * shrink, 1).reverse()], 0.6, [0, 0, z], look);
    if (j.open) {
      // 整面往內捲的白色曲牆：中間往後凹，上方收成一個暗下去的洞口
      const [cols, rows] = [18, 30];
      const pos: number[] = [];
      const index: number[] = [];
      for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
        const [t, u] = [r / rows, (c / cols) * 2 - 1];
        const bowl = 1 - Math.abs(u) ** 2.4;
        const deep = 13 + 26 * Math.exp(-(((t - 0.8) / 0.1) ** 2)) + 16 * Math.exp(-((t / 0.16) ** 2));
        pos.push(j.x + u * jug(t) * j.k, t * H, 4 - bowl * deep);
        if (r < rows && c < cols) { const a = r * (cols + 1) + c; index.push(a, a + 1, a + cols + 1, a + cols + 1, a + 1, a + cols + 2); }
      }
      const shell = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      shell.setIndex(index);
      shell.computeVertexNormals();
      g.mesh(shell, { color: 0xf4ece0, light: 0xffe4c0, power: 0.36 });
      const hole = Array.from({ length: 20 }, (_, i): Point => { const a = (i / 20) * Math.PI * 2; return [j.x + 9 + Math.cos(a) * 20, H * 0.8 + Math.sin(a) * (4.6 + 1.8 * Math.cos(a))]; });
      g.extrude(hole, 0.6, [0, 0, -22], { color: 0x5c5654, light: 0xffe0c8, power: 0.035, wash: 'even' });
      const door = Array.from({ length: 13 }, (_, i): Point => { const a = (i / 12) * Math.PI; return [j.x + Math.cos(a) * 33, 0.5 + Math.sin(a) * 16]; });
      g.extrude(door, 1, [0, 0, -9], { color: 0x3c787e, light: 0xffe0b0, power: 0.2, wash: 'even' });
      for (let c = -3; c <= 3; c++) g.box([0.9, 16 * Math.sqrt(1 - (c / 3.7) ** 2), 0.6], [j.x + c * 9, 0.5, -8.2], { color: 0x2c4448 });
    } else {
      inside(-3, 1, { color: 0x5a9aa0, light: 0xffe0b0, power: 0.32 });
      // 裡面看得到的曲面樓板與暖色燈光
      for (const [y, h] of [[8, 20], [42, 11], [66, 9]] as const) { const w = jug(y / H) * j.k * 0.94; g.box([w * 2, h, 0.6], [j.x, y, -2.2], { color: 0xffe4bc, light: 0xffc880, power: 0.5 }); }
      const frame: Look = { color: 0x2c4448, light: 0xffe0b0, power: 0.12, wash: 'even' };
      for (const t of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.94]) { const w = jug(t) * j.k; g.box([w * 2, 0.9, 0.9], [j.x, t * H, -1.2], frame); }
      for (let c = -5; c <= 5; c++) {
        const x = c * 9 * j.k;
        // 每根直櫺只畫在開口範圍內
        let start = -1;
        for (const t of [...STEPS, 2]) {
          const inIt = t <= 1 && jug(t) * j.k > Math.abs(x) + 0.5;
          if (inIt && start < 0) start = t;
          if (!inIt && start >= 0) { const top = Math.min(1, t); if (top - start > 0.02) g.box([0.8, (top - start) * H, 0.9], [j.x + x, start * H, -1.2], frame); start = -1; }
        }
      }
      for (const t of [0.05, 0.3, 0.55, 0.78]) { const w = jug(t) * j.k * 0.7; g.string([j.x - w, t * H + 6, -0.4], [j.x + w, t * H + 6, -0.4], 6, 0xffe0a8, 2.6); }
    }
  }
}

function operaHouse(g: Pen) {
  const [w, d] = [372, 170];
  g.in({ at: [0, 0, d / 2] }, (p) => facade(p, -w / 2, w / 2, [{ x: -122, k: 0.92 }, { x: -8, k: 1 }, { x: 108, k: 0.94, open: true }]));
  for (const s of [-1, 1]) g.in({ at: [(s * w) / 2, 0, 0], turn: s * 90 }, (p) => facade(p, -d / 2, d / 2, [{ x: 0, k: 0.95 }]));
  g.box([w - 8, 4, d - 8], [0, H - 5, 0], { color: 0x54505c });
  g.box([w - 10, H, 6], [0, 0, -d / 2], { color: 0x8a8488 });
  // 屋頂花園：白色煙囪般的曲面天窗，與凸出屋面的舞臺塔
  g.box([104, 20, 74], [70, H, -34], { color: 0x6a6670, light: 0xc8c0ff, power: 0.2 });
  for (const [x, z, k] of [[-140, 20, 1], [-84, -20, 1.3], [-28, 26, 1.1], [138, 30, 1]] as const) g.lathe([[17, 0], [11, 3], [8.5, 8], [9, 13], [12, 16.5]].map(([r, y]) => [r! * k, y! * k] as const), [x, H - 1, z], { color: 0xf8f4ee, light: 0xfff0d8, power: 0.5 }, 16);
  g.box([w + 6, 2.4, 1.6], [0, H - 1, d / 2 + 5], { color: 0xd8d2cc, light: 0xffeed8, power: 0.55, wash: 'even' });
  // 廣場與水池邊的地燈
  g.box([w + 60, 3, 60], [0, -3, d / 2 + 32], { color: 0xb8b0a8, light: 0xffe0b8, power: 0.3 });
  g.string([-w / 2 - 20, 3, d / 2 + 56], [w / 2 + 20, 3, d / 2 + 56], 26, 0xffe6bc, 3);
}

/** 高美濕地的風力發電機 */
function turbine(g: Pen, spin: number) {
  const look: Look = { color: 0xf0f4fa, light: 0xc4d8ff, power: 0.42, wash: 'even' };
  g.cylinder(4.6, 2.6, 150, [0, 0, 0], look, 8);
  g.box([5.6, 6, 15], [0, 148, 0], look);
  g.ball(3.4, [0, 151, 9], look, 8);
  for (let b = 0; b < 3; b++) g.in({ at: [0, 151, 9], tilt: spin + b * 120 }, (p) => p.extrude([[-1.2, 0], [3.4, 12], [2.2, 34], [0.5, 74], [-0.7, 74]], 1, [0, 0, 0], look));
  g.lamps([[0, 158, 0]], 0xff3b2a, 7, true);
}

/** 七期的豪宅與商辦：直條窗帶、層層退縮的頂冠 */
function tower(g: Pen, h: number, w: number, kind: number) {
  const skin = [0x6a6270, 0x3e5468, 0x7c7066, 0x4c5a74][kind]!;
  const crown = [0xffd08a, 0x9fdcff, 0xffb868, 0xf4e4ff][kind]!;
  const look: Look = { color: skin, light: crown, power: 0.13, windows: { color: kind === 1 ? 0xe4f2ff : 0xffdca4, on: 0.42, size: kind % 2 ? [4, 4.6] : [6, 4.6], power: 0.85 } };
  g.box([w * 1.3, 18, w * 1.1], [0, 0, 0], { ...look, power: 0.35, windows: { ...look.windows, on: 0.85 } });
  g.box([w, h, w * 0.8], [0, 0, 0], look);
  for (const x of [-w / 2, -w / 6, w / 6, w / 2]) g.box([1.6, h + 4, 2], [x, 0, w * 0.4 + 0.6], { color: skin, light: crown, power: 0.5, wash: 'down' });
  if (kind === 0) {
    g.box([w * 0.74, 14, w * 0.6], [0, h, 0], { ...look, power: 0.7, wash: 'even' });
    g.box([w * 0.46, 12, w * 0.4], [0, h + 14, 0], { color: skin, light: crown, power: 1.1, wash: 'even' });
  } else if (kind === 1) g.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, 24], [-w / 2, 6]], w * 0.7, [0, h, 0], { color: skin, light: crown, power: 0.8, wash: 'even' });
  else if (kind === 2) { g.cylinder(w * 0.62, w * 0.3, 17, [0, h, 0], { color: skin, light: crown, power: 0.8, wash: 'even' }, 4); g.bar([0, h + 17, 0], [0, h + 38, 0], 1.2, { color: 0xffffff, light: crown, power: 1 }); }
  else for (const x of [-w / 2 + 3, w / 2 - 3]) g.box([6, 20, w * 0.7], [x, h, 0], { color: skin, light: crown, power: 0.9, wash: 'even' });
  g.lamps([[0, h + 42 * (kind === 2 ? 1 : 0.66), 0]], 0xff3b2a, 6, true);
}

export default city({
  sky: { horizon: 0x33406c },
  echo: 'skyline',
  build(k) {
    k.land({ from: -20, to: 268, color: 0x2c303e });
    k.at({ bearing: -1, r: 1085, y: 5, turn: 7, scale: 1.24 }, operaHouse);
    // 歌劇院兩旁與後方的七期高樓
    const line: [number, number, number, number, number][] = [
      [-17.5, 1130, 176, 34, 2], [-13.6, 1250, 250, 38, 0], [-9.4, 1290, 206, 36, 3], [-4.8, 1330, 222, 38, 1], [2.4, 1340, 206, 36, 0], [6, 1310, 268, 40, 2], [11.2, 1330, 216, 38, 1], [15, 1270, 292, 42, 3], [17.4, 1080, 190, 36, 0],
      [21, 1180, 246, 40, 1], [24.4, 1040, 208, 38, 2], [28, 1150, 300, 44, 0], [31.6, 1030, 178, 36, 3], [35, 1140, 252, 40, 1], [38.6, 1020, 216, 38, 0], [42.4, 1130, 190, 38, 2], [46, 1030, 238, 40, 3], [50, 1140, 204, 38, 1], [54, 1020, 172, 36, 0], [58.4, 1100, 226, 40, 2], [63, 1010, 160, 36, 1], [68, 1090, 194, 38, 0], [73, 1000, 150, 36, 3], [79, 1060, 176, 38, 2],
    ];
    for (const [b, r, h, w, kind] of line) k.at({ bearing: b, r, y: 5, turn: (k.random() - 0.5) * 18 }, (g) => tower(g, h, w, kind));
    k.blocks({ from: 16, to: 110, count: 60, r: [895, 1010], height: [18, 58], windows: { color: 0xffe0b4, on: 0.5 } });
    k.blocks({ from: 60, to: 110, count: 26, r: [1000, 1250], height: [60, 150], bias: 1.2, beacon: true });
    k.blocks({ from: 110, to: 266, count: 80, height: [20, 96] });
    k.hills({ from: 30, to: 270, r: 2200, height: 380, seed: 19, color: 0x27365f }); // 東邊的山
    // 左邊是高美濕地：淺水上露出泥灘與草叢，遠處一排風機
    const mud: Look = { color: 0x3a4438, light: 0x9fb890, power: 0.05, wash: 'even' };
    for (let i = 0; i < 150; i++) k.at({ bearing: -96 + k.random() * 72, r: 640 + k.random() ** 0.8 * 560, turn: (k.random() - 0.5) * 20 }, (g) => {
      const l = 18 + g.random() * 66;
      g.mesh(new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(l, 1.5, 7 + g.random() * 11), mud);
      if (g.random() < 0.55) for (let n = 0; n < 7; n++) g.in({ at: [(g.random() - 0.5) * l * 1.4, 1, (g.random() - 0.5) * 9], tilt: (g.random() - 0.5) * 24 }, (p) => p.cylinder(0.9, 0, 5 + p.random() * 5, [0, 0, 0], { color: 0x5a8050, light: 0xc8e0a0, power: 0.12, wash: 'even' }, 3));
    });
    k.land({ from: -98, to: -23, r: 1420, height: 9, color: 0x26323a });
    for (let i = 0; i < 9; i++) k.at({ bearing: -89 + i * 7.7, r: 1430 + (i % 3) * 50, y: 6, turn: 10 }, (g) => turbine(g, 14 + i * 37));
    for (let i = 0; i < 6; i++) k.at({ bearing: -83 + i * 10.5, r: 1980, y: 6, turn: 10 }, (g) => turbine(g, 60 + i * 23));
    k.lamps(Array.from({ length: 62 }, (_, i): Vec3 => { const a = ((-97 + i * 1.2) * Math.PI) / 180; return [Math.sin(a) * 1412, 14, -Math.cos(a) * 1412]; }), 0xffc07a, 3.4);
    // 伸進濕地的木棧道，盡頭是觀景平臺
    for (let i = 0; i < 26; i++) k.at({ bearing: -29 - i * 0.92, r: 885 - i * 5.5, turn: 26 }, (g) => {
      const wood: Look = { color: 0x8a6e54, light: 0xffc080, power: 0.35, wash: 'even' };
      g.box([20, 1.3, 7], [0, 6, 0], wood);
      g.box([20, 0.7, 0.7], [0, 10.4, 3.2], wood);
      for (const x of [-9, 0]) g.box([1, 11, 1], [x, -1, 3.2], wood);
      if (i % 2) g.lamps([[0, 12, 3]], 0xffcf90, 3.2);
    });
    k.at({ bearing: -53.6, r: 744 }, (g) => g.cylinder(17, 17, 1.6, [0, 6, 0], { color: 0x8a6e54, light: 0xffc080, power: 0.4, wash: 'even' }, 8));
    k.land({ from: -30, to: -20, r: 905, color: 0x2c303e });
    k.blocks({ from: -29, to: -19, count: 12, r: [935, 1150], height: [18, 70] });
    k.trees({ from: -28, to: 16, count: 40, r: [878, 900], size: [11, 18], light: 0xffd090, power: 0.16, clear: [[-12, 11]] });
    k.trees({ from: 16, to: 266, count: 110 });
    k.quay({ from: -29, to: 266 });
  },
});
