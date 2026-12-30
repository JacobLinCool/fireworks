import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** 天空塔：細長的混凝土柱，頂端張開托住觀景艙，上面是一節節縮小的塔身與天線 */
function skyTower(g: Pen) {
  const concrete: Look = { color: 0xd8d4cc, light: 0xdfe8ff, power: 0.62 };
  const dark: Look = { color: 0x2a3040, windows: { color: 0xfff0d0, on: 0.6, size: [3, 3.4], power: 0.8 } };
  const ring: Look = { color: 0xf0f4ff, light: 0xffffff, power: 1.05, wash: 'even' };
  const purple: Look = { color: 0xd8c8e0, light: 0xc060ff, power: 0.8, wash: 'even' };
  const pink: Look = { color: 0xe8d0e8, light: 0xff70d8, power: 0.9, wash: 'even' };
  g.box([88, 30, 60], [0, 0, 0], { color: 0x9a94a0, light: 0xffc888, power: 0.35, windows: { color: 0xffdca8, on: 0.45, size: [6, 6], power: 0.6 } });
  g.box([60, 12, 44], [0, 30, 0], { color: 0xa8a2aa, light: 0xc060ff, power: 0.35 });
  // 塔底向外撐開的八隻腳
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    g.bar([Math.cos(a) * 17, 20, Math.sin(a) * 17], [Math.cos(a) * 6.5, 66, Math.sin(a) * 6.5], 2.2, concrete, 6);
  }
  g.cylinder(8.4, 7.6, 146, [0, 20, 0], concrete, 20);
  // 電梯井的直向窗縫
  for (const turn of [18, 138, 258]) g.in({ turn }, (s) => {
    s.box([3.2, 134, 1], [0, 42, 7.8], { color: 0x202838 });
    for (let i = 0; i < 13; i++) s.box([2.2, 5, 1], [0, 46 + i * 10, 8.2], { color: 0xfff0c8, light: 0xffe8b8, power: 0.8, wash: 'even' });
  });
  g.lathe([[7.6, 0], [8.4, 10], [11, 22], [12, 26], [12, 36]], [0, 162, 0], concrete, 24);
  g.cylinder(11.4, 11.4, 9, [0, 198, 0], { color: 0x1c2438 }, 24);
  // 觀景艙：由下往上層層張開
  g.lathe([[11.4, 0], [13, 2], [13, 5]], [0, 206, 0], ring, 28);
  g.cylinder(14, 16.5, 5, [0, 211, 0], dark, 28);
  g.cylinder(17, 17, 1.8, [0, 216, 0], ring, 28);
  g.cylinder(17, 21, 5.5, [0, 217.8, 0], dark, 28);
  g.cylinder(22.5, 22.5, 2.4, [0, 223.3, 0], ring, 32);
  g.lathe([[22, 0], [18, 3.5], [14, 5], [11, 6]], [0, 225.7, 0], { color: 0x586078, light: 0x9a80ff, power: 0.4, wash: 'even' }, 28);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.bar([Math.cos(a) * 22, 225, Math.sin(a) * 22], [Math.cos(a) * 24.5, 230, Math.sin(a) * 24.5], 0.5, ring, 3);
  }
  g.lathe([[10.5, 0], [10, 6], [8, 13], [6.8, 19]], [0, 231, 0], purple, 20);
  g.cylinder(11, 11, 2.2, [0, 247, 0], ring, 24);
  g.lathe([[8, 0], [6.4, 4], [5.4, 10]], [0, 249, 0], pink, 18);
  g.cylinder(7, 7, 1.6, [0, 259, 0], ring, 18);
  // 天線：三節，越往上越細
  g.cylinder(3.6, 3.2, 26, [0, 260, 0], pink, 10);
  g.cylinder(4.4, 4.4, 1.6, [0, 286, 0], ring, 10);
  g.cylinder(2.3, 2, 24, [0, 287, 0], purple, 8);
  for (const y of [292, 299, 306]) g.cylinder(3.2, 3.2, 1.2, [0, y, 0], pink, 8);
  g.cylinder(1.3, 0.6, 32, [0, 311, 0], ring, 6);
  g.lamps([[0, 346, 0]], 0xff3b2a, 8, true);
  g.lamps([[23, 224, 0], [-23, 224, 0]], 0xff3b2a, 4, true);
}

