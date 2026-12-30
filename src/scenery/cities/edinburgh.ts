import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const STONE: Look = { color: 0xb8a284, light: 0xffc878, power: 0.46 };
const BRIGHT: Look = { color: 0xd8c4a0, light: 0xffd690, power: 0.7 };
const DIM: Look = { color: 0x9a8870, light: 0xffc070, power: 0.26 };
const SLATE: Look = { color: 0x464b58, light: 0xb0a890, power: 0.12, wash: 'even' };
const PANE: Look = { color: 0x6a4a24, light: 0xffb850, power: 0.8, wash: 'even' };
const DARK: Look = { color: 0x2a2824, light: 0xffc080, power: 0.06, wash: 'even' };
// 被煤煙燻黑的砂岩
const SOOT: Look = { color: 0x38332e, light: 0xffc890, power: 0.13 };
const SOOTLIT: Look = { color: 0x625849, light: 0xffd4a0, power: 0.26 };

const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);
function lancet(g: Pen, w: number, h: number, at: Vec3, look = DARK) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h - w * 0.8], [w * 0.3, h - w * 0.3], [0, h], [-w * 0.3, h - w * 0.3], [-w / 2, h - w * 0.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.mesh(new THREE.ShapeGeometry(s), look, at);
}
function pinnacle(g: Pen, r: number, h: number, at: Vec3, look = SOOTLIT) {
  g.cylinder(r, r * 0.9, h * 0.45, at, look, 4);
  g.cylinder(r * 1.35, 0, h * 0.55, [at[0], at[1] + h * 0.45, at[2]], look, 4);
}
/** 牆頂的城垛 */
function crenels(g: Pen, w: number, y: number, z: number, look = STONE, size = 3) {
  const n = Math.max(2, Math.round(w / (size * 2)));
  for (let i = 0; i < n; i++) g.box([size, size * 0.8, 2], [-w / 2 + ((i + 0.5) * w) / n, y, z], look);
}
/** 階梯形山牆的房屋，屋脊沿 x，兩端有煙囪 */
function crowstep(g: Pen, w: number, h: number, d: number, at: Vec3, rows: number, cols: number, look = STONE) {
  g.in({ at }, (s) => {
    s.box([w, h, d], [0, 0, 0], look);
    const peak = d * 0.62;
    s.gable(w - 1, peak, d, [0, h, 0], SLATE);
    for (const e of [-1, 1]) {
      for (let i = 0; i < 6; i++) s.box([2, peak / 6 + 0.4, d * (1 - i / 6)], [e * (w / 2 - 1), h + (peak * i) / 6, 0], look);
      s.box([3, 7, 7], [e * (w / 2 - 1.4), h + peak - 1, 0], DIM);
      for (const z of [-2, 0, 2]) s.cylinder(0.8, 0.6, 2.4, [e * (w / 2 - 1.4), h + peak + 6, z], DIM, 5);
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) panel(s, 2.4, 4, [-w / 2 + ((c + 0.5) * w) / cols, h * ((r + 0.35) / rows), d / 2 + 0.3], g.random() > 0.45 ? PANE : DARK);
    s.box([w + 0.8, 1, d + 0.8], [0, h - 0.6, 0], BRIGHT);
  });
}

