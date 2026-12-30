import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const GRANITE: Look = { color: 0xb9b6ad, light: 0xffe0b4, power: 0.42 };
const GRANITE_DARK: Look = { color: 0x8d8a84, light: 0xffd9a8, power: 0.24 };
const RED: Look = { color: 0xb8281e, light: 0xff5a3a, power: 0.6 };
const GLAZE: Look = { color: 0xa8984a, light: 0xf0cc6a, power: 0.26, wash: 'even' };
const BEAM: Look = { color: 0x3f8f98, light: 0x8fe0e0, power: 0.4, wash: 'even' };
const GLOW: Look = { color: 0x6a4020, light: 0xffb35c, power: 0.85, wash: 'even' };

/** 莒光樓：花崗石城座、退縮的紅柱樓閣，上面是山牆朝前的黃綠琉璃瓦歇山頂 */
function juguang(g: Pen) {
  for (let i = 0; i < 6; i++) g.box([286 - i * 7, 2.6, 118 - i * 7], [0, i * 2.6, 22 - i * 3.5], { ...GRANITE_DARK, power: 0.16 + i * 0.03 });
  g.in({ at: [0, 15, 0] }, (s) => {
    // 主體往上微微收分，中段往前凸
    s.cylinder(142, 137, 78, [0, 0, -12], { ...GRANITE, power: 0.34 }, 4);
    s.box([204, 5, 204], [0, 0, -12], GRANITE_DARK);
    s.extrude([[-56, 0], [56, 0], [53, 80], [-53, 80]], 26, [0, 0, 84], GRANITE, [
      [[-10, 0.1], [10, 0.1], [10, 16], [7.5, 22], [0, 26], [-7.5, 22], [-10, 16]],
      Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2) * 7, 58 + Math.sin((i / 16) * Math.PI * 2) * 7] as const),
    ]);
    s.box([22, 27, 2], [0, 0, 89], { ...GLOW, power: 0.6 });
    s.box([16, 16, 2], [0, 50, 89], { ...GLOW, power: 0.7 });
    s.tube(Array.from({ length: 16 }, (_, i): Vec3 => [Math.cos((i / 16) * 6.283) * 8, 58 + Math.sin((i / 16) * 6.283) * 8, 97.4]), 1, GRANITE, { closed: true });
    s.tube([[-12, 0, 97.4], [-12, 17, 97.4], [-8.6, 24.5, 97.4], [0, 28.6, 97.4], [8.6, 24.5, 97.4], [12, 17, 97.4], [12, 0, 97.4]], 1.3, GRANITE, { sides: 4 });
    for (let i = -8; i <= 8; i++) s.box([3, 2.6, 1.6], [i * 6.2, 74.6, 97.6], GRANITE);
    for (const x of [-54, -22, 22, 54]) s.box([3.4, 76, 1.6], [x * 0.97, 0, 97.4], { ...GRANITE, power: 0.3 });
    for (const x of [-98, -62, 62, 98]) s.box([4, 77, 1.8], [x * 0.985, 0, 88.6], { ...GRANITE, power: 0.28 });
    for (const y of [46, 78]) s.box([116 - y * 0.05, 2.4, 29], [0, y, 84], GRANITE_DARK);
    for (const x of [-36, 36, -80, 80])
      for (const y of [14, 54]) {
        const z = Math.abs(x) > 50 ? 87 : 97.4;
        s.box([12, 17, 1.6], [x, y, z], { color: 0xd8d2c4, light: 0xffe0b4, power: 0.5 });
        s.box([8.5, 13, 1.8], [x, y + 2, z + 0.5], { ...GLOW, power: 0.7 });
        // 紅色的格子窗櫺
        for (const e of [-2.7, 0, 2.7]) s.box([0.7, 13, 2.4], [x + e, y + 2, z + 0.6], { ...RED, power: 0.35 });
        for (const e of [3.4, 6.6, 9.8]) s.box([8.5, 0.7, 2.4], [x, y + 2 + e, z + 0.6], { ...RED, power: 0.35 });
      }
    // 女兒牆的石欄杆
    s.box([200, 3, 200], [0, 78, -12], GRANITE_DARK);
    s.box([112, 3, 30], [0, 80, 84], GRANITE_DARK);
    for (const [w, x, z] of [[46, -78, 87], [46, 78, 87], [110, 0, 97]] as const) {
      s.box([w, 2, 2], [x, 90, z], GRANITE);
      for (let i = 0; i <= w / 9; i++) s.box([2.6, 12, 2.6], [x - w / 2 + (i * w) / Math.floor(w / 9), 81, z], GRANITE);
    }
    for (const x of [-99, 99]) {
      s.box([2, 2, 196], [x, 90, -12], GRANITE);
      for (let i = 0; i <= 14; i++) s.box([2.6, 12, 2.6], [x, 81, -108 + i * 14], GRANITE);
    }
    // 樓閣：紅柱、彩繪額枋
    s.box([116, 36, 116], [0, 81, -8], { color: 0x7a3a2a, light: 0xff9a50, power: 0.45, windows: { color: 0xffd48a, on: 0.95, size: [9.6, 18], power: 0.7 } });
    for (const z of [-74, 62]) for (let i = 0; i < 6; i++) s.cylinder(2.7, 2.5, 36, [-65 + i * 26, 81, z], RED, 8);
    for (const x of [-65, 65]) for (let i = 1; i < 5; i++) s.cylinder(2.7, 2.5, 36, [x, 81, -74 + i * 27], RED, 8);
    s.box([138, 9, 142], [0, 108, -6], BEAM);
    s.box([139, 2.4, 143], [0, 106.5, -6], RED);
    s.box([139.5, 2, 143.5], [0, 115.5, -6], RED);
    s.box([26, 9, 2], [0, 107.5, 67], { color: 0x203058, light: 0xffd070, power: 0.1, wash: 'even' });
    roof(s);
  });
}