/** 海港大橋：整座橋面像一道緩坡拱起，中央主跨的桁架在橋面上方，兩旁的在橋面下方 */
function harbourBridge(g: Pen) {
  const end = 330;
  const main = 92;
  const deck = (x: number) => 12 + 40 * (1 - (x / end) ** 2) ** 1.15;
  const steel: Look = { color: 0x9aa6ac, light: 0x8fc8ff, power: 0.6, wash: 'even' };
  const bright: Look = { color: 0xc8d4dc, light: 0x9fdcff, power: 0.95, wash: 'even' };
  const road: Look = { color: 0x8c9094, light: 0xffd8a0, power: 0.4, wash: 'even' };
  const n = 60;
  for (let i = 0; i < n; i++) {
    const [a, b] = [-end + (i / n) * end * 2, -end + ((i + 1) / n) * end * 2];
    const angle = (Math.atan2(deck(b) - deck(a), b - a) * 180) / Math.PI;
    g.in({ at: [(a + b) / 2, (deck(a) + deck(b)) / 2, 0], tilt: angle }, (s) => s.box([(b - a) * 1.06, 4, 34], [0, -2, 0], road));
  }
  // 主跨的弧形上桁架
  const top = (x: number) => deck(x) + 29 * Math.max(0, 1 - (x / main) ** 2) ** 0.8;
  const m = 18;
  for (const z of [-13, 13]) {
    for (let i = 0; i < m; i++) {
      const [a, b] = [-main + (i / m) * main * 2, -main + ((i + 1) / m) * main * 2];
      g.bar([a, top(a), z], [b, top(b), z], 1.7, bright);
      g.bar([a, deck(a), z], [a, top(a), z], 0.9, steel, 3);
      const left = i < m / 2;
      g.bar([a, left ? top(a) : deck(a), z], [b, left ? deck(b) : top(b), z], 0.85, steel, 3);
    }
    // 橋面下的桁架：靠近主橋墩最深，往岸邊變淺
    for (const s of [-1, 1]) {
      const w = 13;
      const low = (x: number) => deck(x) - 5 - 15 * Math.max(0, 1 - Math.abs(x - 110) / 200) - 2;
      for (let i = 0; i < 15; i++) {
        const [a, b] = [main + i * w, main + (i + 1) * w];
        const p = (x: number, up: boolean): Vec3 => [s * x, up ? deck(x) - 3 : low(x), z];
        g.bar(p(a, false), p(b, false), 1.3, steel);
        g.bar(p(a, true), p(a, false), 0.8, steel, 3);
        g.bar(p(a, i % 2 === 0), p(b, i % 2 !== 0), 0.8, steel, 3);
      }
    }
  }
  const pier: Look = { color: 0xb8b0a0, light: 0xffd8a8, power: 0.5 };
  for (const s of [-1, 1]) for (const x of [main + 5, 160, 222, 280]) {
    const h = deck(x) - (x < 270 ? 17 * Math.max(0, 1 - Math.abs(x - 110) / 200) + 7 : 3);
    g.in({ at: [s * x, -2, 0], scale: [0.55, 1, 1.5] }, (q) => q.cylinder(14, 11, h * 0.62, [0, 0, 0], pier, 4));
    g.in({ at: [s * x, h * 0.62 - 2, 0], scale: [0.55, 1, 1.5] }, (q) => q.cylinder(11, 19, h * 0.38 + 2, [0, 0, 0], pier, 4));
  }
  for (const z of [-17, 17]) g.lamps(Array.from({ length: 41 }, (_, i): Vec3 => { const x = (i / 20 - 1) * end; return [x, deck(x) + 8, z]; }), 0xffd8a0, 2.6);
  g.lamps(Array.from({ length: 31 }, (_, i): Vec3 => { const x = (i / 15 - 1) * main; return [x, top(x) + 2, 14]; }), 0x8fe0ff, 3.4);
}

