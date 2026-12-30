import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const TILE: Look = { color: 0x9c5436, light: 0xff9458, power: 0.25, wash: 'even' };
const RIDGE: Look = { color: 0xd8a070, light: 0xffb868, power: 0.62, wash: 'even' };
const BRICK: Look = { color: 0xb87058, light: 0xff9468, power: 0.36 };
const WHITE: Look = { color: 0xefe6d2, light: 0xffe4bc, power: 0.55 };

/** 赤崁樓的一座樓閣：石臺、迴廊、兩層紅瓦屋頂，屋角與脊尾高高翹起 */
function pavilion(g: Pen, w = 46) {
  const stone: Look = { color: 0x9c8c78, light: 0xffc48a, power: 0.4 };
  const red: Look = { color: 0xb83424, light: 0xff6a3c, power: 0.6 };
  const blue: Look = { color: 0x3a5ea0, light: 0x6a90e0, power: 0.55, wash: 'even' };
  const pane: Look = { color: 0xffd9a0, light: 0xffc070, power: 0.62, wash: 'even' };
  const d = 26;
  g.box([w + 26, 12, d + 26], [0, 0, 0], stone);
  // 石臺上緣的花磚欄杆，中間留出階梯
  for (const s of [-1, 1]) g.box([(w + 6) / 2 - 2, 4, 1.4], [s * (w / 4 + 8.6), 12, d / 2 + 12], BRICK);
  for (let i = 0; i < 5; i++) g.box([12, 2.4 * (5 - i), 3], [0, 0, d / 2 + 14.5 + i * 2.6], stone);
  // 下層：紅柱、藍框、透光的格子門
  g.box([w, 16, d], [0, 12, 0], { color: 0x7a2c22, light: 0xff8a4a, power: 0.4 });
  const bays = 5;
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * w;
    g.box([w / bays - 1.6, 13.4, 0.8], [x, 12, d / 2 + 0.2], blue);
    for (const s of [-1, 1]) g.box([w / bays / 2 - 1.7, 11, 0.8], [x + s * (w / bays / 4 - 0.1), 12.6, d / 2 + 0.7], pane);
  }
  for (let i = 0; i <= 5; i++) for (const z of [-d / 2 - 8, d / 2 + 8]) g.cylinder(1.05, 1.05, 16, [(i / 5 - 0.5) * (w + 14), 12, z], i % 2 ? red : { ...stone, power: 0.7 }, 8);
  for (const s of [-1, 1]) for (const z of [-7, 7]) g.cylinder(1.05, 1.05, 16, [s * (w / 2 + 7), 12, z], red, 8);
  g.box([w + 15, 2, d + 17], [0, 26.4, 0], { color: 0x4a6a8a, light: 0xffa860, power: 0.5, wash: 'even' });
  roof(g, w + 27, 9, d + 28, 28, 0.72, 4.4);
  // 上層：退縮的樓身與一圈欄杆
  const u = w * 0.74;
  g.box([u, 15, d * 0.66], [0, 36, 0], { color: 0x8a2e22, light: 0xff8a4a, power: 0.45 });
  g.box([u + 7, 1.4, d * 0.66 + 8], [0, 36.5, 0], red);
  for (let i = 0; i <= 14; i++) g.cylinder(0.6, 0.6, 3.6, [(i / 14 - 0.5) * (u + 6), 38, d * 0.33 + 3.6], { ...WHITE, power: 0.8 }, 5);
  g.box([u + 7, 1, 1], [0, 41.4, d * 0.33 + 3.6], { ...WHITE, power: 0.8 });
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.5) / 5 - 0.5) * u;
    g.box([u / 5 - 1.2, 9.5, 0.8], [x, 40.4, d * 0.33 + 0.3], blue);
    if (i !== 2) for (const s of [-1, 1]) g.box([2.3, 7.4, 0.8], [x + s * 1.6, 41.4, d * 0.33 + 0.8], { ...pane, power: 0.75 });
  }
  roof(g, u + 20, 15, d * 0.66 + 22, 51, 0.62, 4.6);
}

