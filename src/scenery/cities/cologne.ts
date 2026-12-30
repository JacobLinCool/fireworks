import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Vec3 } from '../kit';

const STONE: Look = { color: 0xa9b3a8, light: 0xd2ead8, power: 0.36 };
const RIB: Look = { color: 0xc4cdc0, light: 0xe4f4e2, power: 0.5 };
const SHADE: Look = { color: 0x5c665f, light: 0xb8d0c0, power: 0.2 };
const GLASS: Look = { color: 0x20282c, light: 0x6f8a80, power: 0.1, wash: 'even' };
const ROOF: Look = { color: 0x46545a, light: 0x8fb0b0, power: 0.16, wash: 'even' };
const FOUR = [0, 90, 180, 270];

/** 尖拱形的窗，貼在牆面上 */
function lancet(g: Pen, w: number, h: number, at: Vec3, look = GLASS) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h - w], [w * 0.36, h - w * 0.45], [0, h], [-w * 0.36, h - w * 0.45], [-w / 2, h - w]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.mesh(new THREE.ShapeGeometry(s), look, at);
}

/** 小尖塔：方柱上面接細長的尖錐 */
function pinnacle(g: Pen, r: number, h: number, at: Vec3, look = RIB) {
  g.cylinder(r, r, h * 0.45, at, look, 4);
  g.cylinder(r * 1.25, 0, h * 0.55, [at[0], at[1] + h * 0.45, at[2]], look, 4);
}

/** 窗上方的三角形山花，邊框亮、中間暗 */
function gablet(g: Pen, w: number, h: number, at: Vec3) {
  const [x, y, z] = at;
  g.bar([x - w / 2, y, z], [x, y + h, z], 0.55, RIB, 3);
  g.bar([x + w / 2, y, z], [x, y + h, z], 0.55, RIB, 3);
  g.cylinder(0.7, 0, 3, [x, y + h, z], RIB, 4);
}

