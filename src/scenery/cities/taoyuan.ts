import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** 只轉一部分的旋轉體，塔臺正反兩面的外牆才能用不同顏色 */
function part(g: Pen, profile: Point[], from: number, sweep: number, look: Look) {
  g.mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28, (from * Math.PI) / 180, (sweep * Math.PI) / 180), look);
}

/** 新塔臺：造型取自女王頭岩。細腰、往上鼓起的頭部，一側白牆、一側鐵灰牆，兩圈深色窗帶 */
function controlTower(g: Pen) {
  const white: Look = { color: 0xeef0f2, light: 0xffe6c8, power: 0.36 };
  const iron: Look = { color: 0x5c6470, light: 0xb8a890, power: 0.2, wash: 'even' };
  const shell: Point[] = [[29, 0], [26, 24], [23.6, 56], [22.6, 84], [23.4, 106], [27, 128], [33, 148], [38, 164], [40.4, 178], [41, 190]];
  part(g, shell, -146, 176, white);
  part(g, shell.map(([r, y]) => [r - 1.6, y] as const), 30, 184, iron);
  // 兩色外牆交接處的斜稜
  for (const a of [30, -146]) {
    const rad = (a * Math.PI) / 180;
    g.tube(shell.map(([r, y]): Vec3 => [Math.sin(rad) * (r + 0.4), y, Math.cos(rad) * (r + 0.4)]), 1.3, { color: 0xffffff, light: 0xdfeaff, power: 0.7, wash: 'even' });
  }
  // 鐵灰牆面上的橫向金屬條
  for (let i = 0; i < 9; i++) {
    const y = 100 + i * 10;
    const k = shell.findIndex((q) => q[1] >= y);
    const [p, q] = [shell[k - 1]!, shell[k]!];
    const r = p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) - 1;
    g.tube(Array.from({ length: 11 }, (_, j): Vec3 => [Math.sin(0.58 + j * 0.25) * r, y, Math.cos(0.58 + j * 0.25) * r]), 0.6, { color: 0xa8b4c4, light: 0xa8c8ff, power: 0.5, wash: 'even' }, { sides: 3 });
  }
  const upper = (y: number, h: number, r: number, s: number, look: Look) => g.cylinder(r, s, h, [0, y, 0], look, 28);
  const glass: Look = { color: 0x16283a, light: 0x4fb0ff, power: 0.45, wash: 'even', windows: { color: 0xbfe6ff, on: 0.75, size: [6, 30], power: 0.6 } };
  const rim: Look = { ...white, power: 0.5, wash: 'even' };
  upper(190, 9, 39, 39, glass);
  upper(199, 14, 41, 39.4, { ...white, wash: 'even', power: 0.42 });
  upper(213, 3, 41, 41, rim);
  // 最上面的管制室，玻璃往外斜
  upper(216, 19, 32, 36, glass);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    g.bar([Math.sin(a) * 32.4, 216, Math.cos(a) * 32.4], [Math.sin(a) * 36.6, 235, Math.cos(a) * 36.6], 0.8, rim, 4);
  }
  upper(235, 4, 38, 37, rim);
  upper(239, 6, 27, 25, iron);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.bar([Math.sin(a) * 33, 239, Math.cos(a) * 33], [Math.sin(a) * 33, 249, Math.cos(a) * 33], 0.7, rim, 3);
  }
  g.tube(Array.from({ length: 24 }, (_, i): Vec3 => [Math.sin(i * 0.2618) * 33, 249, Math.cos(i * 0.2618) * 33]), 0.9, rim, { closed: true });
  for (const [x, h] of [[-9, 24], [3, 34], [12, 20]] as const) {
    g.bar([x, 245, 0], [x, 245 + h, 0], 0.9, rim, 4);
    g.lamps([[x, 247 + h, 0]], 0xff3b2a, 7, true);
  }
  for (const [y, r] of [[199, 42], [215, 42.5]] as const) g.lamps(Array.from({ length: 22 }, (_, i): Vec3 => [Math.sin(-1.57 + i * 0.15) * r, y, Math.cos(-1.57 + i * 0.15) * r]), 0xd8efff, 2);
  // 塔腳下層層退縮的白色群樓
  const low: Look = { color: 0xd8dce0, light: 0xffe4c0, power: 0.2, windows: { color: 0xffe6bc, on: 0.55, size: [9, 7], power: 0.6 } };
  g.box([190, 17, 74], [22, 0, 8], low);
  g.box([196, 2.4, 80], [22, 17, 8], rim);
  g.box([128, 13, 54], [30, 19, 2], low);
  g.box([134, 2, 60], [30, 32, 2], rim);
}

