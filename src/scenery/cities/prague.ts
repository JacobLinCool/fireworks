import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const STONE: Look = { color: 0xb89a68, light: 0xffba50, power: 0.42 };
const RIB: Look = { color: 0xd8bc84, light: 0xffc860, power: 0.6 };
const SHADE: Look = { color: 0x8a7048, light: 0xffaa40, power: 0.24 };
const GREEN: Look = { color: 0x78c4a4, light: 0xc8ffd8, power: 0.5 };
const SLATE: Look = { color: 0x4a5450, light: 0xb8b080, power: 0.18, wash: 'even' };
const RED: Look = { color: 0xc4704a, light: 0xffa468, power: 0.2, wash: 'even' };
const GLASS: Look = { color: 0x3a2c18, light: 0xffa840, power: 0.18, wash: 'even' };
const GOLD: Look = { color: 0xffd060, light: 0xffc850, power: 1, wash: 'even' };
const FOUR = [0, 90, 180, 270];

const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);
function lancet(g: Pen, w: number, h: number, at: Vec3, look = GLASS) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h - w * 0.8], [w * 0.3, h - w * 0.3], [0, h], [-w * 0.3, h - w * 0.3], [-w / 2, h - w * 0.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.mesh(new THREE.ShapeGeometry(s), look, at);
}
function pinnacle(g: Pen, r: number, h: number, at: Vec3, look = RIB) {
  g.cylinder(r, r, h * 0.45, at, look, 4);
  g.cylinder(r * 1.25, 0, h * 0.55, [at[0], at[1] + h * 0.45, at[2]], look, 4);
}