/** 城堡岩：火山岩的黑色峭壁，左高右低，頂端是一圈城牆 */
const crest = (x: number) => (x < 40 ? 96 : 96 - (x - 40) * 0.17);
function castleRock(g: Pen) {
  const n = 100;
  const rand = g.random;
  const jag = Array.from({ length: n }, () => rand());
  const wob = (i: number) => jag[((i % n) + n) % n]!;
  // [高度比例, 半徑比例, 凹凸]
  const rings: [number, number, number][] = [[-0.05, 1.42, 0.05], [0.2, 1.25, 0.07], [0.34, 1.12, 0.08], [0.52, 1.05, 0.13], [0.72, 1, 0.12], [0.88, 0.95, 0.07], [1, 0.9, 0.02]];
  const at = (i: number, k: number): Vec3 => {
    const [y, f, j] = rings[k]!;
    const a = (i / n) * Math.PI * 2;
    // 相鄰幾圈用相近的亂數，岩壁就會出現直立的裂溝
    const m = f + (wob(i + (k > 4 ? 1 : 0)) - 0.5) * j * 2 + (wob(i * 5 + k * 11) - 0.5) * j * 0.8;
    const x = Math.sin(a) * 222 * m;
    return [x, crest(x) * (y + (k > 0 && k < 6 ? (wob(i * 3 + k) - 0.5) * 0.09 : 0)), Math.cos(a) * 80 * m];
  };
  const build = (k: number, look: Look) => {
    const pos: number[] = [];
    for (let i = 0; i < n; i++) pos.push(...at(i, k), ...at(i + 1, k), ...at(i, k + 1), ...at(i, k + 1), ...at(i + 1, k), ...at(i + 1, k + 1));
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  };
  build(0, { color: 0x34502f, light: 0xb8d870, power: 0.05 });
  build(1, { color: 0x3f5236, light: 0xd0d080, power: 0.09 });
  const basalt = (power: number): Look => ({ color: 0x55534e, light: 0xf0dcb4, power });
  build(2, basalt(0.1));
  build(3, basalt(0.15));
  build(4, basalt(0.13));
  build(5, basalt(0.19));
  // 環繞山頂的城牆
  const m = 40;
  for (let i = 0; i < m; i++) {
    const p = (k: number): Point => { const a = (k / m) * Math.PI * 2; return [Math.sin(a) * 222 * 0.9, Math.cos(a) * 80 * 0.9]; };
    const [a, b] = [p(i), p(i + 1)];
    if (a[1] < -30) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const x = (a[0] + b[0]) / 2;
    g.in({ at: [x, crest(x) - 9, (a[1] + b[1]) / 2], turn: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }, (w) => {
      w.box([len + 1, 22, 5], [0, 0, 0], STONE);
      w.box([len + 1, 1, 6], [0, 18.6, 0], BRIGHT);
      crenels(w, len, 22, 0, STONE, 3.4);
    });
  }
}

/** 城牆轉角懸挑的小圓塔 */
function bartizan(g: Pen, at: Vec3) {
  const [x, y, z] = at;
  g.cylinder(1.6, 4, 5, [x, y - 5, z], STONE, 10);
  g.cylinder(4, 4, 8, [x, y, z], BRIGHT, 10);
  g.cylinder(4.8, 0, 7, [x, y + 8, z], SLATE, 10);
}