/** 屋簷：四面斜坡往內凹、四角翹起，中間留空給上面的山牆 */
function skirt(g: Pen, w: number, d: number, run: number, rise: number, at: Vec3, look: Look, lift: number) {
  const side = 8;
  const steps = 4;
  const pos: number[] = [];
  const ring = (t: number, drop = 0) => {
    const [x, z] = [w / 2 - run * t, d / 2 - run * t];
    const c = [[-x, z], [x, z], [x, -z], [-x, -z]] as const;
    return c.flatMap((p, i) => Array.from({ length: side }, (_, k): Vec3 => {
      const q = c[(i + 1) % 4]!;
      const s = k / side;
      return [p[0] + (q[0] - p[0]) * s, rise * t ** 1.4 + lift * (1 - t) ** 2 * Math.abs(s * 2 - 1) ** 3 - drop, p[1] + (q[1] - p[1]) * s];
    }));
  };
  const band = (a: Vec3[], b: Vec3[]) => a.forEach((p, i) => {
    const k = (i + 1) % a.length;
    pos.push(...p, ...a[k]!, ...b[i]!, ...b[i]!, ...a[k]!, ...b[k]!);
  });
  for (let i = 0; i < steps; i++) band(ring(i / steps), ring((i + 1) / steps));
  band(ring(0, 2.2), ring(0));
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look, at);
  pos.length = 0;
  band(ring(0, 2.2), ring(0.45, rise * 0.45 ** 1.4 + 3));
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xa82a20, light: 0xff5a38, power: 0.6, wash: 'even' }, at);
}