/** 聖維特主教座堂。長軸沿 x，西側雙塔在左，南面的綠頂主塔朝向觀眾 */
function stVitus(g: Pen) {
  // 西側的一對哥德尖塔
  for (const z of [-12, 12])
    g.in({ at: [-54, 0, z] }, (t) => {
      t.box([11, 48, 11], [0, 0, 0], SHADE);
      for (const turn of FOUR)
        t.in({ turn }, (s) => {
          for (const [y, h] of [[2, 13], [18, 12], [32, 15]] as const) for (const x of [-2.3, 2.3]) lancet(s, 2.7, h, [x, y, 5.7]);
          for (const y of [16.4, 31, 47.4]) s.box([12, 0.8, 1], [0, y, 5.6], RIB);
          for (const x of [-5.4, 0, 5.4]) s.box([1.4, 49, 1.4], [x, 0, 5.6], RIB);
          for (const x of [-5.4, 5.4]) pinnacle(s, 0.9, 12, [x, 48, 5.4]);
        });
      t.cylinder(4.8, 4.4, 11, [0, 48, 0], SHADE, 8);
      for (let i = 0; i < 8; i++) t.in({ turn: i * 45 }, (s) => { lancet(s, 2, 9, [0, 48.6, 4.5]); s.in({ turn: 22.5 }, (u) => { u.box([0.8, 11, 0.8], [0, 48, 4.7], RIB); pinnacle(u, 0.5, 7, [0, 58, 4.5]); }); });
      t.cylinder(4.2, 0.2, 23, [0, 59, 0], STONE, 8);
      for (let y = 62; y < 80; y += 3) t.cylinder(4.9 * (1 - (y - 59) / 24), 4.4 * (1 - (y - 59) / 24), 0.7, [0, y, 0], RIB, 8);
    });
  // 兩塔之間的西面：玫瑰窗與山牆
  g.in({ at: [-57, 0, 0], turn: -90 }, (s) => {
    s.box([14, 40, 6], [0, 0, -3], SHADE);
    s.mesh(new THREE.CircleGeometry(5, 20), { color: 0x7a5a30, light: 0xffd080, power: 0.6, wash: 'even' }, [0, 22, 0.4]);
    for (let i = 0; i < 6; i++) s.in({ at: [0, 22, 0.6], tilt: i * 30 }, (r) => r.box([0.35, 9.6, 0.2], [0, -4.8, 0], RIB));
    s.extrude([[-6.6, 0], [6.6, 0], [0, 13]], 1.6, [0, 40, 0], STONE);
    for (const x of [-5, 0, 5]) lancet(s, 3.6, 8, [x, 0, 0.4], { ...GLASS, power: 0.6 });
  });
  // 中殿與聖殿的高屋頂，瓦片有菱紋
  g.box([106, 33, 15], [2, 0, 0], SHADE);
  g.box([104, 15, 32], [2, 0, 0], SHADE);
  g.gable(108, 15, 17, [1, 33, 0], SLATE);
  g.box([106, 0.7, 0.7], [1, 47.8, 0], RIB);
  for (const side of [0, 180])
    g.in({ turn: side }, (s) => {
      for (let i = 0; i < 14; i++) {
        const x = (side ? -1 : 1) * (-44 + i * 7.4);
        const mid = x + (side ? -1 : 1) * 3.7;
        lancet(s, 4.4, 10, [mid, 3, 16.1]);
        lancet(s, 4.6, 14, [mid, 17, 7.7], { ...GLASS, power: 0.32 });
        s.box([1.6, 21, 3], [x, 0, 17], STONE);
        pinnacle(s, 1.1, 13, [x, 21, 17.4]);
        s.bar([x, 25, 16.4], [x, 32, 7.8], 0.6, RIB);
        s.bar([x, 19, 16.4], [x, 26, 7.8], 0.6, RIB);
        s.box([1, 33, 1], [x, 0, 7.9], RIB);
        pinnacle(s, 0.6, 6, [x, 33, 7.9]);
      }
    });
  // 南橫翼的大窗
  g.box([15, 34, 24], [18, 0, 10], SHADE);
  g.in({ at: [18, 34, 10], turn: 90 }, (s) => s.gable(25, 13, 16, [0, 0, 0], SLATE));
  lancet(g, 10, 27, [18, 4, 22.2], { color: 0x6a4c24, light: 0xffc870, power: 0.55, wash: 'even' });
  for (const x of [-3, 0, 3]) g.box([0.4, 21, 0.4], [18 + x, 4, 22.4], RIB);
  // 東端的後殿
  g.cylinder(7.5, 7.5, 33, [55, 0, 0], SHADE, 10);
  g.cylinder(8.6, 0, 15, [54, 33, 0], SLATE, 10);
  g.cylinder(16, 16, 15, [54, 0, 0], SHADE, 12);
  for (let i = 0; i < 8; i++)
    g.in({ at: [54, 0, 0], turn: 10 + i * 22.5 }, (s) => {
      s.box([1.6, 21, 3], [0, 0, 16.5], STONE);
      pinnacle(s, 1.1, 13, [0, 21, 16.8]);
      s.bar([0, 25, 16], [0, 32, 7.6], 0.6, RIB);
    });
  // 南側主塔：方形石塔，上面是層層縮小的銅綠巴洛克塔頂
  g.in({ at: [2, 0, 20] }, (t) => {
    t.box([15, 56, 15], [0, 0, 0], STONE);
    for (const turn of FOUR)
      t.in({ turn }, (s) => {
        lancet(s, 5, 15, [0, 4, 7.7], { ...GLASS, color: 0x6a4818, power: 0.5 });
        lancet(s, 5.6, 21, [0, 27, 7.7]);
        for (const y of [23, 49.6]) s.box([16, 1, 1.2], [0, y, 7.6], RIB);
        // 鐘面
        s.mesh(new THREE.CircleGeometry(2.4, 18), GOLD, [0, 40, 8]);
        s.mesh(new THREE.CircleGeometry(1.9, 18), { color: 0x2a2620 }, [0, 40, 8.2]);
        s.box([0.35, 1.7, 0.2], [0, 40, 8.4], GOLD);
        s.box([1.4, 0.35, 0.2], [0.6, 39.9, 8.4], GOLD);
        for (const x of [-7.3, 7.3]) { s.box([2.2, 50, 2.2], [x, 0, 7.3], STONE); s.box([1, 50, 1], [x, 0, 8.6], RIB); }
        for (let i = 0; i < 5; i++) panel(s, 1.6, 3, [-5 + i * 2.5, 51.6, 7.7], { ...GLASS, power: 0.7 });
      });
    t.box([17.4, 1.2, 17.4], [0, 55.6, 0], RIB);
    for (const x of [-7.6, 7.6]) for (const z of [-7.6, 7.6]) {
      t.lathe([[1.6, 0], [1.4, 2.4], [2.2, 3.6], [2, 5], [0.7, 6.8], [0.3, 11]], [x, 56.4, z], GREEN, 10);
      t.ball(0.45, [x, 67.6, z], GOLD, 6);
    }
    t.cylinder(11.6, 7.4, 4.6, [0, 56.8, 0], GREEN, 4);
    t.lathe([[6.6, 0], [6.9, 2], [6.3, 4.4], [4.4, 6.6], [3.4, 7.4]], [0, 61, 0], GREEN, 16);
    t.cylinder(4, 4, 0.8, [0, 68.2, 0], { ...GREEN, power: 0.8 }, 12);
    for (let i = 0; i < 8; i++) t.in({ turn: i * 45 }, (s) => s.box([0.7, 5, 0.7], [0, 69, 2.6], { ...GREEN, power: 0.7 }));
    t.lathe([[3.9, 0], [4, 1.6], [3.4, 3.4], [2.2, 5], [1.9, 5.6]], [0, 74, 0], GREEN, 14);
    for (let i = 0; i < 6; i++) t.in({ turn: i * 60 }, (s) => s.box([0.55, 4.2, 0.55], [0, 79.4, 1.5], { ...GREEN, power: 0.7 }));
    t.lathe([[2.2, 0], [1.5, 1.8], [0.8, 5], [0.25, 10]], [0, 83.4, 0], GREEN, 10);
    t.ball(0.9, [0, 94, 0], GOLD, 8);
    t.bar([0, 94, 0], [0, 98.6, 0], 0.25, GOLD);
  });
  // 屋脊上的細尖塔
  g.lathe([[2, 0], [1.6, 7], [0.9, 12], [0.1, 28]], [17, 46, 0], GREEN, 8);
}