/** 愛丁堡城堡：半月砲台、王宮、戰爭紀念堂與長長的營房 */
function castle(g: Pen) {
  castleRock(g);
  // 半月砲台：巨大的弧形石牆，四道水平石帶
  const moon = (y: number) => 47 - (y - 70) * 0.07;
  g.cylinder(moon(66), moon(130), 64, [-116, 66, 26], { ...STONE, power: 0.62 }, 36);
  for (const y of [82, 95, 108, 120]) g.cylinder(moon(y) + 0.9, moon(y) + 0.9, 1.4, [-116, y, 26], BRIGHT, 36);
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * Math.PI * 1.3 - Math.PI * 0.65;
    g.in({ at: [-116 + Math.sin(a) * 42, 130, 26 + Math.cos(a) * 42], turn: (a * 180) / Math.PI }, (s) => s.box([6, 5, 3], [0, 0, 0], STONE));
  }
  for (let i = 0; i < 7; i++) g.in({ at: [-116, 124, 26], turn: -66 + i * 22 }, (s) => panel(s, 3, 3.4, [0, 0, 43.8], PANE));
  // 前牆砲台
  g.in({ at: [-42, 78, 52], turn: 4 }, (s) => { s.box([84, 34, 7], [0, 0, 0], STONE); s.box([84, 1.2, 8.4], [0, 28, 0], BRIGHT); crenels(s, 84, 34, 0, STONE, 4); });

  // 王宮：城堡的最高點，窗戶多、轉角有圓頂小塔
  crowstep(g, 54, 62, 32, [-166, 92, -4], 6, 6);
  g.box([46, 70, 30], [-122, 92, -14], STONE);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) panel(g, 2.6, 4.6, [-141 + c * 7.4, 128 + r * 8.4, 1.3], g.random() > 0.4 ? PANE : DARK);
  g.in({ at: [-122, 162, -14] }, (s) => { crenels(s, 46, 0, 14, STONE, 3.4); s.box([47, 1, 31], [0, -1.6, 0], BRIGHT); });
  for (const x of [-144, -100]) {
    g.cylinder(5, 5, 78, [x, 92, 1], STONE, 10);
    g.lathe([[5.6, 0], [5, 3], [2.6, 6], [0.6, 8], [0.2, 13]], [x, 170, 1], { color: 0x7a98a0, light: 0xd0e8f0, power: 0.34 }, 10);
  }
  // 八角鐘塔與旗桿
  g.cylinder(7.4, 7, 100, [-122, 92, -8], STONE, 8);
  for (const y of [172, 188]) g.cylinder(8.2, 8.2, 1.4, [-122, y, -8], BRIGHT, 8);
  for (let i = 0; i < 8; i++) g.in({ at: [-122, 192, -8], turn: i * 45 }, (s) => s.box([3, 3.4, 1.6], [0, 0, 6.6], STONE));
  g.in({ at: [-122, 176, -8], turn: 0 }, (s) => lancet(s, 2.6, 9, [0, 0, 7], PANE));
  g.cylinder(0.7, 0.4, 34, [-122, 192, -8], { color: 0xe8e4dc, light: 0xffe8c8, power: 0.5 }, 5);
  g.extrude([[0, 0], [17, -1.4], [16, 8], [0, 9]], 0.5, [-122, 216, -8], { color: 0x2f5cc0, light: 0x6a9aff, power: 0.36, wash: 'even' });
  for (const [a, b] of [[[0, 0], [16, 8]], [[0, 9], [17, -1.4]]] as const) g.bar([-122 + a[0], 216 + a[1], -7.4], [-122 + b[0], 216 + b[1], -7.4], 0.7, { color: 0xffffff, light: 0xffffff, power: 0.45, wash: 'even' });

  // 蘇格蘭國家戰爭紀念堂：厚重石牆、高窗與陡屋頂
  g.box([56, 46, 30], [-62, 92, -6], STONE);
  for (let i = 0; i < 5; i++) { lancet(g, 4.6, 22, [-82 + i * 10, 108, 9.4], { ...PANE, power: 0.55 }); g.box([2, 46, 3], [-87 + i * 10, 92, 9], BRIGHT); }
  g.in({ at: [-62, 138, -6] }, (s) => { crenels(s, 56, 0, 14, STONE, 3); s.gable(54, 17, 28, [0, 0, 0], SLATE); });
  crowstep(g, 26, 58, 26, [-22, 92, -8], 4, 3);
  g.cylinder(3.4, 0, 24, [-22, 160, -8], SLATE, 6);
  g.box([22, 26, 20], [6, 92, 8], STONE);
  g.in({ at: [6, 118, 8], turn: 90 }, (s) => s.gable(20, 11, 23, [0, 0, 0], SLATE));
  lancet(g, 5, 13, [6, 99, 18.4], PANE);

  // 新營房：又高又長，一排排整齊的窗
  g.box([98, 68, 26], [72, 84, -10], STONE);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 15; c++) panel(g, 2.8, 4.6, [26.6 + c * 6.5, 97 + r * 9, 3.3], g.random() > 0.42 ? PANE : DARK);
  for (const y of [102, 129]) g.box([99, 1, 27], [72, y, -10], BRIGHT);
  g.box([100, 1.6, 28], [72, 151, -10], BRIGHT);
  g.gable(98, 13, 26, [72, 152.4, -10], SLATE);
  for (let i = 0; i < 6; i++) { g.box([5, 9, 4], [29 + i * 17.2, 160, -10], DIM); for (const d of [-1.4, 0, 1.4]) g.cylinder(0.7, 0.6, 2.6, [29 + i * 17.2 + d, 169, -10], DIM, 5); }
  // 總督府與西側的低矮建築
  crowstep(g, 40, 36, 22, [146, 74, 8], 3, 6);
  crowstep(g, 22, 28, 18, [180, 68, 10], 2, 3);
  // 半山腰的砲台平台
  g.in({ at: [44, 74, 66], turn: -3 }, (s) => { s.box([92, 18, 7], [0, 0, 0], STONE); s.box([92, 1, 8], [0, 14.6, 0], BRIGHT); crenels(s, 92, 18, 0, STONE, 3.6); });
  bartizan(g, [-198, 100, 26]);
  bartizan(g, [0, 104, 58]);
  bartizan(g, [92, 88, 66]);
  bartizan(g, [186, 82, 32]);

  // 左下方的城門樓與校場，燈光比較橘
  const gate: Look = { color: 0xc89c68, light: 0xffa848, power: 0.6 };
  g.box([64, 26, 14], [-196, 50, 60], gate);
  g.arcade(24, 38, 16, 1, [-196, 50, 62], gate, { open: 0.36, rise: 0.5 });
  g.in({ at: [-196, 0, 62] }, (s) => { crenels(s, 24, 88, 6, gate, 3); crenels(s, 64, 76, 4, gate, 3); panel(s, 8, 18, [0, 50, -1], PANE); });
  g.in({ at: [-200, 0, 48], scale: [1, 1, 0.5] }, (s) => s.cylinder(74, 47, 51, [0, 0, 0], { color: 0x55534e, light: 0xf0dcb4, power: 0.15 }, 11));
  // 岩壁腳下往上打的投射燈
  g.lamps(Array.from({ length: 15 }, (_, i): Vec3 => [-190 + i * 27, 24, 92 - Math.abs(i - 7) * 5]), 0xffe0a0, 4);
}