/** 西側的一座塔：方形塔身三層，往上改成八角形，最上面是鏤空的尖頂 */
function spire(g: Pen) {
  g.box([22, 60, 22], [0, 0, 0], SHADE);
  for (const turn of FOUR)
    g.in({ turn }, (s) => {
      // 每層兩扇高窗，窗間的直肋把視線往上帶
      for (const [y, h] of [[2, 16], [21, 18], [42, 16]] as const) {
        for (const x of [-4.6, 4.6]) {
          lancet(s, 5.4, h, [x, y, 11.3]);
          s.box([0.5, h * 0.8, 0.6], [x, y, 11.4], RIB);
          gablet(s, 7.4, 6, [x, y + h - 3, 12.2]);
        }
        s.box([24, 1.1, 1.6], [0, y + h + 0.6, 11.2], RIB);
      }
      s.box([1.3, 60, 2], [0, 0, 11.6], RIB);
    });
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      g.box([4.6, 22, 4.6], [x * 11.4, 0, z * 11.4], STONE);
      g.box([3.9, 20, 3.9], [x * 11.2, 22, z * 11.2], STONE);
      g.box([3.3, 18, 3.3], [x * 11, 42, z * 11], STONE);
      for (const [y, d] of [[20, 13.4], [40, 12.8]] as const) pinnacle(g, 1.1, 11, [x * d, y, z * d]);
      // 八角塔身四角的角塔
      g.cylinder(2.7, 2.3, 24, [x * 9.8, 60, z * 9.8], STONE, 6);
      g.cylinder(2.9, 0, 15, [x * 9.8, 84, z * 9.8], RIB, 6);
      for (const [dx, dz] of [[2.6, 0], [0, 2.6]] as const) pinnacle(g, 0.8, 12, [x * (9.8 + dx), 74, z * (9.8 + dz)]);
    }
  g.cylinder(10, 9.4, 38, [0, 60, 0], SHADE, 8);
  for (let i = 0; i < 8; i++)
    g.in({ turn: i * 45 }, (s) => {
      lancet(s, 4.6, 29, [0, 63, 9.4]);
      s.box([0.5, 24, 0.5], [0, 63, 9.5], RIB);
      gablet(s, 7.4, 10, [0, 90, 9.4]);
      s.in({ turn: 22.5 }, (c) => {
        c.box([1.5, 38, 1.5], [0, 60, 10], RIB);
        pinnacle(c, 0.9, 11, [0, 98, 9.8]);
      });
    });
  // 鏤空尖頂：八根稜、水平環與交叉花格，裡面一層暗色襯底
  const radius = (y: number) => 8.6 * (1 - (y - 98) / 57) ** 0.94 + 0.35;
  const at = (i: number, y: number): Vec3 => [Math.sin((i + 0.5) * (Math.PI / 4)) * radius(y), y, Math.cos((i + 0.5) * (Math.PI / 4)) * radius(y)];
  g.cylinder(7, 0.2, 50, [0, 98, 0], { color: 0x424c48, light: 0x9fb8a8, power: 0.2, wash: 'even' }, 8);
  const rings = [98, 106, 114, 121, 128, 134, 140, 145, 150];
  for (let i = 0; i < 8; i++) {
    g.bar(at(i, 98), at(i, 152), 0.62, { ...RIB, wash: 'even', power: 0.5 }, 4);
    rings.forEach((y, k) => {
      g.bar(at(i, y), at(i + 1, y), 0.42, { ...RIB, wash: 'even', power: 0.42 }, 3);
      const next = rings[k + 1];
      if (next && k < 6) {
        g.bar(at(i, y), at(i + 1, next), 0.26, { ...RIB, wash: 'even', power: 0.34 }, 3);
        g.bar(at(i + 1, y), at(i, next), 0.26, { ...RIB, wash: 'even', power: 0.34 }, 3);
      }
      if (k % 2) g.cylinder(0.9, 0, 2.4, at(i, y), RIB, 3); // 稜上的捲葉
    });
  }
  g.cylinder(0.5, 0.5, 5, [0, 151, 0], RIB, 6);
  g.cylinder(1.9, 0.4, 1.6, [0, 154, 0], RIB, 6);
  // 塔頂的十字花：兩層張開的花瓣
  g.cylinder(0.55, 0.35, 6, [0, 155, 0], RIB, 6);
  for (const [y, r] of [[156.4, 1.9], [158.8, 1.2]] as const) g.cylinder(0.4, r, 0.9, [0, y, 0], RIB, 4);
}