function roof(s: Pen) {
  skirt(s, 176, 176, 46, 17, [0, 120, -6], GLAZE, 7);
  s.in({ at: [0, 134, -6], turn: 90 }, (r) => r.gable(126, 41, 104, [0, 0, 0], GLAZE));
  // 十字交叉的另一道屋脊，兩側也有山牆
  s.in({ at: [0, 134, -6] }, (r) => r.gable(112, 40, 100, [0, 0, 0], { ...GLAZE, power: 0.18 }));
  s.bar([-58, 175, -6], [58, 175, -6], 2, { ...GLAZE, power: 0.55 }, 5);
  for (const x of [-1, 1]) {
    s.in({ at: [x * 56.6, 137, -6], turn: 90 }, (r) => r.extrude([[-38, 0], [38, 0], [0, 30]], 1, [0, 0, 0], { color: 0x86d6dc, light: 0xa8f4ff, power: 0.34 }));
    for (const k of [-1, 1]) s.bar([x * 58, 175, -6], [x * 58, 133.5, -6 + k * 51], 1.8, { ...GLAZE, power: 0.5 }, 5);
    s.cylinder(2.6, 0.6, 8, [x * 57, 175, -6], { ...GLAZE, power: 0.8 }, 6);
    for (const i of [1, 2, 3, 4]) s.bar([x * i * 12.5, 172, -3.5], [x * i * 12.5, 135, 43], 0.5, { ...GLAZE, power: 0.4 }, 3);
  }
  // 朝前的山牆，漆成水藍色
  for (const z of [57.6, -69.6]) {
    s.extrude([[-40, 0], [40, 0], [0, 31.5]], 1, [0, 137, z], { color: 0x86d6dc, light: 0xa8f4ff, power: 0.34 });
    for (const k of [-1, 1]) {
      s.bar([0, 175.5, z + 1], [k * 53, 133.5, z + 1], 2, { ...GLAZE, power: 0.6 }, 5);
      s.bar([0, 171, z + 1.4], [k * 46, 135, z + 1.4], 1.3, RED, 4);
    }
    s.box([86, 2.6, 2], [0, 134.6, z + 1.4], { ...GLAZE, power: 0.55 });
  }
  // 屋面的瓦壟
  for (let i = -10; i <= 10; i++) {
    // 靠近屋角的瓦壟從垂脊開始，不能懸在另一面屋頂上
    const z = Math.max(40.6, Math.abs(i * 6.6) - 6);
    s.bar([i * 6.6, 120.6 + 17 * Math.min(1, (82 - z) / 46) ** 1.4, z], [i * 7.4, 120.6 + Math.abs(i / 11) ** 3 * 5, 82.4], 0.5, { ...GLAZE, power: 0.4 }, 3);
  }
  s.bar([0, 176, -72], [0, 176, 60], 2.2, { ...GLAZE, power: 0.6 }, 5);
  for (const z of [-71, 59]) s.cylinder(2.8, 0.6, 9, [0, 176, z], { ...GLAZE, power: 0.8 }, 6);
  for (const x of [-1, 1]) {
    s.bar([x * 44, 136, 40], [x * 88, 127.6, 82], 1.5, { ...GLAZE, power: 0.55 }, 5);
    for (let i = 0; i < 4; i++) s.ball(1.7, [x * (86 - i * 6), 129.5 + i * 1.1, 80 - i * 5.6], { ...GLAZE, power: 0.8 }, 5);
  }
}

/** 風獅爺：直立的石獅，披紅色披風 */
function windLion(g: Pen) {
  const stone: Look = { color: 0xc4b49a, light: 0xffd9a4, power: 0.5 };
  const dark: Look = { color: 0x5a4c40, light: 0xffc080, power: 0.1 };
  const cape: Look = { color: 0xc01e2a, light: 0xff3038, power: 0.55 };
  g.box([62, 7, 62], [0, 0, 0], GRANITE_DARK);
  g.box([46, 24, 46], [0, 7, 0], { ...GRANITE, power: 0.36 });
  g.box([50, 3, 50], [0, 31, 0], GRANITE);
  g.in({ at: [0, 34, 0] }, (s) => {
    s.in({ scale: [1, 1, 0.8] }, (b) => b.lathe([[14, 0], [15, 6], [13.5, 20], [14.5, 34], [15.5, 52], [14, 66], [12, 74]], [0, 0, 0], stone, 14));
    for (const x of [-8, 8]) {
      s.box([10, 7, 10], [x, 0, 9], stone);
      s.ball(7.5, [x, 14, 6], stone, 10);
      // 兩手垂放在胸腹前
      s.tube([[x * 1.6, 60, 4], [x * 1.7, 48, 12], [x * 0.7, 42, 14]], 3.2, stone, { smooth: true, sides: 7, segments: 8 });
      s.ball(3.8, [x * 0.65, 42, 14.5], stone, 8);
    }
    // 頭：方正的額頭、突出的吻部、張開的大嘴
    s.in({ at: [0, 82, 2], scale: [1.12, 0.95, 0.95] }, (h) => h.ball(15.5, [0, 0, 0], stone, 16));
    s.in({ at: [0, 77, 13], scale: [1.35, 0.8, 0.85] }, (h) => h.ball(8.6, [0, 0, 0], stone, 12));
    s.box([16, 2.6, 5], [0, 72.5, 16.6], dark);
    s.box([13, 1.4, 5], [0, 75.2, 17], { ...stone, power: 0.9 });
    s.ball(3, [0, 82.5, 19.5], stone, 8);
    for (const x of [-7.4, 7.4]) {
      s.ball(4, [x, 87, 13], stone, 10);
      s.ball(1.5, [x, 86.6, 16.3], { ...dark, color: 0x7a6a58 }, 8);
      s.tube([[x * 0.3, 91, 15], [x, 93.4, 14.5], [x * 1.8, 90.5, 11]], 1.5, stone, { smooth: true, segments: 6 });
      s.in({ at: [x * 1.95, 91.5, 1], tilt: x > 0 ? -38 : 38, scale: [1, 1.35, 0.7] }, (e) => e.ball(3.9, [0, 0, 0], stone, 8));
    }
    // 捲曲的鬃毛
    for (let i = 0; i < 13; i++) {
      const a = (i / 12) * Math.PI;
      s.ball(3.4, [Math.cos(a) * 17, 80 + Math.sin(a) * 15, -2], stone, 7);
    }
    capeOf(s, cape);
  });
}