/** 老城高瘦的石造公寓：陡屋頂、成排煙囪、有些以山牆面向前方 */
function tenement(g: Pen, w: number, h: number) {
  const rand = g.random;
  const tone = [0x9c8a70, 0x8a7a66, 0xb09a7a, 0x7c7060, 0xa08468][Math.floor(rand() * 5)]!;
  const look: Look = { color: tone, light: 0xffb868, power: 0.25 };
  const face = rand() > 0.45;
  const d = 22;
  g.box([w, h, d], [0, 0, 0], look);
  const peak = w * (face ? 0.72 : 0.42);
  if (face) {
    // 山牆朝前，邊緣是一階階的石階
    g.in({ at: [0, h, 0], turn: 90 }, (s) => s.gable(d - 1, peak, w, [0, 0, 0], SLATE));
    for (let i = 0; i < 5; i++) g.box([w * (1 - i / 5), peak / 5 + 0.3, 1.8], [0, h + (peak * i) / 5, d / 2 - 0.8], look);
    panel(g, 2, 3.4, [0, h + peak * 0.2, d / 2 + 0.3], PANE);
  } else {
    g.gable(w, peak, d, [0, h, 0], SLATE);
    for (const x of [-0.25, 0.25]) { g.box([3, 4, 3], [x * w, h + peak * 0.2, d * 0.32], look); panel(g, 1.7, 2.6, [x * w, h + peak * 0.26, d * 0.32 + 1.7], rand() > 0.5 ? PANE : DARK); }
  }
  for (const e of [-1, 1]) {
    const x = e * (w / 2 - 1.6);
    const y = h + (face ? 1 : peak * 0.4);
    g.box([2.8, 9 + (face ? peak * 0.5 : 4), 6], [x, y, -2], look);
    g.box([1.1, 2.2, 4.6], [x, y + 9 + (face ? peak * 0.5 : 4), -2], { color: 0xa86a4c, light: 0xffb070, power: 0.2 });
  }
  const cols = Math.max(2, Math.round(w / 6));
  const rows = Math.round(h / 8.4);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = rand();
    if (lit > 0.42) panel(g, 2.3, r ? 4.6 : 5.2, [((c + 0.5) / cols - 0.5) * w * 0.9, 2.4 + (r * h) / rows, d / 2 + 0.3], lit > 0.62 ? { ...PANE, power: 0.5 + rand() * 0.5 } : DARK);
  }
}