/** 紅瓦歇山屋頂：下半是四面斜坡，上半是兩面坡加兩側三角形的山牆，屋脊往下彎，兩端翹起 */
function roof(g: Pen, w: number, h: number, d: number, y: number, ridge: number, lift: number) {
  const skirt = ridge > 0.7;
  if (skirt) g.eaves(w, h, d, [0, y, 0], TILE, { ridge, lift, curve: 1.35 });
  const [k, up] = [0.42, h * 0.32];
  const inner = w * 0.5 * 0.74;
  const flare = (s: number, t: number) => lift * (1 - t) ** 2 * Math.abs(s) ** 3;
  // s 沿著屋脊，t 由屋簷往屋脊。上半段的左右兩側收成直的山牆
  const p = (s: number, t: number, z: number): Vec3 => [s * (t < k ? w / 2 + (inner - w / 2) * (t / k) : inner), y + h * t ** 1.3 + flare(s, t) + (t > k ? up * Math.abs(s) ** 4 * ((t - k) / (1 - k)) : 0), (z * d * (1 - t)) / 2];
  if (!skirt) {
    const pos: number[] = [];
    const n = 12;
    const ts = [0, 0.14, 0.28, k, 0.6, 0.8, 1];
    const quad = (a: Vec3, b: Vec3, c: Vec3, e: Vec3) => pos.push(...a, ...b, ...c, ...c, ...b, ...e);
    for (const z of [1, -1]) for (let i = 0; i < n; i++) for (let j = 1; j < ts.length; j++) {
      const [a, b] = z > 0 ? [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1] : [((i + 1) / n) * 2 - 1, (i / n) * 2 - 1];
      quad(p(a, ts[j - 1]!, z), p(b, ts[j - 1]!, z), p(a, ts[j]!, z), p(b, ts[j]!, z));
    }
    for (const s of [1, -1]) for (let j = 1; j < 4; j++) quad(p(s, ts[j - 1]!, s), p(s, ts[j - 1]!, -s), p(s, ts[j]!, s), p(s, ts[j]!, -s));
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), TILE);
    // 兩側三角形的山牆
    const wall: number[] = [];
    for (const s of [1, -1]) wall.push(...p(s, k, s), ...p(s, k, -s), ...p(s, 1, 0));
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)), { color: 0xa85838, light: 0xffa060, power: 0.4, wash: 'even' });
    g.tube(Array.from({ length: 13 }, (_, i): Vec3 => { const q = p((i / 12) * 2 - 1, 1, 0); return [q[0] * 1.06, q[1] + 1, 0]; }), 1.25, RIDGE);
    // 正脊兩端昂起的龍，尾巴往上捲
    for (const s of [-1, 1]) { const q = p(s, 1, 0); g.tube([[q[0] * 0.86, q[1], 0], [q[0] * 0.97, q[1] + 3, 0], [q[0] * 1.02, q[1] + 5, 0], [q[0] * 1.12, q[1] + 6.6, 0]], 1, { ...RIDGE, color: 0x8a9c80, light: 0xe0c088, power: 0.42 }, { smooth: true }); g.bar([q[0] * 0.98, q[1] + 3, 0], [q[0] * 0.92, q[1] + 6.4, 0], 0.6, RIDGE, 3); }
    for (const s of [-1, 1]) g.tube([p(s, 1, 1), p(s, 0.8, 1), p(s, 0.6, 1), p(s, k, 1)], 0.75, RIDGE);
  }
  const edge = (s: number, t: number, z: number): Vec3 => skirt ? [s * (w / 2) * (1 - t + ridge * t), y + h * t ** 1.35 + lift * (1 - t) ** 2 * Math.abs(s) ** 3, (z * d * (1 - t)) / 2] : p(s, t, z);
  const top = skirt ? 1 : k;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const c = Array.from({ length: 6 }, (_, i): Vec3 => { const q = edge(sx, (i / 5) * top, sz); return [q[0], q[1] + 0.6, q[2]]; });
      g.tube([[sx * w * 0.54, y + lift + 5, sz * d * 0.54], [sx * w * 0.525, y + lift + 2, sz * d * 0.525], ...c], 0.75, RIDGE);
    }
  // 一條條的紅瓦與屋簷瓦當的亮邊
  const rib: Look = { color: 0xe07848, light: 0xff9050, power: 0.5, wash: 'even' };
  for (let i = 1; i < 24; i++) { const s = i / 12 - 1; const pts = skirt ? [0.02, 0.5, 0.96] : [0.02, k, 0.97]; g.tube(pts.map((t) => { const q = edge(s, t, 1); return [q[0], q[1] + 0.15, q[2]] as const; }), 0.32, rib, { sides: 3 }); }
  for (const z of [-1, 1]) g.tube(Array.from({ length: 13 }, (_, i) => edge((i / 12) * 2 - 1, 0, z)), 0.6, RIDGE);
}