function capeOf(s: Pen, look: Look) {
  const pos: number[] = [];
  const n = 18;
  const p = (u: number, v: number) => {
    const a = Math.PI * (-0.18 + 1.36 * u) + Math.PI;
    const r = 15.5 + 2 + v * 9 + Math.sin(u * 34) * 1.4 * v;
    return [Math.cos(a) * r * 1.08, 69 - v * 60, -Math.abs(0) + -Math.sin(a) * -r * 0.9 - 1] as const;
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const [a, b, c, d] = [p(i / n, j / 4), p((i + 1) / n, j / 4), p(i / n, (j + 1) / 4), p((i + 1) / n, (j + 1) / 4)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  s.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  s.tube(Array.from({ length: 13 }, (_, i): Vec3 => [Math.cos((i / 12) * Math.PI * 2) * 15.6, 69 + Math.sin((i / 12) * Math.PI * 2) * -1.5, Math.sin((i / 12) * Math.PI * 2) * 13.5]), 1.9, look, { sides: 5 });
  s.ball(3.4, [0, 67, 14], look, 8);
}

/** 閩南屋頂：屋脊中間低、兩端往上翹，屋面往內凹 */
function minnanRoof(g: Pen, w: number, h: number, d: number, at: Vec3, tail: boolean) {
  const nu = 8;
  const nv = 6;
  const bend = tail ? w * 0.075 : w * 0.02;
  const p = (u: number, v: number) => [(u * w) / 2, h * (1 - Math.abs(v)) ** 1.25 + bend * Math.abs(u) ** 2.4, (v * d) / 2] as const;
  const pos: number[] = [];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [u, v, s, t] = [-1 + (i * 2) / nu, -1 + (j * 2) / nv, -1 + ((i + 1) * 2) / nu, -1 + ((j + 1) * 2) / nv];
      const [a, b, c, e] = [p(u, v), p(s, v), p(u, t), p(s, t)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...e);
    }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xa0563a, light: 0xff9a60, power: 0.17, wash: 'even' }, at);
  const ridge: Vec3[] = [-1.12, -0.8, -0.4, 0, 0.4, 0.8, 1.12].map((u) => [at[0] + (u * w) / 2, at[1] + h + 0.8 + bend * Math.abs(u) ** 2.4 * (Math.abs(u) > 1 ? 1.25 : 1), at[2]]);
  if (tail) g.tube(ridge, w * 0.014, { color: 0xe0d0b4, light: 0xffd090, power: 0.42, wash: 'even' }, { sides: 4 });
}