/** 城堡裡一長排的宮殿：窗戶整齊、簷口平直 */
function palace(g: Pen, x: number, w: number, h: number, z: number, roof: Look, cool = false) {
  const look: Look = { color: cool ? 0xe4e2cc : 0xd8c69c, light: cool ? 0xf0f4d0 : 0xffd488, power: 0.5 };
  g.box([w, h, 26], [x, -14, z], look);
  const n = Math.floor(w / 6.4);
  for (let i = 0; i < n; i++) for (const y of [0.3, 0.62]) panel(g, 2.2, 4, [x - w / 2 + (i + 0.5) * (w / n), -14 + h * y, z + 13.3], g.random() > 0.6 ? { color: 0x6a4a20, light: 0xffb450, power: 0.7, wash: 'even' } : { color: 0x3a3830 });
  g.box([w + 1.6, 1.3, 27.6], [x, h - 14.4, z], { ...look, power: 0.75 });
  g.in({ at: [x, h - 13.4, z] }, (s) => s.gable(w, 9, 27, [0, 0, 0], roof));
}

function castle(g: Pen) {
  palace(g, -178, 150, 31, 0, { ...SLATE, color: 0x4a4844 });
  palace(g, -64, 78, 34, 4, { ...SLATE, color: 0x4a4844 });
  palace(g, 12, 66, 38, 0, RED);
  palace(g, 72, 48, 33, 6, RED);
  palace(g, 186, 172, 32, 2, RED, true);
  palace(g, 320, 86, 29, 0, RED, true);
  // 聖喬治教堂的白色雙塔
  for (const x of [112, 130]) {
    g.box([8, 46, 8], [x, -6, -22], { color: 0xe8e4d8, light: 0xfff4dc, power: 0.6 });
    for (const y of [22, 31]) for (const dx of [-1.8, 1.8]) lancet(g, 1.7, 5, [x + dx, y, -17.8]);
    g.cylinder(6.4, 0, 14, [x, 40, -22], { color: 0xe0dccc, light: 0xffecc8, power: 0.5 }, 4);
  }
  // 東端的黑塔
  g.box([18, 44, 18], [374, -14, 0], STONE);
  g.cylinder(14, 0, 19, [374, 30, 0], RED, 4);
  // 南側花園的擋土牆
  g.box([610, 15, 4], [58, -15, 32], { color: 0x8a7c64, light: 0xffd8a0, power: 0.16 });
}