/** 科隆大教堂。正面朝 z，中殿往後延伸 */
function cathedral(g: Pen) {
  for (const x of [-18.5, 18.5]) g.in({ at: [x, 0, 0] }, spire);
  // 雙塔之間的正立面：大門、大窗與山牆
  g.box([15, 48, 18], [0, 0, 0], SHADE);
  g.extrude([[-8, 0], [8, 0], [0, 22]], 3, [0, 46, 8], STONE);
  lancet(g, 11, 24, [0, 20, 9.3], { color: 0x33403f, light: 0xffd9a0, power: 0.28, wash: 'even' });
  for (const x of [-3, 0, 3]) g.box([0.6, 18, 0.6], [x, 20, 9.4], RIB);
  gablet(g, 14, 13, [0, 41, 10.2]);
  for (const [x, w] of [[0, 9], [-23, 5.5], [-14, 5.5], [14, 5.5], [23, 5.5]] as const) {
    lancet(g, w, w * 1.7, [x, 0, 12.4], { color: 0x3a2a1c, light: 0xffb870, power: 0.55, wash: 'even' });
    gablet(g, w * 1.5, w * 1.2, [x, w * 1.35, 13.2]);
  }
  // 中殿、側廊
  g.box([16, 45, 128], [0, 0, -72], SHADE);
  g.box([42, 20, 118], [0, 0, -68], SHADE);
  g.in({ at: [0, 45, -70], turn: 90 }, (s) => s.gable(126, 16.5, 19, [0, 0, 0], ROOF));
  // 兩側的飛扶壁：外側墩柱、斜撐與高窗
  for (const side of [90, -90])
    g.in({ at: [0, 0, 0], turn: side }, (s) => {
      for (let i = 0; i < 14; i++) {
        const x = (side > 0 ? 1 : -1) * (15 + i * 8.6);
        const mid = x + (side > 0 ? 1 : -1) * 4.3;
        lancet(s, 5.6, 15, [mid, 2, 21.2]);
        gablet(s, 7.6, 6, [mid, 15, 21.8]);
        lancet(s, 6, 22, [mid, 22, 8.2], { color: 0x2b3434, light: 0xffdfae, power: 0.16, wash: 'even' });
        s.box([0.4, 18, 0.4], [mid, 22, 8.4], RIB);
        gablet(s, 8, 7, [mid, 42, 9]);
        s.box([2, 26, 4], [x, 0, 22], STONE);
        pinnacle(s, 1.4, 20, [x, 26, 22]);
        s.box([1.5, 16, 2.4], [x, 20, 15], STONE);
        pinnacle(s, 1.1, 13, [x, 34, 15]);
        s.bar([x, 31, 21], [x, 43, 8.5], 0.75, RIB, 4);
        s.bar([x, 24, 21], [x, 34, 8.5], 0.75, RIB, 4);
        s.box([1.2, 46, 1.4], [x, 0, 8.4], RIB);
        pinnacle(s, 0.7, 8, [x, 45, 8.6]);
      }
      // 橫翼的側牆
      for (const d of [-1, 1])
        s.in({ at: [(side > 0 ? 1 : -1) * 78 + d * 10.2, 0, 0], turn: d * 90 }, (t) => {
          for (const x of [14, 23, 32]) {
            lancet(t, 5.6, 22, [-d * x, 20, 0.2], { color: 0x2b3434, light: 0xffdfae, power: 0.16, wash: 'even' });
            gablet(t, 7.6, 6, [-d * x, 40, 0.8]);
            t.box([1.3, 46, 1.6], [-d * (x + 4.5), 0, 0.3], RIB);
            pinnacle(t, 0.8, 9, [-d * (x + 4.5), 45, 0.4]);
          }
        });
      // 橫翼的端面
      const c = (side > 0 ? 1 : -1) * 78;
      s.box([20, 45, 40], [c, 0, 22], SHADE);
      s.in({ at: [c, 45, 22], turn: 90 }, (t) => t.gable(41, 16.5, 21, [0, 0, 0], ROOF));
      s.extrude([[-10.5, 0], [10.5, 0], [0, 19]], 1.5, [c, 45, 42], STONE);
      lancet(s, 12, 28, [c, 16, 42.3], { color: 0x33403f, light: 0xffd9a0, power: 0.26, wash: 'even' });
      for (const x of [-3, 0, 3]) s.box([0.6, 21, 0.6], [c + x, 16, 42.4], RIB);
      gablet(s, 17, 13, [c, 40, 43.2]);
      for (const x of [-7, 0, 7]) {
        lancet(s, 5, 10, [c + x, 0, 42.3], { color: 0x3a2a1c, light: 0xffb870, power: 0.4, wash: 'even' });
        gablet(s, 6.6, 6, [c + x, 8, 43]);
      }
      for (const x of [-10.5, 10.5]) {
        s.box([3.2, 46, 3.2], [c + x, 0, 42], STONE);
        pinnacle(s, 1.7, 20, [c + x, 46, 42]);
      }
    });
  // 東端的圓形後殿
  g.cylinder(8, 8, 45, [0, 0, -136], SHADE, 10);
  g.cylinder(9.5, 0, 16.5, [0, 45, -134], ROOF, 10);
  g.cylinder(20, 20, 20, [0, 0, -128], SHADE, 12);
  for (let i = 0; i < 9; i++)
    g.in({ at: [0, 0, -128], turn: 90 + i * 22.5 }, (s) => {
      s.box([2, 26, 4], [0, 0, 21], STONE);
      pinnacle(s, 1.4, 20, [0, 26, 21]);
      s.bar([0, 31, 20], [0, 43, 8], 0.75, RIB, 4);
    });
  // 十字交叉處的小尖塔
  g.cylinder(3.2, 2.6, 16, [0, 58, -78], RIB, 8);
  g.cylinder(3.4, 0, 34, [0, 74, -78], RIB, 8);
}