/** 斯科特紀念塔：四座拱腳撐起的黑色哥德尖塔，愈往上愈細 */
function scott(g: Pen) {
  for (let i = 0; i < 4; i++) g.box([42 - i * 2.4, 0.9, 42 - i * 2.4], [0, i * 0.9, 0], DIM);
  const y0 = 3.6;
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      // 主拱與上方山花
      s.arcade(14, 24, 2.6, 1, [0, y0, 6.2], SOOT, { open: 0.72, rise: 0.84, pointed: true });
      s.extrude([[-5.4, 0], [5.4, 0], [0, 8]], 1, [0, y0 + 20, 7.8], SOOTLIT);
      pinnacle(s, 0.6, 7, [0, y0 + 27, 7.6]);
      // 對角方向的外側塔腳、小拱與飛扶壁
      s.in({ turn: 45 }, (d) => {
        d.box([3.6, 27, 3.6], [0, y0, 8.4], SOOT);
        for (const x of [-1.7, 1.7]) d.box([0.9, 27, 0.9], [x, y0, 10], SOOTLIT);
        d.in({ at: [0, y0, 13], turn: 90 }, (a) => a.arcade(7, 22, 2.2, 1, [0, 0, 0], SOOT, { open: 0.74, rise: 0.8, pointed: true }));
        d.box([4, 24, 4], [0, y0, 17.6], SOOT);
        for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) { d.box([0.9, 25, 0.9], [x, y0, 17.6 + z], SOOTLIT); pinnacle(d, 0.45, 5, [x, y0 + 25, 17.6 + z]); }
        d.box([5.2, 1, 5.2], [0, y0 + 23.4, 17.6], SOOTLIT);
        d.cylinder(1.5, 1.2, 9, [0, y0 + 24, 17.6], SOOT, 6);
        d.cylinder(1.8, 1.8, 0.7, [0, y0 + 33, 17.6], SOOTLIT, 6);
        d.cylinder(1.3, 0, 9, [0, y0 + 33.6, 17.6], SOOTLIT, 6);
        d.tube([[0, y0 + 25, 16], [0, y0 + 30.6, 12.4], [0, y0 + 34, 7.6]], 0.75, SOOTLIT, { smooth: true, sides: 4, segments: 6 });
      });
    });
  // 中央塔身一層層退縮，每層四角都有小尖塔
  for (const [w, y, h, pin] of [[11, 24, 11, 11], [8.8, 35, 11, 10], [6.4, 46, 8.6, 7], [4.2, 54.6, 4.4, 4.4]] as const) {
    g.box([w, h, w], [0, y0 + y, 0], SOOT);
    g.box([w + 1.6, 0.9, w + 1.6], [0, y0 + y + h - 0.5, 0], SOOTLIT);
    for (const turn of [0, 90, 180, 270])
      g.in({ turn }, (s) => {
        lancet(s, w * 0.36, h * 0.8, [0, y0 + y + h * 0.06, w / 2 + 0.2], { color: 0x4a3820, light: 0xffc070, power: 0.42, wash: 'even' });
        s.extrude([[-w * 0.3, 0], [w * 0.3, 0], [0, w * 0.4]], 0.6, [0, y0 + y + h * 0.78, w / 2 + 0.4], SOOTLIT);
        for (const x of [-w * 0.32, w * 0.32]) s.box([w * 0.09, h, 0.6], [x, y0 + y, w / 2 + 0.2], SOOTLIT);
        s.in({ turn: 45 }, (d) => { d.box([w * 0.17, h, w * 0.17], [0, y0 + y, w * 0.72], SOOTLIT); pinnacle(d, w * 0.1, pin, [0, y0 + y + h * 0.7, w * 0.74]); });
      });
  }
  g.cylinder(3.4, 3.4, 0.8, [0, y0 + 59, 0], SOOTLIT, 8);
  g.cylinder(1.9, 0, 9, [0, y0 + 59.6, 0], SOOTLIT, 8);
}

/** 聖吉爾斯教堂的皇冠塔頂：八道飛拱在空中撐起小尖塔 */
function stGiles(g: Pen) {
  g.box([60, 26, 24], [-18, 0, 0], STONE);
  g.gable(60, 10, 24, [-18, 26, 0], SLATE);
  for (let i = 0; i < 7; i++) { lancet(g, 4, 13, [-43 + i * 8, 6, 12.3], { ...PANE, power: 0.5 }); pinnacle(g, 0.9, 11, [-47 + i * 8, 24, 12], BRIGHT); }
  g.box([18, 46, 18], [12, 0, 0], STONE);
  for (const x of [-4, 0, 4]) lancet(g, 2.6, 13, [12 + x, 29, 9.3], PANE);
  g.box([19.6, 1.4, 19.6], [12, 45, 0], BRIGHT);
  for (let i = 0; i < 8; i++)
    g.in({ at: [12, 46, 0], turn: i * 45 }, (s) => {
      const r = i % 2 ? 11.6 : 8.8;
      pinnacle(s, 0.95, 9, [0, 0, r], BRIGHT);
      s.tube([[0, 1, r], [0, 7, r * 0.72], [0, 10.6, 1.6]], 0.75, BRIGHT, { smooth: true, sides: 4, segments: 6 });
      pinnacle(s, 0.5, 4, [0, 7, r * 0.7], BRIGHT);
    });
  g.cylinder(2, 1.7, 7, [12, 55, 0], BRIGHT, 8);
  g.cylinder(2.3, 0, 9, [12, 62, 0], BRIGHT, 8);
}