/** 小城區的聖尼古拉教堂：綠色大圓頂與並立的鐘塔 */
function stNicholas(g: Pen) {
  const wall: Look = { color: 0xe0d4b4, light: 0xffe4a8, power: 0.46 };
  const trim: Look = { color: 0xf0e8cc, light: 0xfff0c4, power: 0.64 };
  g.box([44, 24, 30], [-12, 0, -4], wall);
  g.in({ at: [-12, 24, -4] }, (s) => s.gable(45, 11, 31, [0, 0, 0], RED));
  for (let i = 0; i < 5; i++) { panel(g, 3, 9, [-29 + i * 8, 9, 11.3], GLASS); g.box([1.2, 24, 1], [-33 + i * 8, 0, 11.4], trim); }
  g.cylinder(12, 11.6, 34, [14, 0, -4], wall, 16);
  g.cylinder(12.8, 12.8, 1.2, [14, 34, -4], trim, 20);
  for (let i = 0; i < 12; i++) g.in({ at: [14, 0, -4], turn: i * 30 }, (s) => { panel(s, 2.6, 9, [0, 22, 11.8], GLASS); s.in({ turn: 15 }, (t) => t.box([1.1, 34, 0.9], [0, 0, 12], trim)); });
  const dome: Point[] = [[11.8, 0], [12, 3], [11, 7.4], [8.4, 11.6], [4.6, 14.4], [2.4, 15.2]];
  g.lathe(dome, [14, 35, -4], GREEN, 18);
  for (let i = 0; i < 12; i++) g.in({ at: [14, 35, -4], turn: i * 30 }, (s) => s.tube(dome.map(([r, y]): Vec3 => [0, y, r + 0.1]), 0.25, { ...GREEN, power: 0.8, wash: 'even' }, { sides: 3 }));
  g.cylinder(2.2, 2, 4.4, [14, 50, -4], trim, 8);
  g.lathe([[2.8, 0], [2.4, 1.6], [0.7, 3.4], [0.2, 6]], [14, 54.4, -4], GREEN, 8);
  g.ball(0.6, [14, 60.6, -4], GOLD, 6);
  g.in({ at: [30, 0, 4] }, (t) => {
    t.box([10, 46, 10], [0, 0, 0], wall);
    for (const y of [16, 30, 45.4]) t.box([11.4, 1.1, 11.4], [0, y, 0], trim);
    for (const turn of FOUR) t.in({ turn }, (s) => { panel(s, 3, 8, [0, 34, 5.2], GLASS); panel(s, 2.4, 6, [0, 20, 5.2], GLASS); for (const x of [-4.4, 4.4]) s.box([1, 46, 0.8], [x, 0, 5], trim); });
    t.lathe([[6.2, 0], [5.6, 2.6], [3.4, 5.4], [2.6, 6.4]], [0, 46.4, 0], GREEN, 12);
    t.cylinder(2.3, 2.1, 5, [0, 52.6, 0], trim, 8);
    t.lathe([[3, 0], [2.7, 2], [1, 4.4], [0.3, 9]], [0, 57.4, 0], GREEN, 10);
    t.ball(0.6, [0, 66.8, 0], GOLD, 6);
  });
}