/** 渡輪大樓：紅磚牆、土黃色立柱、橘紅斜屋頂，中央是方錐頂的鐘塔 */
function ferryBuilding(g: Pen) {
  const brick: Look = { color: 0xa84a2c, light: 0xff8a50, power: 0.34, windows: { color: 0xffe0a8, on: 0.8, size: [7.1, 13], power: 0.55 } };
  const ochre: Look = { color: 0xd8a858, light: 0xffc068, power: 0.5 };
  const trim: Look = { ...ochre, power: 0.6, wash: 'even' };
  g.box([112, 50, 30], [0, 2, -2], brick);
  g.box([112, 20, 1], [0, 0, 13.6], { color: 0x5a4028, light: 0xffc878, power: 0.7, wash: 'down' });
  g.arcade(114, 17, 5, 9, [0, 0, 15], ochre, { open: 0.68, rise: 0.8 });
  for (const y of [17, 36, 50]) g.box([116, 2.4, 36], [0, y, 0], trim);
  for (const x of [-56, -44, -24, -13.6, -4.5, 4.5, 13.6, 24, 44, 56]) g.box([2.8, 34, 4], [x, 18, 13.6], ochre);
  for (const x of [-34, 34]) {
    // 兩側突出的大窗，上面是半圓拱
    g.box([17, 33, 4], [x, 18, 13.8], ochre);
    g.box([12, 11, 1], [x, 21, 16], { color: 0xc0a870, light: 0xffe4b0, power: 0.7, wash: 'even' });
    g.extrude([[-6, 39], [6, 39], ...Array.from({ length: 9 }, (_, i): Point => [Math.cos((i / 8) * Math.PI) * 6, 41 + Math.sin((i / 8) * Math.PI) * 6])], 1, [x, 0, 16], { color: 0xc0a870, light: 0xffe4b0, power: 0.7, wash: 'even' });
  }
  g.box([108, 5, 26], [0, 52, -2], { color: 0x506068, light: 0xffe0b0, power: 0.4, wash: 'even' });
  g.in({ at: [0, 57, -2], scale: [1, 1, 0.3] }, (s) => s.cylinder(81, 66, 7, [0, 0, 0], { color: 0xb85a34, light: 0xff9058, power: 0.32, wash: 'even' }, 4));
  g.box([17, 20, 17], [0, 54, 3], ochre);
  g.in({ at: [0, 67, 11.8], lean: 90 }, (s) => {
    s.cylinder(5.6, 5.6, 1, [0, 0, 0], trim, 20);
    s.cylinder(4.6, 4.6, 1, [0, 0.6, 0], { color: 0xffffff, light: 0xfff2d0, power: 1.1, wash: 'even' }, 20);
  });
  g.box([20, 2, 20], [0, 74, 3], trim);
  g.box([13, 17, 13], [0, 76, 3], { ...ochre, power: 0.6 });
  g.box([4, 9, 1], [0, 80, 9.8], { color: 0x3a2818 });
  for (const x of [-6.5, 6.5]) g.box([3, 17, 3], [x, 76, 9.5], trim);
  g.box([17, 2, 17], [0, 93, 3], trim);
  g.cylinder(11, 4, 15, [0, 95, 3], ochre, 4);
  g.cylinder(2.4, 2.4, 3, [0, 110, 3], trim, 8);
  g.cylinder(0.7, 0.3, 14, [0, 113, 3], trim, 5);
}