/** 細高的教堂尖塔 */
function kirk(g: Pen, h: number) {
  g.box([15, h * 0.5, 15], [0, 0, 0], SOOT);
  for (const turn of [0, 90, 180, 270]) g.in({ turn }, (s) => { for (const y of [0.12, 0.3]) lancet(s, 4, h * 0.14, [0, h * y, 7.7], PANE); s.in({ turn: 45 }, (d) => { d.box([2.6, h * 0.5, 2.6], [0, 0, 10], SOOTLIT); pinnacle(d, 1.2, h * 0.16, [0, h * 0.5, 9.8]); }); });
  g.box([16.4, 1.2, 16.4], [0, h * 0.5, 0], SOOTLIT);
  g.cylinder(6.6, 0, h * 0.5, [0, h * 0.5, 0], SOOT, 8);
  for (let i = 0; i < 8; i++) g.in({ turn: i * 45 + 22.5 }, (s) => s.bar([0, h * 0.5, 6.6], [0, h, 0.1], 0.4, SOOTLIT, 3));
}

/** 卡爾頓山：未完成的國家紀念堂列柱、尼爾森紀念塔與天文台 */
function calton(g: Pen) {
  // 國家紀念堂：正面八柱，兩側各轉進兩柱
  g.in({ at: [44, 0, 0], turn: -16, scale: 2.7 }, (s) => {
    for (const i of [0, 1, 2]) s.box([36 - i * 1.6, 1, 14 - i * 1.6], [0, i, -4], DIM);
    const spots: Point[] = [...Array.from({ length: 8 }, (_, i): Point => [-15 + i * 4.29, 0]), [-15, -4.3], [-15, -8.6], [15, -4.3], [15, -8.6]];
    for (const [x, z] of spots) { s.cylinder(1, 0.8, 9.6, [x, 3, z], BRIGHT, 10); s.cylinder(0.8, 1.2, 0.6, [x, 12.6, z], BRIGHT, 10); s.box([2.5, 0.45, 2.5], [x, 13.2, z], BRIGHT); }
    s.box([32.4, 2, 2.2], [0, 13.6, 0], STONE);
    for (const x of [-15, 15]) s.box([2.2, 2, 10.6], [x, 13.6, -4.3], STONE);
  });
  // 尼爾森紀念塔：像望遠鏡的圓塔
  g.in({ at: [-52, 0, 6], scale: 2.5 }, (s) => {
    s.cylinder(10, 9.4, 6.4, [0, 0, 0], STONE, 5);
    crenels(s, 12, 6.4, 7, STONE, 1.6);
    for (const [r, y, h] of [[4.4, 6, 7.6], [4, 13.6, 7], [3.6, 20.6, 6.4], [2.6, 27, 4.4]] as const) {
      s.cylinder(r, r * 0.96, h, [0, y, 0], STONE, 14);
      s.cylinder(r * 1.16, r * 1.16, 0.7, [0, y + h - 0.5, 0], BRIGHT, 14);
      lancet(s, 1, 2.6, [0, y + 2, r + 0.1], PANE);
    }
    for (let i = 0; i < 8; i++) s.in({ at: [0, 27.2, 0], turn: i * 45 }, (c) => c.box([1.2, 1.2, 0.5], [0, 0, 3.8], STONE));
    s.bar([0, 31, 0], [0, 38, 0], 0.2, BRIGHT);
    s.ball(0.8, [0, 35, 0], BRIGHT, 6);
  });
  g.in({ at: [-4, 0, -14], scale: 1.8 }, (s) => {
    s.box([24, 8, 14], [0, 0, 0], STONE);
    s.cylinder(5.4, 5.2, 5, [0, 8, 0], STONE, 14);
    s.dome(5.4, [0, 13, 0], { color: 0x7ab4a0, light: 0xb8f0d8, power: 0.5 }, 5, 14);
  });
  // 圓形的杜格爾德．斯圖爾特紀念亭
  g.in({ at: [-94, -6, 14], scale: 2.2 }, (s) => {
    s.cylinder(5.2, 5, 2, [0, 0, 0], DIM, 14);
    s.cylinder(1.6, 1.6, 6, [0, 2, 0], PANE, 8);
    for (let i = 0; i < 9; i++) s.in({ turn: i * 40 }, (c) => c.cylinder(0.42, 0.36, 7, [0, 2, 3.8], BRIGHT, 6));
    s.cylinder(4.6, 4.6, 1.2, [0, 9, 0], BRIGHT, 14);
    s.lathe([[4, 0], [2, 1.2], [1, 2], [1.1, 3.4], [0.2, 4.6]], [0, 10.2, 0], STONE, 10);
  });
}