/** 提恩教堂：雙塔各有一根大尖頂，周圍八支小尖塔 */
function tyn(g: Pen) {
  const wall: Look = { color: 0xb8b0a0, light: 0xffe4b8, power: 0.32 };
  const trim: Look = { color: 0xd4ccbc, light: 0xf8f0dc, power: 0.44 };
  const roof: Look = { color: 0x545c6c, light: 0xd8d4d0, power: 0.2 };
  const hole: Look = { color: 0x282624, light: 0xffc880, power: 0.14, wash: 'even' };
  const needle = (r: number, h: number, at: Vec3) => {
    g.cylinder(r, 0, h, at, roof, 8);
    g.ball(0.35 + r * 0.06, [at[0], at[1] + h, at[2]], GOLD, 6);
  };
  for (const s of [-1, 1]) {
    const x = s * 13.4;
    g.box([13, 48, 13], [x, 0, 0], wall);
    for (const y of [30, 47.6]) g.box([14.4, 1, 14.4], [x, y, 0], trim);
    for (const turn of FOUR) g.in({ at: [x, 0, 0], turn }, (t) => { lancet(t, 3, 9.6, [0, 34, 6.7], hole); lancet(t, 1.8, 4.6, [0, 22, 6.7], hole); lancet(t, 1.8, 4.6, [0, 12, 6.7], hole); for (const dx of [-6.2, 6.2]) t.box([1.2, 48, 1.2], [dx, 0, 6.2], trim); });
    for (let i = 0; i < 7; i++) for (const z of [-6.9, 6.9]) g.box([1.1, 1.8, 0.5], [x - 6 + i * 2, 48.6, z], trim);
    // 大尖頂，半腰上圍著四支小塔
    needle(5.6, 31, [x, 48.8, 0]);
    for (const dx of [-5.8, 5.8]) for (const dz of [-5.8, 5.8]) needle(1.3, 15, [x + dx, 48, dz]);
    for (const [dx, dz] of [[-3.4, 0], [3.4, 0], [0, -3.4], [0, 3.4]] as const) { g.cylinder(1.2, 1.2, 4, [x + dx, 58, dz], roof, 6); needle(1.45, 12, [x + dx, 62, dz]); }
  }
  // 中間的三角山牆、大窗與金色聖母像
  g.box([15, 33, 9], [0, 0, 0], wall);
  lancet(g, 8, 24, [0, 5, 4.7], { color: 0x3a3630, light: 0xffd8a0, power: 0.26, wash: 'even' });
  for (const x of [-2.2, 0, 2.2]) g.box([0.3, 18, 0.3], [x, 5, 4.9], trim);
  g.extrude([[-7, 0], [7, 0], [0, 17]], 2.4, [0, 33, 2.6], { ...wall, color: 0x8a7a68, power: 0.32 });
  for (let i = 0; i < 7; i++) needle(0.55, 7, [-6 + i * 2, 33 + (6 - Math.abs(i * 2 - 6)) * 2.4 - 1, 3.2]);
  g.lathe([[0.9, 0], [0.6, 2.4], [0.7, 3.4], [0.2, 4.4]], [0, 38, 4.2], GOLD, 8);
  g.box([18, 30, 40], [0, 0, -24], wall);
  g.in({ at: [0, 30, -24], turn: 90 }, (s) => s.gable(40, 16, 19, [0, 0, 0], RED));
}