/** 退役的舊塔臺：圓柱塔身，頂著八角形的管制室 */
function oldTower(g: Pen) {
  const body: Look = { color: 0xc4c4be, light: 0xffe0bc, power: 0.26 };
  g.cylinder(15, 14, 118, [0, 0, 0], body, 16);
  g.cylinder(16, 23, 16, [0, 118, 0], body, 8);
  g.cylinder(23, 23, 11, [0, 134, 0], { ...body, windows: { color: 0xffe0b0, on: 0.5, size: [7, 11] } }, 8);
  g.cylinder(25, 25, 2, [0, 145, 0], body, 8);
  g.cylinder(18, 20, 14, [0, 147, 0], { color: 0x2a3a48, light: 0x88c0e8, power: 0.3, windows: { color: 0xcfe8ff, on: 0.5, size: [6, 14] } }, 8);
  g.cylinder(21, 17, 5, [0, 161, 0], body, 8);
  g.bar([0, 166, 0], [0, 186, 0], 0.8, body);
  g.lamps([[0, 188, 0]], 0xff3b2a, 7, true);
}

/** 客機，機頭朝 -x。tail 是垂直尾翼的顏色 */
function jet(g: Pen, tail: number) {
  const body: Look = { color: 0xf0f2f6, light: 0xfff0dc, power: 0.45, wash: 'even' };
  const wing: Look = { color: 0xc4cad4, light: 0xdfeaff, power: 0.3, wash: 'even' };
  g.in({ at: [0, 8, 0], tilt: 90 }, (p) => p.lathe([[0, 38], [1.6, 36.6], [3, 33.5], [3.7, 28], [3.7, -20], [2.6, -30], [0.8, -38], [0, -38.4]].map(([r, y]) => [r!, y!] as const), [0, 0, 0], body, 12));
  g.box([54, 1.1, 7.7], [2, 8.6, 0], { color: 0x203048, windows: { color: 0xffe2b0, on: 0.8, size: [2.2, 8], power: 0.9 } });
  for (const s of [-1, 1]) {
    const flat = (pts: Point[], y: number, up: number) => {
      const at = ([x, z]: Point): Vec3 => [x, y + Math.abs(z) * up, z * s];
      for (let i = 1; i < pts.length - 1; i++) {
        const t = [at(pts[0]!), at(pts[i]!), at(pts[i + 1]!)].flat();
        g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(t, 3)), wing);
      }
    };
    flat([[-9, 3], [12, 33], [17, 33], [9, 3]], 6.6, 0.12);
    flat([[27, 2], [35, 13], [38, 13], [35, 2]], 9.6, 0.05);
    g.in({ at: [-3, 5, 11 * s], tilt: 90 }, (p) => p.cylinder(1.9, 2.2, 9, [0, -4, 0], body, 10));
    g.lamps([[14.5, 11, 33 * s]], s > 0 ? 0xff4030 : 0x40ff70, 3);
  }
  g.extrude([[24, 11], [36, 25], [41, 25], [37, 10]], 0.9, [0, 0, 0], { color: tail, light: tail, power: 0.8, wash: 'even' });
  g.lamps([[4, 13, 0]], 0xff3b2a, 3, true);
  for (const [x, z] of [[-24, 0], [5, 4], [5, -4]] as const) g.bar([x, 0, z], [x, 5, z], 0.9, { color: 0x30343c }, 4);
}

/** 航廈：往上翻捲的弧形大屋頂，底下整面玻璃 */
function terminal(g: Pen, bays: number, rise: number) {
  const n = Math.round(42 / bays);
  const w = 330 / bays;
  const roof = (t: number) => 44 + rise * Math.sin(t * Math.PI);
  const white: Look = { color: 0xe6eaf0, light: 0xe8eeff, power: 0.2, wash: 'even' };
  g.box([330, 38, 74], [0, 0, 0], { color: 0x3a5060, light: 0xffd49a, power: 0.35, windows: { color: 0xffe2b2, on: 0.85, size: [8, 9], power: 0.62 } });
  // 屋頂沿著長邊起伏
  for (let k = 0; k < bays; k++) {
    const x0 = -165 + k * w;
    for (let i = 0; i < n; i++) {
      const [t, u] = [i / n, (i + 1) / n];
      const [a, b] = [x0 + t * w, x0 + u * w];
      g.extrude([[a, roof(t) - 3], [b, roof(u) - 3], [b, roof(u)], [a, roof(t)]], 104, [0, 0, 8], white);
      g.extrude([[a, 38], [b, 38], [b, roof(u) - 3], [a, roof(t) - 3]], 72, [0, 0, 0], { color: 0x50687a, light: 0xffcf90, power: 0.13, wash: 'even', windows: { color: 0xffe2b2, on: 0.7, size: [8, 9], power: 0.4 } });
    }
    g.lamps(Array.from({ length: 9 }, (_, i): Vec3 => [x0 + (i / 8) * w, roof(i / 8) - 4, 61]), 0xfff0d4, 2.4);
    g.bar([x0, 0, 50], [x0, 42, 56], 1.8, white, 6);
  }
  g.bar([165, 0, 50], [165, 42, 56], 1.8, white, 6);
}