/** 福斯鐵路橋：三座紅色的菱形懸臂桁架 */
function forthBridge(g: Pen) {
  const red: Look = { color: 0xb84a34, light: 0xff8058, power: 0.5, wash: 'even' };
  const deck = 40;
  for (const x of [-190, 0, 190]) {
    for (const z of [-11, 11]) {
      const [top, low] = [98, 8];
      for (const d of [-13, 13]) g.bar([x + d, low, z * 1.5], [x + d, top, z * 0.7], 2.2, red, 5);
      g.bar([x - 13, top, z * 0.7], [x + 13, top, z * 0.7], 1.6, red);
      g.bar([x - 13, low, z * 1.5], [x + 13, top, z * 0.7], 1, red, 3);
      g.bar([x + 13, low, z * 1.5], [x - 13, top, z * 0.7], 1, red, 3);
      for (const s of [-1, 1]) {
        // 上弦往下斜、下弦往上彎，在橋面外端相會
        const up = (t: number): Vec3 => [x + s * (13 + 66 * t), top - (top - deck - 12) * t, z * (0.7 + 0.1 * t)];
        const down = (t: number): Vec3 => [x + s * (13 + 66 * t), low + (deck - 5 - low) * Math.sin((t * Math.PI) / 2), z * (1.5 - 0.6 * t)];
        for (let i = 0; i < 4; i++) {
          const [a, b] = [i / 4, (i + 1) / 4];
          g.bar(up(a), up(b), 1.4, red);
          g.bar(down(a), down(b), 2, red, 5);
          g.bar(up(a), down(b), 0.9, red, 3);
          g.bar(down(a), up(b), 0.9, red, 3);
        }
      }
    }
    for (const d of [-13, 13]) g.cylinder(9, 7, 10, [x + d, -2, 0], DIM, 8);
    g.lamps([[x, 102, 0]], 0xff3b2a, 5, true);
  }
  for (const x of [-95, 95]) for (const z of [-9, 9]) { g.bar([x - 17, deck + 10, z], [x + 17, deck + 10, z], 1, red); g.bar([x - 17, deck + 10, z], [x, deck, z], 0.7, red, 3); g.bar([x + 17, deck + 10, z], [x, deck, z], 0.7, red, 3); }
  g.box([640, 4, 18], [0, deck - 3, 0], red);
  for (const x of [-310, -275]) g.box([7, deck - 2, 16], [x, 0, 0], DIM);
  for (const x of [275, 310]) g.box([7, deck - 2, 16], [x, 0, 0], DIM);
  g.string([-320, deck + 4, 10], [320, deck + 4, 10], 44, 0xffc880, 2);
}

/** 老城：沿著皇家大道往下排，愈靠近城堡愈高 */
const mile = (b: number) => (b > -46 ? 8 + ((b + 46) / 32) * 40 : 8);
function oldTown(k: Kit, from: number, to: number, r: number, lift: number, high: Point) {
  const rand = k.random;
  for (let b = from; b < to; ) {
    const w = 15 + rand() * 11;
    const deg = ((w + 0.4) / r / Math.PI) * 180;
    const h = high[0] + rand() * (high[1] - high[0]);
    k.at({ bearing: b + deg / 2, r, y: mile(b) + lift, turn: (rand() - 0.5) * 5 }, (g) => tenement(g, w, h));
    b += deg;
  }
}