/** 橋塔：石砌方塔、尖拱門，四角小塔與陡峭的楔形屋頂 */
function bridgeTower(g: Pen, h: number) {
  const wall: Look = { color: 0xa88c60, light: 0xffb450, power: 0.5 };
  g.arcade(17, h, 13, 1, [0, 0, 0], wall, { open: 0.48, rise: 0.36, pointed: true });
  for (const y of [h * 0.42, h * 0.7, h - 1]) g.box([18.2, 1, 14.2], [0, y, 0], RIB);
  for (let i = 0; i < 5; i++) lancet(g, 2, 7, [-6 + i * 3, h * 0.74, 6.7], i % 4 ? { ...GLASS, power: 0.6 } : SHADE);
  lancet(g, 4, 8, [0, h * 0.48, 6.7], { ...SHADE, power: 0.5 });
  for (let i = 0; i < 7; i++) g.box([1.4, 1.8, 0.7], [-7.8 + i * 2.6, h, 6.6], RIB);
  for (const x of [-8.4, 8.4]) for (const z of [-6.4, 6.4]) {
    g.cylinder(1.5, 1.5, 6, [x, h - 3, z], wall, 8);
    g.cylinder(1.8, 0, 10, [x, h + 3, z], SLATE, 8);
    g.ball(0.35, [x, h + 13, z], GOLD, 5);
  }
  g.extrude([[-6.4, 0], [6.4, 0], [3, 16], [-3, 16]], 8, [0, h, 0], { ...SLATE, power: 0.3 });
  for (const x of [-2.8, 2.8]) { g.bar([x, h + 15, 0], [x, h + 21, 0], 0.25, GREEN); g.ball(0.7, [x, h + 21, 0], GOLD, 6); }
}

/** 查理大橋：厚重石拱、破水的橋墩，兩側欄杆上是一座座雕像 */
function charlesBridge(g: Pen) {
  const wall: Look = { color: 0xa08c6c, light: 0xffb048, power: 0.5 };
  const n = 12;
  const w = 396;
  g.arcade(w, 17, 11, n, [0, 0, 0], wall, { open: 0.72, rise: 0.74 });
  // 拱洞內側被燈打亮
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w / n) * (i + 0.5);
    g.tube(Array.from({ length: 9 }, (_, k): Vec3 => { const a = (k / 8) * Math.PI; return [x + Math.cos(a) * 12, 0.8 + Math.sin(a) * 11.9, 5.7]; }), 0.6, RIB, { sides: 3 });
    g.lamps([[x, 3, 0]], 0xffb050, 4);
    if (i) g.extrude([[-4.6, 0], [4.6, 0], [4.6, 9], [0, 13], [-4.6, 9]], 5, [x - w / n / 2, 0, 7.6], wall);
  }
  g.box([w + 8, 1.6, 13], [0, 16.6, 0], RIB);
  for (const z of [-5.8, 5.8]) {
    g.box([w + 8, 2, 0.9], [0, 18, z], wall);
    for (let i = 1; i < n; i++) {
      const x = -w / 2 + (w / n) * i;
      const s: Look = { color: 0x6a6254, light: 0xffc870, power: 0.4 };
      g.box([3.6, 4, 2.4], [x, 18, z], s);
      // 每組雕像的高低與人數略有不同
      const k = (i * 7 + (z > 0 ? 3 : 0)) % 3;
      for (const dx of k === 0 ? [0] : k === 1 ? [-1, 1] : [-1.3, 0, 1.3]) {
        const top = dx ? 5 : 6.6;
        g.lathe([[0.95, 0], [0.7, top * 0.55], [0.8, top * 0.74], [0.25, top * 0.86]], [x + dx, 22, z], s, 6);
        g.ball(0.5, [x + dx, 22 + top * 0.94, z], s, 5);
      }
      if (k === 0) { g.box([0.3, 5, 0.3], [x + 0.9, 26, z], GOLD); g.box([2, 0.3, 0.3], [x + 0.9, 29.4, z], GOLD); }
    }
    g.string([-w / 2 + 16, 25, z], [w / 2 - 16, 25, z], n, 0xffd080, 4);
  }
}