/** 青銅騎馬像，馬頭朝 x */
function rider(g: Pen) {
  const bronze: Look = { color: 0x6f9c88, light: 0xbfe6cc, power: 0.4 };
  const lump = (size: Vec3, at: Vec3, tilt = 0) => g.in({ at, scale: size, tilt }, (s) => s.ball(1, [0, 0, 0], bronze, 8));
  lump([4.2, 1.8, 1.6], [0, 6, 0]);
  g.bar([2.8, 6.4, 0], [5, 10, 0], 1, bronze, 6);
  lump([1.9, 0.8, 0.7], [5.8, 10, 0], -35);
  for (const [x, z, k] of [[2.8, 0.8, 1.6], [2.6, -0.8, 0], [-2.8, 0.8, 0], [-3, -0.8, -0.8]] as const) {
    g.bar([x, 5.4, z], [x + k, 2.8, z], 0.55, bronze, 5);
    g.bar([x + k, 2.8, z], [x + k * 0.6, 0, z], 0.4, bronze, 5);
  }
  g.tube([[-3.9, 6.6, 0], [-5.2, 5.6, 0], [-5.4, 2.6, 0]], 0.45, bronze);
  // 騎士與長袍
  g.lathe([[1.7, 0], [1.2, 1.6], [1.3, 3.6], [0.5, 4.6]], [-0.3, 7.2, 0], bronze, 8);
  g.ball(0.8, [-0.3, 12.6, 0], bronze, 7);
  g.bar([0.2, 10.8, 0.8], [2.6, 9.4, 1], 0.4, bronze);
}

/** 霍亨索倫橋：三跨鋼拱，每跨有前後三片拱 */
function bridge(g: Pen) {
  const steel: Look = { color: 0x7f8a6c, light: 0xffb14e, power: 0.62, wash: 'even' };
  const deck = 24;
  let x = -205;
  for (const [span, rise] of [[118, 38], [168, 50], [124, 40]] as const) {
    const n = Math.round(span / 11);
    for (const z of [-15, 0, 15]) {
      const low = (t: number): Vec3 => [x + span * t, deck + 2 + (rise - 7) * (1 - (t * 2 - 1) ** 2), z];
      const high = (t: number): Vec3 => [x + span * t, deck + 9 + rise * (1 - (t * 2 - 1) ** 2), z];
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n, (i + 1) / n];
        g.bar(low(a), low(b), 1.2, steel, 4);
        g.bar(high(a), high(b), 1.4, steel, 4);
        g.bar(i % 2 ? low(a) : high(a), i % 2 ? high(b) : low(b), 0.75, steel, 3);
        g.bar([x + span * a, deck, z], low(a), 0.65, steel, 3);
        if (z < 15) g.bar(high(a), [high(a)[0], high(a)[1], z + 15], 0.7, steel, 3);
      }
      g.bar([x + span, deck, z], high(1), 1.2, steel);
    }
    g.lamps(Array.from({ length: n + 1 }, (_, i): Vec3 => [x + (span * i) / n, deck + 9 + rise * (1 - ((i / n) * 2 - 1) ** 2) + 1.5, 16]), 0xffc870, 2.4);
    x += span;
  }
  g.box([440, 4, 38], [0, deck - 4, 0], { color: 0x4d5148, light: 0xffa84a, power: 0.35, wash: 'even' });
  g.string([-215, deck + 5, 20], [215, deck + 5, 20], 40, 0xffb765, 2.6);
  for (const px of [-87, 81]) g.box([13, deck - 3, 46], [px, 0, 0], { color: 0xb59068, light: 0xffa030, power: 0.9, wash: 'down' });
  // 橋頭的石座與騎馬像
  for (const px of [-214, 214])
    for (const z of [-24, 24]) {
      g.box([13, deck + 10, 11], [px, 0, z], { color: 0x9c8b74, light: 0xffc27a, power: 0.5 });
      g.in({ at: [px, deck + 10, z], scale: [px < 0 ? 1.3 : -1.3, 1.3, 1.3] }, rider);
    }
}