/** 永安漁港的觀海橋：兩對白色大鋼管交叉成拱，步道從中間爬上去 */
function harbourArch(g: Pen) {
  const pipe: Look = { color: 0xf2f4f8, light: 0xd8e0ff, power: 0.3, wash: 'even' };
  const rainbow = [0xff4a4a, 0xff9a3a, 0xffe04a, 0x58e070, 0x48b8ff, 0x7a6aff, 0xd860ff];
  for (const z of [-13, 13])
    for (const s of [-1, 1]) {
      const path = ([[-58, 0], [-54, 26], [-42, 52], [-20, 70], [4, 73], [34, 62], [72, 41], [112, 20], [146, 2]] as Point[]).map(([x, y]): Vec3 => [x * s, y, z * (1 + 0.35 * (1 - y / 73))]);
      const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
      g.tube(path, 3.1, pipe, { smooth: true, sides: 8, segments: 30 });
      for (let i = 0; i < 28; i++) {
        const p = curve.getPointAt((i + 0.5) / 28);
        g.lamps([[p.x, p.y, p.z + (z > 0 ? 4 : -4)]], rainbow[Math.floor((i / 28) * 7)]!, 5.4);
      }
    }
  const deck = (x: number) => 4 + 34 * Math.max(0, 1 - (x / 132) ** 2);
  for (let i = 0; i < 24; i++) {
    const [a, b] = [-132 + i * 11, -121 + i * 11];
    g.extrude([[a, deck(a) - 4], [b, deck(b) - 4], [b, deck(b)], [a, deck(a)]], 17, [0, 0, 0], { color: 0x2c4a80, light: 0x5a9aff, power: 0.5, wash: 'even' });
    for (const z of [-8.6, 8.6]) g.bar([a, deck(a) + 4, z], [b, deck(b) + 4, z], 0.6, pipe, 3);
  }
  // 兩側拱管之間的橫樑
  for (const [x, y] of [[-20, 70], [0, 73], [20, 70], [46, 56], [-46, 56], [78, 38], [-78, 38]] as const) g.bar([x, y, -14], [x, y, 14], 1.7, pipe, 6);
}