/** 紅瓦老屋：高低錯落，屋頂上有老虎窗與煙囪 */
function redRoofs(k: Kit, from: number, to: number, r: readonly [number, number], count: number, y: number, high: readonly [number, number] = [13, 22]) {
  const paint = [0xf0e2c0, 0xe8c890, 0xf4ece0, 0xe0b48c, 0xd8d0b0, 0xe4c4a4];
  const rand = k.random;
  for (let i = 0; i < count; i++) {
    const bearing = from + ((to - from) * (i + rand())) / count;
    const w = 18 + rand() * 18;
    const d = 15 + rand() * 6;
    const h = high[0] + rand() * (high[1] - high[0]);
    const face = rand() > 0.62;
    k.at({ bearing, r: r[0] + (r[1] - r[0]) * rand(), y, turn: (rand() - 0.5) * 24 + (face ? 90 : 0) }, (g) => {
      g.box([w, h, d], [0, 0, 0], { color: paint[Math.floor(rand() * paint.length)]!, light: 0xffc070, power: 0.24, windows: { color: 0xffc060, on: 0.36, size: [4.4, 5.6], power: 0.8 } });
      g.gable(w * 1.05, d * 0.52, d * 1.12, [0, h, 0], RED);
      if (!face) for (const x of [-0.24, 0.24]) g.box([2.6, 3.4, 3], [x * w, h + 1.4, d * 0.32], { color: 0xe8d8b8, light: 0xffc070, power: 0.3 });
      g.box([1.8, 5, 1.8], [w * 0.3, h + d * 0.34, -d * 0.12], { color: 0x9a6a50, light: 0xffb070, power: 0.1 });
    });
  }
}

/** 佩特欣瞭望塔：山頂上的小鐵塔 */
function petrin(g: Pen) {
  const iron: Look = { color: 0x8a8c90, light: 0xffc870, power: 0.55, wash: 'even' };
  const half = (y: number) => 9.5 * (1 - y / 60) ** 1.5 + 1.8;
  const levels = [0, 8, 16, 24, 32, 40, 48, 56];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)
    for (let i = 1; i < levels.length; i++) {
      const [p, q] = [levels[i - 1]!, levels[i]!];
      g.bar([a * half(p), p, b * half(p)], [a * half(q), q, b * half(q)], 0.55, iron);
      // 相鄰兩腳之間的斜撐
      const [c, d] = [-b, a];
      g.bar([a * half(p), p, b * half(p)], [c * half(q), q, d * half(q)], 0.32, iron, 3);
      g.bar([c * half(p), p, d * half(p)], [a * half(q), q, b * half(q)], 0.32, iron, 3);
    }
  g.cylinder(5, 5, 3.4, [0, 50, 0], { color: 0xb0a890, light: 0xffd890, power: 0.9, wash: 'even' }, 8);
  g.lathe([[2.6, 0], [2.2, 3], [0.6, 5], [0.3, 11]], [0, 56, 0], iron, 8);
  g.lamps([[0, 68, 0]], 0xff3b2a, 5, true);
}