function chihkan(g: Pen) {
  // 普羅民遮城留下的紅磚牆，把兩座樓閣墊高
  g.box([172, 9, 100], [0, 0, -11], BRICK);
  g.box([174, 1.6, 102], [0, 9, -11], { color: 0xc8a888, light: 0xffc890, power: 0.5, wash: 'even' });
  g.in({ at: [-42, 10, 4] }, (s) => pavilion(s, 50));
  // 文昌閣退在後面，樓身窄一些、上層高一些
  g.in({ at: [44, 10, -24], scale: [1, 1.14, 1] }, (s) => pavilion(s, 40));
  // 樓前九座贔屭馱碑，夜裡各打一種顏色
  const hues = [0x58d8ff, 0xff9ad0, 0xa088ff, 0x60a8ff, 0xffd0a0, 0xb070ff, 0xff80c0, 0x70e0ff, 0x9a8cff];
  hues.forEach((c, i) => {
    const x = (i - 4) * 12.4;
    g.box([5.6, 12, 1.6], [x, 2.4, 50], { color: 0xc8c8d0, light: c, power: 0.75 });
    g.cylinder(2.8, 2.8, 1.6, [x, 14.2, 50], { color: 0xc8c8d0, light: c, power: 0.5 }, 8);
    g.in({ at: [x, 0, 52], scale: [1, 0.7, 1.5] }, (s) => s.dome(3.6, [0, 0, 0], { color: 0x8a8a94, light: c, power: 0.35 }, 3.6, 8));
  });
}

/** 安平古堡：層層紅磚臺地，上面是白色瞭望塔與紅色尖頂 */
function anping(g: Pen) {
  const cap: Look = { color: 0xd8432c, light: 0xff5c38, power: 0.55, wash: 'even' };
  for (const [w, y, d] of [[150, 0, 90], [120, 10, 72], [92, 20, 54]] as const) {
    g.box([w, 10, d], [0, y, 0], BRICK);
    // 磚牆上的扶壁與暗色壁龕
    for (let i = 0; i < w / 14 - 1; i++) { const x = -w / 2 + 9 + i * 14; g.box([2.4, 9, 2], [x, y, d / 2 + 0.6], { ...BRICK, power: 0.55 }); if (Math.abs(x + 5) > 10) g.box([7, 5, 0.6], [x + 7, y + 1.5, d / 2 + 0.2], { color: 0x7a4434, light: 0xff8050, power: 0.2 }); }
    g.box([w + 2, 1.6, d + 2], [0, y + 9, 0], { color: 0xd8b898, light: 0xffc890, power: 0.55, wash: 'even' });
  }
  for (let i = 0; i < 8; i++) g.box([20, 1.25 * (8 - i), 2.4], [0, 0, 46 + i * 2.4], { color: 0xc8a890, light: 0xffc090, power: 0.4 - i * 0.02 });
  // 紀念館：白色迴廊的矮房子
  g.arcade(46, 15, 24, 6, [-14, 30, 4], WHITE, { open: 0.62, rise: 0.78 });
  g.box([42, 13, 20], [-14, 30, 2], { color: 0xc8b090, light: 0xffc880, power: 0.8, wash: 'even' });
  g.eaves(54, 9, 32, [-14, 45, 4], { color: 0x6a6a72, light: 0xffc090, power: 0.2, wash: 'even' }, { ridge: 0.6, lift: 0.6 });
  // 瞭望塔：方形塔身，觀景層往外張開，尖頂是四角錐
  g.in({ at: [28, 30, -4] }, (s) => {
    s.cylinder(10.5, 9, 62, [0, 0, 0], { ...WHITE, power: 0.5 }, 4);
    s.box([4.5, 46, 1], [0, 6, 6.6], { color: 0xb8a88c, light: 0xffd090, power: 0.7, wash: 'even' });
    for (let i = 0; i < 5; i++) s.box([3, 5, 1.4], [0, 10 + i * 9.6, 6.7], { color: 0x3a4a5a, light: 0xffe0a0, power: 0.9, wash: 'even' });
    s.cylinder(9, 14, 7, [0, 60, 0], WHITE, 4);
    s.box([19.6, 9, 19.6], [0, 67, 0], { color: 0x5a4a40, light: 0xffc060, power: 0.95, wash: 'even' });
    for (const [x, z] of [[-9.6, -9.6], [9.6, -9.6], [-9.6, 9.6], [9.6, 9.6], [-3.2, 9.8], [3.2, 9.8]] as const) s.box([1.5, 9, 1.5], [x, 67, z], WHITE);
    s.box([22, 2, 22], [0, 76, 0], { ...WHITE, power: 0.8 });
    s.cylinder(17, 0.6, 19, [0, 78, 0], cap, 4);
    s.cylinder(0.5, 0.3, 10, [0, 96, 0], { ...WHITE, power: 1 }, 5);
    s.lamps([[0, 107, 0]], 0xff3b2a, 5, true);
  });
}