export default city({
  sky: { horizon: 0x28396a },
  echo: 'mountains',
  build(k) {
    const land = 0x2b332f;
    k.land({ from: 86, to: 411, color: land });
    k.land({ from: 51, to: 86, r: 1700, color: land });
    k.hills({ r: 2500, height: 190, seed: 15, color: 0x24325a });
    // 亞瑟王座：左邊的小峰、右邊渾圓的主峰，前方是索爾茲伯里峭壁
    k.hills({ ridge: [[-62, 0], [-54, 120], [-49.5, 236], [-47.5, 250], [-44, 214], [-40, 236], [-35, 330], [-31.5, 352], [-28, 340], [-22, 240], [-15, 120], [-7, 0]], r: 1560, depth: 300, color: 0x36524c, rough: 0.025 });
    k.hills({ ridge: [[-50, 0], [-47, 92], [-40, 128], [-30, 138], [-21, 104], [-18, 0]], r: 1420, depth: 70, color: 0x39403c, rough: 0.05 });
    // 皇家大道所在的斜坡、卡爾頓山
    k.hills({ ridge: [[-50, 0], [-46, 6], [-14, 46], [-9, 46], [-7, 0]], r: 890, depth: 60, color: 0x527654, rough: 0.02 });
    k.hills({ ridge: [[-82, 0], [-76, 44], [-70, 64], [-58, 66], [-53, 40], [-48, 0]], r: 895, depth: 90, color: 0x4e7254, rough: 0.04 });

    k.at({ bearing: 1.5, r: 1000, y: 4, scale: 1.02 }, castle);
    k.at({ bearing: 25.5, r: 938, y: 5, turn: 0, scale: 3.1 }, scott);
    k.at({ bearing: -28, r: 992, y: mile(-28) + 8, scale: 2 }, stGiles);
    k.at({ bearing: -17.4, r: 1010, y: mile(-17) + 6, scale: 1.3 }, (g) => kirk(g, 118));
    k.at({ bearing: -38.5, r: 1010, y: 14, scale: 1.2 }, (g) => kirk(g, 104));
    k.at({ bearing: -64.5, r: 1000, y: 62 }, calton);
    k.at({ bearing: 68.5, r: 1180, turn: -6, scale: 1 }, forthBridge);
    // 西區教堂的三支尖塔
    for (const [bearing, r, h] of [[41, 1160, 132], [39.4, 1190, 96], [42.6, 1190, 96]] as const) k.at({ bearing, r, y: 5, scale: 1.35 }, (g) => kirk(g, h));

    oldTown(k, -46, -13.6, 958, 0, [36, 58]);
    oldTown(k, -45, -13, 1040, 12, [48, 76]);
    // 新城整齊的喬治亞式連棟石屋
    const sand = [0xb8a484, 0xa89474, 0xc0ac8c, 0x9c8c74];
    const georgian = { colors: sand, light: 0xffc47c, power: 0.24, roof: 'hip' as const, roofColor: 0x3e434e, windows: { color: 0xffc068, on: 0.46, size: [6, 8] as const, power: 0.75 } };
    k.blocks({ ...georgian, from: 15, to: 50, count: 26, r: [985, 1030], height: [34, 44], width: [36, 54], bias: 1, clear: [[22, 29.5]] });
    k.blocks({ ...georgian, from: 14, to: 50, count: 34, r: [1090, 1300], height: [38, 60], width: [36, 60], clear: [[37.5, 44.5]] });
    k.blocks({ ...georgian, from: -100, to: -80, count: 16, r: [930, 1150], height: [26, 46], width: [28, 46] });
    k.blocks({ ...georgian, from: -80, to: -51, count: 24, r: [1090, 1300], height: [34, 62], width: [32, 52], clear: [[-71, -57]] });
    k.blocks({ ...georgian, from: 86, to: 260, count: 74, height: [20, 44], width: [28, 48], power: 0.12 });
    k.blocks({ ...georgian, from: 51, to: 86, count: 24, r: [1720, 1850], height: [22, 44], width: [40, 70], power: 0.12 });
    // 王子街花園的樹
    k.trees({ from: -12, to: 16, count: 80, r: [884, 918], y: 7, size: [13, 23], color: 0x2f4a34, light: 0xd8d078, power: 0.09 });
    k.trees({ from: 16, to: 50, count: 60, r: [884, 925], size: [11, 19], color: 0x2f4a34, light: 0xffc870, power: 0.09, clear: [[21.5, 29.5]] });
    k.trees({ from: -47, to: -12, count: 50, r: [882, 910], y: 6, size: [10, 17], color: 0x2c4432, light: 0xffc870, power: 0.06 });
    k.trees({ from: -80, to: -50, count: 50, r: [890, 945], y: 14, size: [9, 17], color: 0x2c4432 });
    k.trees({ from: 88, to: 280, count: 74, size: [12, 22] });
    k.quay({ from: 87, to: 410.5, step: 1.8 });
  },
});