/** 馬背山牆：上緣是圓弧 */
function horseback(g: Pen, w: number, h: number, top: number, at: Vec3, look: Look) {
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return [w / 2 - w * t, h + top * Math.sin(t * Math.PI) ** 0.75] as const;
  });
  g.extrude([[-w / 2, 0], [w / 2, 0], ...arc], 1.6, at, look);
}

/** 一座古厝：前落、後落是燕尾脊，兩側護龍以馬背山牆朝前 */
function oldHouse(g: Pen, big: boolean) {
  const brick: Look = { color: 0xa85a42, light: 0xffa870, power: 0.32 };
  const base: Look = { color: 0xb8b0a2, light: 0xffd6a0, power: 0.4 };
  const w = 44;
  g.box([w, 5, 22], [0, 0, 0], base);
  g.box([w, 11, 22], [0, 5, 0], brick);
  g.box([14, 14, 2], [0, 0.5, 11], { color: 0x6a3a22, light: 0xffb060, power: 0.55, wash: 'even' });
  g.box([6, 10.5, 1], [0, 1, 12.3], { color: 0x3a1c14, light: 0xffa050, power: 0.25 });
  for (const x of [-14.5, 14.5]) g.box([6, 5, 1], [x, 7, 11.4], { color: 0xd8e0d8, light: 0xffd9a0, power: 0.75, wash: 'even' });
  minnanRoof(g, w * 1.06, 9, 29, [0, 15.6, 0], true);
  g.lamps([[-5, 13, 14], [5, 13, 14]], 0xff5a30, 1.7);
  if (big) {
    g.box([w, 20, 22], [0, 0, -36], brick);
    minnanRoof(g, w * 1.06, 11, 30, [0, 19.6, -36], true);
    for (const x of [-31, 31]) {
      const wall: Look = { color: 0xe0d6c4, light: 0xffdcae, power: 0.42 };
      g.box([15, 13, 54], [x, 0, -16], brick);
      horseback(g, 15.6, 13, 8.5, [x, 0, 11.6], wall);
      g.box([4, 5, 1], [x, 8, 12.8], { color: 0x8a3a26, light: 0xffb060, power: 0.8, wash: 'even' });
      g.in({ at: [x, 12.6, -16], turn: 90 }, (s) => minnanRoof(s, 55, 7.5, 18, [0, 0, 0], false));
    }
  }
}

/** 僑鄉洋樓：兩層拱廊，正中有山頭 */
function villa(g: Pen) {
  const wall: Look = { color: 0xe6dcc8, light: 0xffdfae, power: 0.5 };
  g.box([92, 5, 40], [0, 0, 0], GRANITE_DARK);
  for (const y of [5, 27]) {
    g.arcade(84, 20, 4, 7, [0, y, 16], wall, { open: 0.68, rise: 0.84 });
    g.box([80, 20, 26], [0, y, -2], { color: 0x9a6a4a, light: 0xffb868, power: 0.55 });
    g.box([88, 2, 38], [0, y + 20, 0], wall);
  }
  for (let i = 0; i <= 14; i++) g.box([1.6, 5, 1.6], [-42 + i * 6, 49, 17], wall);
  g.box([86, 1.4, 2], [0, 54, 17], wall);
  g.extrude([[-15, 0], [15, 0], [15, 7], [9, 9], [6, 15], [0, 18], [-6, 15], [-9, 9], [-15, 7]], 3, [0, 49, 17.5], wall);
}

/** 槍樓：聚落裡防海盜的高樓，牆面只開小窗 */
function gunTower(g: Pen) {
  const wall: Look = { color: 0xcdc3b0, light: 0xffdcae, power: 0.4 };
  g.box([26, 74, 24], [0, 0, 0], wall);
  for (const y of [18, 36, 54, 73]) g.box([28, 1.8, 26], [0, y, 0], GRANITE);
  for (const y of [7, 25, 43, 60]) for (const x of [-7, 7]) g.box([4, 6, 1], [x, y, 12.3], { ...GLOW, power: y > 20 ? 0.8 : 0.4 });
  for (let i = 0; i < 5; i++) g.box([3.4, 5, 24], [-11.3 + i * 5.65, 74.6, 0], wall);
}