/** 停在碼頭的帆船：只露出船身、桅杆與固定用的鋼索 */
function yacht(g: Pen, h: number, sail: boolean) {
  const hull: Look = { color: 0xe8ecf0, light: 0xffe8c8, power: 0.35, wash: 'even' };
  g.extrude([[-h * 0.42, 1.8], [-h * 0.36, 0], [h * 0.3, 0], [h * 0.48, 2.4]], h * 0.16, [0, 0, 0], hull);
  g.box([h * 0.3, 1.3, h * 0.1], [-h * 0.06, 2, 0], { color: 0x4a5264, light: 0xffd090, power: 0.8, wash: 'even' });
  g.cylinder(0.42, 0.25, h, [h * 0.06, 1.5, 0], { color: 0xd8dce4, light: 0xf0f4ff, power: 0.5, wash: 'even' }, 4);
  g.bar([h * 0.06, 3.6, 0], [-h * 0.34, 3.4, 0], 0.4, hull);
  if (sail) {
    const cloth: Look = { color: 0xf4f0e8, light: 0xfff2dc, power: 0.42 };
    g.extrude([[h * 0.045, 4], [-h * 0.34, 4], [-h * 0.12, h * 0.6], [h * 0.045, h]], 0.3, [0, 0, 0], cloth);
    g.extrude([[h * 0.09, h * 0.86], [h * 0.44, 3], [h * 0.12, 4]], 0.3, [0, 0, 0], { ...cloth, light: 0xa8d8ff });
  } else {
    g.bar([h * 0.06, h, 0], [h * 0.46, 2.4, 0], 0.22, hull, 3);
    g.bar([h * 0.06, h, 0], [-h * 0.4, 2, 0], 0.22, hull, 3);
  }
  g.lamps([[h * 0.06, h + 2, 0]], 0xfff0d0, 2);
}

/** 頂端戴著一圈斜斜光環的玻璃高樓，正面微微鼓起 */
function haloTower(g: Pen) {
  const glass: Look = { color: 0x3c6a80, light: 0x70c0d8, power: 0.12, wash: 'even', windows: { color: 0xfff0d4, on: 0.4, size: [4.4, 4.4], power: 0.7 } };
  g.in({ scale: [1, 1, 0.75] }, (s) => s.cylinder(25, 25, 200, [0, 0, 0], glass, 8));
  g.box([13, 212, 34], [0, 0, -2], { ...glass, color: 0x54788a });
  g.in({ at: [0, 216, 0], tilt: 9, scale: [1, 1, 0.8] }, (s) => {
    s.lathe([[24, 0], [33, 1.5], [33, 4], [24, 5], [24, 0]], [0, 0, 0], { color: 0xd8e8f0, light: 0xbfeaff, power: 0.75, wash: 'even' }, 32);
  });
  for (const x of [-17, 0, 17]) g.bar([x, 198, 8], [x * 1.4, 218 + x * 0.2, 10], 1, { color: 0xc0d0d8, light: 0xbfeaff, power: 0.5, wash: 'even' });
}

/** 火山丘：圓錐截去尖端，頂上凹進去是火山口，山坡有一圈圈梯田般的平臺 */
function volcano(g: Pen, r: number, h: number) {
  const grass: Look = { color: 0x3a5a4c, light: 0x90c0a0, power: 0.035, wash: 'even' };
  const outline: Point[] = [[r, 0], [r * 0.78, h * 0.24], [r * 0.7, h * 0.27], [r * 0.52, h * 0.55], [r * 0.45, h * 0.58], [r * 0.36, h * 0.86], [r * 0.29, h * 0.98], [r * 0.24, h], [r * 0.19, h * 0.95], [r * 0.05, h * 0.84]];
  const m = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const p = m.getAttribute('position');
  // 火山口邊緣一側較高
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.05 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 2 + 0.6)));
  m.computeVertexNormals();
  g.mesh(m, grass);
}