/** 林百貨：轉角圓弧的五層大樓，牆面是淺褐溝紋磚，頂樓有小小的神社 */
function hayashi(g: Pen) {
  const wall: Look = { color: 0xb8946c, light: 0xffb070, power: 0.24 };
  const trim: Look = { color: 0xe0ccaa, light: 0xffd098, power: 0.4, wash: 'even' };
  const pane: Look = { color: 0xffd8a0, light: 0xffc070, power: 0.62, wash: 'even' };
  const wing = (s: Pen, n: number) => {
    for (let f = 0; f < 5; f++) {
      s.box([n * 11, 14, 22], [0, f * 14, 0], wall);
      s.box([n * 11 + 1, 1.5, 24], [0, f * 14 + 12.6, 0], trim);
      for (let i = 0; i < n; i++) s.box([f ? 6 : 8, f ? 7.5 : 10, 1], [(i - (n - 1) / 2) * 11, f * 14 + (f ? 3 : 0.4), 11.2], pane);
    }
    s.box([n * 11, 5, 22], [0, 70, 0], wall);
  };
  // 主入口在街角，兩翼往後斜開
  g.in({ at: [-38, 0, -16], turn: -34 }, (s) => wing(s, 6));
  g.in({ at: [38, 0, -16], turn: 34 }, (s) => wing(s, 6));
  g.box([25, 76, 26], [0, 0, 1], wall);
  for (let f = 0; f < 5; f++) { g.box([15, f ? 8 : 10.5, 1], [0, f * 14 + (f ? 3 : 0), 14.2], pane); g.box([26.5, 1.5, 28], [0, f * 14 + 12.6, 1], trim); }
  for (const x of [-9.6, 9.6]) g.box([2.4, 80, 2], [x, 0, 14.4], trim);
  g.box([20, 12, 20], [0, 76, 0], wall);
  g.box([10, 6, 1], [0, 78, 10.2], pane);
  g.box([22, 1.6, 22], [0, 87, 0], trim);
  g.box([9, 8, 9], [0, 88, 0], wall);
  g.cylinder(0.5, 0.3, 22, [0, 96, 0], trim, 5);
}

/** 河樂廣場：下凹的水池，周圍留著舊商場的柱列 */
function plaza(g: Pen) {
  g.box([190, 2, 70], [0, 0, 0], { color: 0x9aa0a4, light: 0xffd8a8, power: 0.2, wash: 'even' });
  g.box([150, 0.6, 46], [0, 2, 4], { color: 0x2a90a0, light: 0x38d0e0, power: 0.5, wash: 'even' });
  for (let i = 0; i < 9; i++) for (const z of [-24, 30]) { g.box([3.6, 20 - (i % 3) * 4, 3.6], [(i - 4) * 19, 2, z], { color: 0xd8d4cc, light: 0xbfeaff, power: 0.6 }); }
  g.box([156, 2.4, 5], [0, 20, -24], { color: 0xd8d4cc, light: 0xbfeaff, power: 0.45, wash: 'even' });
}

export default city({
  sky: { horizon: 0x2e3c68 },
  echo: 'skyline',
  build(k) {
    k.land({ color: 0x332e38 });
    k.hills({ from: 30, to: 150, r: 2700, height: 150, seed: 5, color: 0x26345a });
    k.at({ bearing: -2, r: 1005, y: 5, scale: 2.35 }, chihkan);
    k.at({ bearing: 27, r: 985, y: 5, scale: 1.8 }, anping);
    k.at({ bearing: -29, r: 965, y: 5, scale: 1.45 }, hayashi);
    k.at({ bearing: 47, r: 930, y: 5 }, plaza);
    // 府城的老街：紅瓦斜屋頂的矮屋為主，高樓很少
    const old = { height: [12, 28] as const, width: [17, 32] as const, roof: 'gable' as const, roofColor: 0x8c4030, colors: [0x9a5a44, 0xb09a80, 0x86685a, 0x74504a], windows: { color: 0xffbf70, on: 0.5 }, light: 0xff9a58, power: 0.1 };
    k.blocks({ from: -102, to: 102, count: 130, r: [890, 1010], ...old, clear: [[-15, 11], [18, 36], [-39, -19], [39, 55]] });
    k.blocks({ from: -102, to: 102, count: 130, r: [1090, 1300], ...old });
    k.blocks({ from: -80, to: 80, clear: [[-15, 11]], count: 40, r: [1320, 1500], height: [30, 88], beacon: true, colors: [0x5a5464, 0x4b5068, 0x6a5c5c] });
    k.blocks({ from: 100, to: 258, count: 90, ...old });
    k.trees({ from: -15, to: 12, count: 40, r: [1070, 1110], size: [22, 38], color: 0x274438 });
    k.trees({ from: -15, to: 12, count: 40, r: [878, 888], size: [7, 12], clear: [[-9, 6]], color: 0x3a6048, light: 0xd8c880, power: 0.14 });
    k.trees({ from: 17, to: 38, count: 36, r: [878, 905], size: [7, 12], color: 0x3a6048, light: 0xd8c880, power: 0.14, clear: [[23, 31]] });
    k.trees({ count: 80, from: 40, to: 320 });
    k.quay();
  },
});