export default city({
  sky: { horizon: 0x283c6c },
  echo: 'open',
  build(k) {
    const beach: Look = { color: 0x5a5348 };
    k.land({ from: -62, to: 64, color: 0x343a3a });
    k.land({ from: 118, to: 252, color: 0x2c3438 });
    // 太武山：低緩的花崗岩山
    k.hills({ r: 1750, ridge: [[-60, 0], [-44, 70], [-30, 130], [-18, 205], [-10, 190], [2, 235], [12, 215], [26, 130], [42, 85], [60, 0]], rough: 0.05, seed: 12, color: 0x303c58 });
    k.at({ bearing: -3, r: 1055, y: 5, scale: 1.5 }, juguang);
    k.at({ bearing: 23, r: 945, y: 5, scale: 1.35 }, windLion);
    k.at({ bearing: -24, r: 960, y: 5, scale: 1.45 }, villa);
    // 聚落沿著岸邊一排排展開，都面向海
    const rand = k.random;
    // 大厝間隔開來，中間留巷子和樹；後排地勢較高，有的地方空著
    for (const [bearing, r, y, scale, big] of [
      [-34.6, 938, 5, 1.32, true], [-42.6, 962, 5, 1.2, true], [-50.4, 930, 5, 1.36, true], [-58.4, 966, 5, 1.16, true],
      [-31, 1062, 20, 1.25, false], [-38.8, 1080, 26, 1.55, false], [-54.6, 1088, 26, 1.6, false],
      [34.6, 962, 5, 1.2, true], [42.4, 930, 5, 1.38, true], [50.6, 970, 5, 1.18, true], [58.2, 938, 5, 1.3, true],
      [38.4, 1092, 27, 1.55, false], [46.8, 1070, 22, 1.4, false], [54.6, 1096, 28, 1.6, false],
      [-15.5, 1080, 14, 1.4, false], [14, 940, 5, 1.3, false],
    ] as const) k.at({ bearing: bearing + rand() * 0.5, r, y, scale, turn: (rand() - 0.5) * 9 }, (g) => oldHouse(g, big));
    k.at({ bearing: -46.6, r: 1078, y: 14, scale: 1.35 }, gunTower);
    for (const b of [-54.4, -46.5, -38.6, 38.5, 46.4, 54.4]) k.trees({ from: b - 0.5, to: b + 0.5, count: 5, r: [905, 990], size: [18, 30], color: 0x2f5238, light: 0xffc070, power: 0.1 });
    // 海對岸的城市燈火
    k.land({ from: -98, to: -66, r: 2150 });
    k.blocks({ from: -96, to: -68, count: 46, r: [2170, 2420], height: [40, 190], width: [30, 56], windows: { on: 0.55, power: 1 } });
    k.hills({ from: 68, to: 116, r: 2000, height: 120, seed: 21, color: 0x22305a, lights: 24 });
    k.hills({ from: 116, to: 254, r: 1500, height: 110, seed: 8, color: 0x223054, lights: 50 });
    k.blocks({ from: 120, to: 250, count: 56, height: [12, 26], width: [24, 40], roof: 'gable', roofColor: 0x9a4a2e, colors: [0xa0553c, 0xb8a68c], windows: { on: 0.4, size: [6, 7] } });
    // 沙灘上的軌條砦
    for (let b = -58; b <= 60; b += 1.25)
      k.at({ bearing: b, r: 838 + (Math.round(b * 4) % 2) * 9, y: -1 }, (g) => {
        g.box([3.4, 2.6, 3.4], [0, 0, 0], beach);
        g.bar([0, 1, 0], [0, 11, 6], 0.8, { color: 0x7a6a5a, light: 0xffc890, power: 0.18 }, 4);
      });
    k.trees({ from: -20, to: 17, count: 90, r: [905, 940], size: [12, 21], clear: [[-11, 5]], light: 0x7fae5a, power: 0.07 });
    k.trees({ from: -60, to: 62, count: 150, r: [1130, 1250], size: [26, 46], y: 10, color: 0x2a4638 });
    k.trees({ from: 120, to: 250, count: 70 });
    k.quay({ from: -61, to: 63, step: 1.8, color: 0xffb870 });
    k.quay({ from: 120, to: 250, step: 4 });
  },
});