export default city({
  sky: { horizon: 0x27436c },
  echo: 'open',
  build(k) {
    k.land({ from: -26, to: 21, color: 0x28333c });
    k.land({ from: 55, to: 296, color: 0x24343a });
    k.hills({ from: -12, to: 100, r: 2300, height: 120, seed: 31, color: 0x20345a, lights: 120 });
    // 朗伊托托島：兩側對稱的緩坡，正中央才有一小截隆起的山頂
    k.hills({
      r: 1900,
      depth: 520,
      rough: 0.008,
      color: 0x2d5468,
      ridge: [[-60, 0], [-58, 18], [-53, 66], [-47, 128], [-42.2, 180], [-41, 206], [-40.2, 222], [-39.4, 214], [-38.4, 228], [-37.4, 215], [-36.6, 222], [-35.8, 204], [-34.6, 180], [-30, 128], [-24, 66], [-19, 18], [-16, 0]],
    });
    k.at({ bearing: -3, r: 1010, y: 5, scale: 1.13 }, skyTower);
    k.at({ bearing: 37, r: 1010, turn: 6, scale: 1.02 }, harbourBridge);
    k.at({ bearing: 15.5, r: 1120, y: 5 }, haloTower);
    k.at({ bearing: 10, r: 925, y: 5, scale: 1.05 }, ferryBuilding);
    k.at({ bearing: -17, r: 1330, y: 4 }, (g) => volcano(g, 235, 96));
    k.at({ bearing: 72, r: 1300, y: 4 }, (g) => volcano(g, 230, 80));
    const glass = { colors: [0x3a4c66, 0x46566e, 0x5a6070, 0x2e4058], windows: { color: 0xfff0d4, on: 0.36, power: 0.7 } };
    k.blocks({ from: -16, to: 18.5, count: 26, r: [1060, 1260], height: [70, 195], bias: 1.2, clear: [[-6.5, 0.5], [-26, -10], [13.4, 17.6]], beacon: true, ...glass });
    k.blocks({ from: -25, to: 19, count: 34, r: [890, 985], height: [18, 62], clear: [[-7, 1], [6, 14]], ...glass });
    k.blocks({ from: -24, to: -11, count: 12, r: [1000, 1110], height: [14, 34], roof: 'hip', roofColor: 0x5a4a50, colors: [0xb8b4a8, 0x9aa0a4], light: 0xffc890, power: 0.12 });
    // 北岸與背後是低矮的斜頂木屋
    const villa = { roof: 'hip' as const, roofColor: 0x564a54, colors: [0xc0bcb0, 0xa4aaa8, 0x8c9498], light: 0xffc890, power: 0.13, windows: { color: 0xffd49a, on: 0.55, size: [6, 7] as const } };
    k.blocks({ from: 56, to: 110, count: 60, r: [890, 1180], height: [12, 30], width: [22, 38], ...villa });
    k.blocks({ from: 110, to: 295, count: 84, height: [12, 30], width: [22, 38], ...villa });
    // 碼頭：浮臺與一根根桅杆
    for (let i = 0; i < 26; i++) k.at({ bearing: -24 + i * 1.65 + k.random(), r: 838 + (i % 2) * 14, turn: -20 + k.random() * 40 }, (g) => yacht(g, 15 + g.random() * 7, false));
    for (const [bearing, r] of [[-31, 720], [-43, 820], [-58, 780], [24, 700], [44, 790], [-14, 740], [66, 760]] as const) k.at({ bearing, r, turn: -30 + k.random() * 60 }, (g) => yacht(g, 21, true));
    k.trees({ from: -25, to: 20, count: 34, size: [10, 18], clear: [[-6, 0], [5, 15]], color: 0x274c40 });
    k.trees({ from: 56, to: 294, count: 130, r: [890, 1180], size: [12, 22], color: 0x274c40 });
    k.quay({ from: -25, to: 20 });
    k.quay({ from: 56, to: 295 });
  },
});