export default city({
  sky: { horizon: 0x2b3a66 },
  echo: 'mountains',
  build(k) {
    const land = 0x2b2c34;
    k.land({ from: 52, to: 380.5, color: land });
    k.land({ from: 20.5, to: 52, r: 1330, color: land });
    k.hills({ r: 2400, height: 170, seed: 17, color: 0x24305a });
    // 城堡山與佩特欣山
    k.hills({ ridge: [[-32, 0], [-26, 40], [-20, 68], [15.5, 68], [18, 46], [20.5, 12], [21.5, 0]], r: 925, depth: 125, color: 0x4c6e50, rough: 0.03 });
    k.hills({ ridge: [[-96, 0], [-86, 90], [-76, 130], [-68, 110], [-58, 40], [-52, 0]], r: 980, depth: 200, color: 0x3a5644, rough: 0.05, lights: 24 });

    k.at({ bearing: -6, r: 1172, y: 80, turn: 32, scale: 2.05 }, stVitus);
    k.at({ bearing: -5, r: 1066, y: 80, scale: 0.98 }, castle);
    k.at({ bearing: -22, r: 950, y: 8, scale: 1.65, turn: 14 }, stNicholas);
    k.at({ bearing: 35, r: 965, turn: -5, scale: 1.3 }, charlesBridge);
    k.at({ bearing: 51.3, r: 955, y: 4, turn: 30, scale: 1.75 }, (g) => bridgeTower(g, 42));
    k.at({ bearing: 19.4, r: 972, y: 4, turn: -30, scale: 1.45 }, (g) => bridgeTower(g, 40));
    k.at({ bearing: 17.2, r: 985, y: 4, turn: -30, scale: 1.2 }, (g) => bridgeTower(g, 30));
    k.at({ bearing: -43, r: 1010, y: 5, scale: 2.2, turn: 8 }, tyn);
    k.at({ bearing: -76, r: 1185, y: 122, scale: 1.7 }, petrin);

    redRoofs(k, -30, 14, [890, 905], 28, 5);
    redRoofs(k, -19, 15, [925, 945], 24, 10);
    redRoofs(k, -52, -29, [890, 930], 26, 5, [16, 28]);
    redRoofs(k, -96, -52, [895, 980], 44, 5, [14, 26]);
    redRoofs(k, 54, 97, [895, 960], 44, 5, [18, 30]);
    redRoofs(k, 54, 97, [980, 1120], 40, 5, [26, 44]);
    redRoofs(k, 22, 52, [1350, 1420], 26, 5, [22, 40]);
    // 老城的零星塔樓
    for (const [bearing, r, h] of [[62, 1050, 58], [71, 1110, 70], [83, 1060, 54], [30, 1450, 76], [42, 1460, 84], [-60, 1040, 56]] as const)
      k.at({ bearing, r, y: 5, scale: 1.4 }, (g) => {
        g.box([11, h * 0.62, 11], [0, 0, 0], STONE);
        for (const y of [0.3, 0.48]) lancet(g, 3, 7, [0, h * y, 5.7], { ...GLASS, power: 0.5 });
        g.box([12.6, 1, 12.6], [0, h * 0.62, 0], RIB);
        g.lathe([[6.4, 0], [5.4, 3], [3, 6], [2.4, 11], [3, 12.4], [0.8, 17], [0.2, h * 0.38]], [0, h * 0.63, 0], GREEN, 8);
      });
    k.blocks({ from: 97, to: 263, count: 80, height: [16, 36], width: [24, 44], colors: [0xc8b490, 0xb8a078, 0xd0c0a0], roof: 'gable', roofColor: 0x8a4028, light: 0xffc070, power: 0.1 });
    k.trees({ from: -25, to: 15, count: 50, r: [950, 975], y: 22, size: [12, 20], color: 0x2f5038, light: 0xc8d880, power: 0.1, clear: [[-24.5, -19]] });
    // 山坡愈往後愈高，樹分成幾排跟著往上
    for (const [r, y] of [[975, 28], [1000, 41], [1024, 52]] as const) k.trees({ from: -19, to: 16, count: 21, r: [r - 10, r + 10], y, size: [12, 24], color: 0x3a6044, light: 0xd8d880, power: 0.13 });
    k.trees({ from: -30, to: 15, count: 26, r: [880, 886], size: [12, 20], color: 0x2f5038, light: 0xffd080, power: 0.1, clear: [[-9, 0]] });
    k.trees({ from: 53, to: 300, count: 95, size: [11, 20] });
    k.quay({ from: 52.5, to: 380, step: 1.7 });
    k.quay({ from: 21, to: 51.5, step: 1.5, r: 1330 });
  },
});