export default city({
  sky: { horizon: 0x263c6c },
  echo: 'open',
  build(k) {
    k.land({ from: -21, to: 302, color: 0x262c36 });
    k.land({ from: -58, to: -40, color: 0x2c3140 });
    k.hills({ from: 60, to: 300, r: 2300, height: 210, seed: 3, color: 0x24335c, lights: 90 });
    k.at({ bearing: -3, r: 1000, y: 5, scale: 1.12 }, controlTower);
    k.at({ bearing: -14.5, r: 1035, y: 5 }, oldTower);
    k.at({ bearing: 27, r: 1075, y: 5, turn: 4, scale: 1.25 }, (g) => terminal(g, 1, 36));
    k.at({ bearing: 54, r: 1060, y: 5, turn: -6 }, (g) => terminal(g, 3, 20));
    k.at({ bearing: -30.5, r: 930, y: 0, turn: 8, scale: 1.08 }, harbourArch);
    // 停機坪上的客機。尾翼只用色塊，不放標誌
    const tails = [0x2a6ad8, 0x2f9a5a, 0xd84a3a, 0xe8a030, 0x7a4ac0, 0x2a9ab0];
    for (let i = 0; i < 6; i++) k.at({ bearing: 15 + i * 8.4, r: 925, y: 6, turn: i % 2 ? 34 : 24, scale: 1.7 }, (g) => jet(g, tails[i]!));
    k.at({ bearing: 7.2, r: 905, y: 6, turn: -8, scale: 1.4 }, (g) => jet(g, 0xd84a3a));
    // 跑道與滑行道的燈：藍色在邊、綠色在中線、白色是跑道
    const row = (from: number, to: number, r: number, step: number, color: number, size: number) => {
      const pts: Vec3[] = [];
      for (let b = from; b <= to; b += step) pts.push([Math.sin((b * Math.PI) / 180) * r, 8, -Math.cos((b * Math.PI) / 180) * r]);
      k.lamps(pts, color, size);
    };
    row(-20, 92, 874, 1.05, 0x3a78ff, 4.2);
    row(-20, 92, 898, 1.4, 0x3a78ff, 3.6);
    row(-19, 60, 886, 1.6, 0x40ff90, 2.8);
    row(-19, 9, 936, 1.3, 0x3a78ff, 3.4);
    row(62, 98, 960, 0.9, 0xfff2d0, 4);
    row(62, 98, 1010, 0.9, 0xfff2d0, 4);
    for (let i = 0; i < 7; i++) row(63, 70, 966 + i * 6, 1.4, 0xff4a30, 3);
    // 停機坪的高桿燈
    for (const b of [-18, -9, 9, 17, 24, 31, 38, 45, 52, 60]) k.at({ bearing: b, r: 985, y: 5 }, (g) => { g.bar([0, 0, 0], [0, 56, 0], 0.9, { color: 0x8a929c }); g.lamps([[-4, 57, 0], [0, 58, 0], [4, 57, 0]], 0xffd9a0, 6.5); });
    // 機棚
    for (const b of [70, 79, 88]) k.at({ bearing: b, r: 1110, y: 5 }, (g) => {
      const arc = Array.from({ length: 11 }, (_, i): Point => [Math.cos((i / 10) * Math.PI) * 66, 26 + Math.sin((i / 10) * Math.PI) * 24]);
      g.extrude([[-66, 0], [66, 0], ...arc], 90, [0, 0, 0], { color: 0x8a96a4, light: 0xcfe0ff, power: 0.25, wash: 'even' });
      g.box([112, 30, 2], [0, 0, 46], { color: 0xb0a890, light: 0xffdca0, power: 0.45, wash: 'down' });
    });
    // 漁港：低矮的漁會與直銷中心、停泊的漁船
    k.blocks({ from: -57, to: -41, count: 9, r: [905, 1020], height: [13, 26], width: [40, 64], colors: [0x8a96a4, 0x9a8a78], windows: { color: 0xffd9a0, on: 0.7 }, roof: 'gable', roofColor: 0x3a6a88 });
    k.at({ bearing: -41.5, r: 905 }, (g) => { g.lathe([[6, 0], [4.4, 34], [6.5, 35], [4, 38], [4, 44], [0, 49]], [0, 4, 0], { color: 0xf0f0f0, light: 0xffffff, power: 0.6 }, 10); g.lamps([[0, 45, 0]], 0x50ff80, 10, true); });
    for (let i = 0; i < 13; i++) k.at({ bearing: -54 + i * 3.2, r: 780 + (i % 3) * 34, turn: k.random() * 50 - 25 }, (g) => {
      const hull: Look = { color: i % 2 ? 0x3a78b8 : 0xe0e4ea, light: 0xffe0c0, power: 0.35, wash: 'even' };
      g.extrude([[-18, 0], [13, 0], [21, 7], [-18, 5]], 9, [0, 0, 0], hull);
      g.box([10, 8, 7], [-7, 5, 0], { color: 0xe8ecf2, light: 0xfff0d8, power: 0.4 });
      g.bar([2, 5, 0], [2, 21, 0], 0.6, { color: 0xb0b8c0 }, 3);
      if (i % 3 === 0) g.string([-14, 14, 0], [14, 14, 0], 6, 0xd8f4ff, 3);
      else g.lamps([[2, 21, 0]], 0xffe0b0, 3);
    });
    // 觀音海岸的風力發電機
    for (let i = 0; i < 6; i++) k.at({ bearing: -98 + i * 8, r: 1180 + (i % 2) * 120, turn: 15 }, (g) => {
      const look: Look = { color: 0xe8ecf4, light: 0xc8d8ff, power: 0.35, wash: 'even' };
      g.cylinder(4, 2.4, 150, [0, 0, 0], look, 8);
      g.box([5, 5, 13], [0, 149, 0], look);
      for (let b = 0; b < 3; b++) g.in({ at: [0, 151, 8], tilt: 25 + i * 31 + b * 120 }, (p) => p.extrude([[-1, 0], [2.6, 10], [0.5, 68], [-0.6, 68]], 0.9, [0, 0, 0], look));
      g.lamps([[0, 157, 0]], 0xff3b2a, 6, true);
    });
    k.land({ from: -110, to: -74, r: 1120, color: 0x2a3034 });
    k.trees({ from: -109, to: -75, count: 40, r: [1125, 1170], kind: 'pine' });
    // 航空城的樓房
    k.blocks({ from: -20, to: 66, count: 46, r: [1260, 1500], height: [20, 95], windows: { color: 0xffe0b0, on: 0.45 } });
    k.blocks({ from: 92, to: 300, count: 90, height: [18, 90] });
    k.trees({ from: 95, to: 298, count: 70 });
    k.quay({ from: 100, to: 300 });
  },
});