/** 大聖馬丁教堂：粗壯的方塔，四角各有一座細長的八角塔 */
function stMartin(g: Pen) {
  const wall: Look = { color: 0xc4b8a2, light: 0xffdba8, power: 0.42 };
  const slate: Look = { color: 0x515c66, light: 0xc8b894, power: 0.2, wash: 'even' };
  g.box([20, 24, 46], [0, 0, -30], wall);
  g.in({ at: [0, 24, -30], turn: 90 }, (s) => s.gable(46, 11, 21, [0, 0, 0], slate));
  // 東側三個半圓後殿
  for (const [x, z] of [[0, 14], [-15, 0], [15, 0]] as const) {
    g.cylinder(9, 9, 20, [x, 0, z], wall, 14);
    g.cylinder(9.8, 0, 8, [x, 20, z], slate, 14);
    for (let i = 0; i < 7; i++) g.in({ at: [x, 0, z], turn: -90 + i * 30 }, (s) => lancet(s, 2.6, 6, [0, 11, 9.1], { color: 0x4a3524, light: 0xffc070, power: 0.4, wash: 'even' }));
  }
  g.box([20, 48, 20], [0, 0, 0], wall);
  for (const turn of FOUR)
    g.in({ turn }, (s) => {
      for (const y of [26, 37]) for (const x of [-5.4, 0, 5.4]) lancet(s, 3.4, 8, [x, y, 10.2], { color: 0x2c2620, light: 0xffc070, power: 0.18, wash: 'even' });
      s.extrude([[-10, 0], [10, 0], [0, 10]], 1.5, [0, 48, 9.6], wall);
    });
  g.cylinder(11.5, 0, 46, [0, 48, 0], slate, 8);
  for (const x of [-11, 11])
    for (const z of [-11, 11]) {
      g.cylinder(3.3, 3.1, 56, [x, 0, z], wall, 8);
      g.cylinder(3.9, 0, 17, [x, 56, z], slate, 8);
    }
  g.box([2.6, 0.5, 0.5], [0, 96, 0], RIB);
  g.box([0.5, 5.5, 0.5], [0, 93, 0], RIB);
}

/** 老城河岸的窄屋：陡三角山牆朝河，每棟顏色不同 */
function houses(k: Kit, from: number, to: number, r: number) {
  const paint = [0xe6d2a4, 0xc9634a, 0x7fa3b8, 0xf0e4d0, 0xd99a4e, 0x88a878, 0xb8586a, 0xe8b87a];
  const rand = k.random;
  for (let b = from; b < to; ) {
    const w = 13 + rand() * 6;
    const step = ((w + 0.6) / r / Math.PI) * 180;
    b += step / 2;
    const h = 24 + rand() * 13;
    const peak = w * (0.75 + rand() * 0.4);
    const color = paint[Math.floor(rand() * paint.length)]!;
    k.at({ bearing: b, r, y: 5 }, (g) => {
      g.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + peak], [-w / 2, h]], 24, [0, 0, 0], { color, light: color, power: 0.24, windows: { color: 0xffc878, on: 0.5, size: [w / 3.5, 6], power: 0.6 } });
      for (const s of [-1, 1]) g.bar([(s * w) / 2, h, -1], [0, h + peak + 0.6, -1], 1, { color: 0x4a3a3a }, 4);
    });
    b += step / 2;
  }
}

/** 起重機造型的大樓：高塔上往河面挑出一段橫樓 */
function craneHouse(g: Pen) {
  const glass: Look = { color: 0x5f7688, light: 0x7fb0d8, power: 0.12, windows: { color: 0xe8f2ff, on: 0.4, size: [6, 5], power: 0.5 } };
  g.box([22, 50, 17], [0, 0, -26.5], glass);
  g.box([34, 18, 70], [0, 50, 0], glass);
  g.box([35, 1, 71], [0, 49.4, 0], { color: 0xd0dcea, light: 0xbfe0ff, power: 0.7, wash: 'even' });
  g.box([7, 50, 7], [0, 0, 8], glass);
}

export default city({
  sky: { horizon: 0x273b69 },
  echo: 'skyline',
  build(k) {
    const far = 1560;
    k.land({ from: -180, to: 14, color: 0x2a3040 });
    k.land({ from: 14, to: 50, r: far, color: 0x2a3040 });
    k.land({ from: 50, to: 180, color: 0x2a3040 });
    k.hills({ r: 2500, height: 90, seed: 21, color: 0x22305a });
    k.at({ bearing: -4.5, r: 1000, y: 8, turn: -50, scale: 2.4 }, cathedral);
    k.at({ bearing: 32, r: 1130, turn: -10, scale: 1.4 }, bridge);
    k.at({ bearing: -22, r: 985, y: 5, scale: 2.1, turn: -12 }, stMartin);
    houses(k, -40, -26.5, 905);
    houses(k, -17.5, -13, 905);
    // 斜著擺，才看得出側面是倒 L 形
    [-60, -53, -46].forEach((bearing) => k.at({ bearing, r: 935, y: 4, scale: 1.25, turn: 48 }, craneHouse));
    // 河對岸看得到的電視塔
    k.at({ bearing: 12.6, r: 1700, y: 5 }, (g) => {
      const c: Look = { color: 0x9aa2ae, light: 0xbcd0f0, power: 0.35 };
      g.lathe([[9, 0], [5.5, 60], [5, 150]], [0, 0, 0], c, 12);
      g.lathe([[5, 0], [19, 8], [20, 13], [20, 17], [16, 22], [16, 28], [5, 34]], [0, 148, 0], { ...c, windows: { color: 0xffe0b0, on: 0.8, size: [6, 4] } }, 20);
      g.cylinder(3, 0.8, 76, [0, 182, 0], c, 6);
      g.lamps([[0, 260, 0], [0, 218, 0]], 0xff3b2a, 7, true);
    });
    // 橋北岸的藍色圓頂帳篷劇場
    k.at({ bearing: 56, r: 960, y: 5 }, (g) => {
      const skin: Look = { color: 0x2f55c8, light: 0x3a7cff, power: 0.34, wash: 'up' };
      g.mesh(new THREE.CylinderGeometry(42, 42, 74, 22, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), skin, [0, 0, 0]);
      for (const z of [-30, 0, 30, 38]) g.tube(Array.from({ length: 13 }, (_, i): Vec3 => [Math.cos((i / 12) * Math.PI) * 47, Math.sin((i / 12) * Math.PI) * 47, z]), 1.2, { color: 0xe6ecf6, light: 0xdfe8ff, power: 0.8, wash: 'even' });
    });
    const brick = [0x8d7c6a, 0xa8967e, 0x7a6a60, 0x9a8a80];
    k.blocks({ from: -95, to: -13, count: 60, r: [945, 1240], height: [22, 50], width: [18, 34], colors: brick, roof: 'gable', roofColor: 0x6a5450, clear: [[-65, -42], [-28, -16]], light: 0xffc890, power: 0.12 });
    k.blocks({ from: 52, to: 95, count: 26, r: [1040, 1260], height: [24, 58], colors: brick, roof: 'hip', roofColor: 0x3f4450, light: 0xffc890, power: 0.12 });
    k.blocks({ from: 14, to: 50, count: 34, r: [1590, 1750], height: [24, 80], width: [26, 50], colors: brick, windows: { on: 0.5 } });
    k.blocks({ from: 95, to: 265, count: 60, height: [20, 60], roof: 'hip', colors: brick });
    k.trees({ from: -14, to: 13, count: 60, r: [882, 915], size: [12, 20], color: 0x2f5238, light: 0xa8d070, power: 0.1 });
    k.trees({ from: 50, to: 100, count: 46, size: [12, 20], clear: [[52, 60]] });
    k.trees({ from: 100, to: 310, count: 70 });
    // 河上的遊船
    for (const [bearing, r] of [[-19, 845], [-33, 850], [62, 840]] as const)
      k.at({ bearing, r, turn: 6 }, (g) => {
        g.box([62, 4, 11], [0, -1, 0], { color: 0xe8ecf0, light: 0xffe8c8, power: 0.35 });
        g.box([50, 5, 9], [0, 3, 0], { color: 0xd0d8e0, windows: { on: 0.95, size: [4, 5], power: 1 } });
        g.string([-29, 11, 3], [29, 11, 3], 12, 0xffdca0, 2);
      });
    k.quay({ from: -180, to: 13 });
    k.quay({ from: 51, to: 180 });
    k.quay({ from: 15, to: 49, r: far });
  },
});
