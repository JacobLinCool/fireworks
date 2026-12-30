import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

// 匈牙利國會大廈全棟打金黃色的光，屋頂是暗紅色
const WALL: Look = { color: 0xe0c88c, light: 0xffbe38, power: 0.46 };
const TRIM: Look = { color: 0xf4e0a8, light: 0xffcc50, power: 0.74 };
const HALL: Look = { color: 0xc89038, light: 0xffb030, power: 0.85, wash: 'even' };
const PANE: Look = { color: 0x4a3418, light: 0xffa030, power: 0.26, wash: 'even' };
const TILE: Look = { color: 0x7e4a3a, light: 0xffa050, power: 0.2, wash: 'even' };
const RIB: Look = { color: 0xd89a50, light: 0xffc060, power: 0.6, wash: 'even' };
const FOUR = [0, 90, 180, 270];

const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);
/** 尖拱窗，只有正面 */
function lancet(g: Pen, w: number, h: number, at: Vec3, look = PANE) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h - w * 0.8], [w * 0.3, h - w * 0.3], [0, h], [-w * 0.3, h - w * 0.3], [-w / 2, h - w * 0.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.mesh(new THREE.ShapeGeometry(s), look, at);
}
function pinnacle(g: Pen, r: number, h: number, at: Vec3, look = TRIM) {
  g.cylinder(r, r, h * 0.4, at, look, 4);
  g.cylinder(r * 1.3, 0, h * 0.6, [at[0], at[1] + h * 0.4, at[2]], look, 4);
}
/** 轉角的八角小塔，尖頂是屋瓦色 */
function turret(g: Pen, r: number, h: number, top: number, at: Vec3) {
  const [x, y, z] = at;
  g.cylinder(r, r * 0.92, h, at, WALL, 8);
  g.cylinder(r * 1.2, r * 1.2, 0.8, [x, y + h, z], TRIM, 8);
  g.cylinder(r * 1.05, 0, top, [x, y + h + 0.8, z], TILE, 8);
  g.bar([x, y + h + top, z], [x, y + h + top + 3, z], 0.18, TRIM, 3);
}

/** 國會大廈。尺寸依照照片量出來的比例，全長 268 公尺 */
function parliament(g: Pen) {
  g.box([274, 5, 60], [0, -2, -22], { ...WALL, power: 0.3 });
  for (const s of [-1, 1]) {
    // 兩翼：底層拱廊、二樓陽台與一整排細窗，屋頂前緣有小三角窗
    g.box([75, 30, 34], [s * 66.5, 0, -21], WALL);
    panel(g, 75, 9.4, [s * 66.5, 8, -1.6], HALL);
    g.arcade(75, 11, 3, 15, [s * 66.5, 7.4, 0.2], WALL, { open: 0.74, rise: 0.86 });
    g.box([75, 7.4, 4], [s * 66.5, 0, 0.2], { ...WALL, power: 0.6 });
    g.box([75, 0.8, 4.4], [s * 66.5, 18.4, 0.2], TRIM);
    g.box([75, 1, 2], [s * 66.5, 29, -3.6], TRIM);
    for (let i = 0; i < 25; i++) lancet(g, 1.7, 6, [s * 66.5 - 36 + i * 3, 21, -3.8]);
    for (let i = 0; i <= 15; i++) {
      const x = s * 66.5 - 37.5 + i * 5;
      g.box([0.9, 29, 1.6], [x, 0, 1.2], TRIM);
      pinnacle(g, 0.55, 5.4, [x, 29, -2.6]);
      if (i < 15) g.extrude([[-2, 0], [2, 0], [0, 3.6]], 5, [x + 2.5, 30, -5.4], TILE);
    }
    g.gable(75, 6, 32, [s * 66.5, 30, -21], TILE);
    // 端部的樓閣
    g.in({ at: [s * 118.5, 0, 1] }, (p) => {
      p.box([28, 32, 38], [0, 0, -19], WALL);
      for (const [y, h] of [[3, 3.4], [9, 5.4], [16.4, 4.4], [23.4, 6]] as const) {
        for (let i = 0; i < 6; i++) lancet(p, 1.9, h, [-10 + i * 4, y, 0.2], y > 20 ? HALL : PANE);
        p.box([28.6, 0.6, 1], [0, y + h + 0.7, 0.2], TRIM);
      }
      for (let i = 0; i <= 6; i++) p.box([0.7, 31, 1], [-12 + i * 4, 0, 0.3], TRIM);
      p.box([29.4, 1.2, 39.4], [0, 31.6, -19], TRIM);
      p.cylinder(17.5, 13, 9.4, [0, 32.8, -17], TILE, 4);
      p.box([20, 0.8, 0.8], [0, 42, -8], RIB);
      for (const x of [-13, 13]) for (const z of [-0.6, -36]) turret(p, 2.3, 36, 11, [x, 0, z]);
      for (const x of [-4.5, 4.5]) p.extrude([[-3, 0], [3, 0], [0, 4.6]], 1, [x, 32.6, 0], WALL);
    });
    // 兩院議事廳：高出屋頂的方塊，四角有細長尖塔
    g.in({ at: [s * 59.5, 0, -12] }, (p) => {
      p.box([28, 45, 26], [0, 0, -8], WALL);
      for (let i = 0; i < 5; i++) lancet(p, 3.4, 9.4, [-9.4 + i * 4.7, 33.6, 5.2], i % 4 ? { ...PANE, power: 0.5 } : PANE);
      for (let i = 0; i <= 5; i++) p.box([0.7, 14, 0.8], [-11.75 + i * 4.7, 31, 5.4], TRIM);
      p.box([29.4, 1.2, 27.4], [0, 44.6, -8], TRIM);
      p.cylinder(19, 14, 8.6, [0, 45.8, -8], TILE, 4);
      p.box([20, 0.9, 0.9], [0, 54.2, 1.6], RIB);
      p.bar([0, 54, -8], [0, 65, -8], 0.25, TRIM, 4);
      for (const x of [-13.6, 13.6]) for (const z of [4.6, -20.6]) turret(p, 2.4, 48, 16, [x, 0, z]);
      // 前方立面突出的梯塔
      for (const x of [-14, 14]) {
        p.box([5, 31, 5], [x, 0, 12.4], WALL);
        for (const y of [10, 20]) lancet(p, 1.8, 6, [x, y, 15.1]);
        p.cylinder(3.6, 0, 8, [x, 31, 12.4], TILE, 4);
      }
    });
    // 河岸的石階
    for (let i = 0; i < 5; i++) g.box([12, 1.4, 3], [s * 46, i * 1.4, 10 - i * 1.8], { ...WALL, power: 0.34 });
  }
  // 中央的主體
  g.box([58, 34, 44], [0, 0, -20], WALL);
  panel(g, 40, 8.4, [0, 21.4, 2.6], HALL);
  g.arcade(40, 10.4, 2.4, 7, [0, 21, 3.4], TRIM, { open: 0.72, rise: 0.88, pointed: true });
  for (let i = 0; i < 13; i++) {
    lancet(g, 1.6, 3.4, [-18.6 + i * 3.1, 15.4, 2.3]);
    lancet(g, 1.6, 4, [-18.6 + i * 3.1, 9, 2.3], { ...PANE, power: 0.5 });
  }
  for (const y of [7, 14, 20.4, 31.4]) g.box([58, 0.8, 1.6], [0, y, 2.4], TRIM);
  for (let i = 0; i <= 7; i++) {
    g.box([1, 34, 1.4], [-20 + i * 5.72, 0, 3.6], TRIM);
    pinnacle(g, 0.7, 7.4, [-20 + i * 5.72, 34, 3.4]);
    if (i < 7) g.extrude([[-2.5, 0], [2.5, 0], [0, 4.4]], 1, [-17.14 + i * 5.72, 32.4, 3.2], TRIM);
  }
  g.gable(56, 7, 40, [0, 34, -20], TILE);
  // 中央兩側的高塔，頂端是鏤空般的石造尖塔
  for (const s of [-1, 1]) {
    g.in({ at: [s * 24, 0, 2.4] }, (t) => {
      t.box([8, 42, 8], [0, 0, 0], WALL);
      for (const turn of FOUR)
        t.in({ turn }, (u) => {
          for (const [y, h] of [[9, 6], [19, 7], [31, 8]] as const) lancet(u, 2.6, h, [0, y, 4.15]);
          for (const x of [-4, 4]) u.box([1.1, 43, 1.1], [x, 0, 4], TRIM);
          u.extrude([[-3.2, 0], [3.2, 0], [0, 5]], 0.8, [0, 41, 4], TRIM);
          u.in({ turn: 45 }, (v) => pinnacle(v, 0.8, 11, [0, 42, 5.6]));
        });
      t.cylinder(3.6, 3.2, 12, [0, 42, 0], WALL, 8);
      for (let i = 0; i < 8; i++) t.in({ turn: i * 45 }, (u) => { lancet(u, 1.5, 8, [0, 43.4, 3.4]); u.in({ turn: 22.5 }, (v) => pinnacle(v, 0.45, 6, [0, 53, 3.3])); });
      t.cylinder(3.2, 0, 21, [0, 54, 0], TRIM, 8);
      for (let y = 57; y < 72; y += 3) t.cylinder(3.5 * (1 - (y - 54) / 21), 3.5 * (1 - (y - 54) / 21), 0.5, [0, y, 0], WALL, 8);
      t.bar([0, 74, 0], [0, 78, 0], 0.2, TRIM, 4);
    });
    g.in({ at: [s * 24, 0, -40] }, (t) => { t.box([7, 44, 7], [0, 0, 0], WALL); t.cylinder(4.4, 0, 22, [0, 44, 0], TILE, 8); });
  }
  // 十六邊形的鼓座、飛扶壁與紅色圓頂
  g.in({ at: [0, 0, -20] }, (d) => {
    d.cylinder(15.4, 15.4, 16, [0, 30, 0], WALL, 16);
    d.cylinder(12.4, 12.2, 14, [0, 45, 0], WALL, 16);
    for (let i = 0; i < 16; i++)
      d.in({ turn: i * 22.5 }, (u) => {
        lancet(u, 3.6, 9, [0, 35, 15.3], HALL);
        u.extrude([[-2.7, 0], [2.7, 0], [0, 3.4]], 0.6, [0, 44.4, 15.2], TRIM);
        lancet(u, 2.7, 7.4, [0, 47.4, 12.4], { ...HALL, power: 0.6 });
        u.in({ turn: 11.25 }, (v) => {
          v.box([1.1, 17, 1.6], [0, 30, 15.8], TRIM);
          pinnacle(v, 0.75, 8, [0, 46.6, 15.8]);
          v.bar([0, 49, 15.4], [0, 55, 12.2], 0.5, TRIM);
          v.box([0.8, 14, 0.9], [0, 45, 12.4], TRIM);
        });
      });
    d.cylinder(13.2, 13.2, 1.3, [0, 58.4, 0], TRIM, 16);
    const shape: Point[] = [[12, 0], [12.3, 3], [11.8, 7], [10.2, 11], [7.6, 14.6], [4.4, 17.2], [2, 18.6]];
    d.lathe(shape, [0, 59.6, 0], { color: 0x9a4a30, light: 0xff9440, power: 0.42 }, 16);
    for (let i = 0; i < 16; i++) d.in({ turn: i * 22.5 + 11.25 }, (u) => u.tube(shape.map(([r, y]): Vec3 => [0, y + 59.6, r + 0.1]), 0.32, RIB, { sides: 3 }));
    d.cylinder(2.3, 1.9, 4, [0, 77.6, 0], TRIM, 8);
    for (let i = 0; i < 8; i++) d.in({ turn: i * 45 }, (u) => pinnacle(u, 0.35, 4, [0, 80, 2]));
    d.cylinder(2, 0, 12.4, [0, 81.4, 0], TILE, 8);
    d.bar([0, 92, 0], [0, 97, 0], 0.22, TRIM, 4);
  });
  // 河堤的石牆與底部的投射燈
  g.string([-134, 3, 9], [134, 3, 9], 46, 0xffc050, 2.2);
}

/** 塞切尼鏈橋：兩座凱旋門式的石塔、鐵鏈與成串的燈 */
function chainBridge(g: Pen) {
  const stone: Look = { color: 0xd8ccb0, light: 0xfff0c8, power: 0.6 };
  const deck = 15;
  const cable = (x: number): number => {
    const a = Math.abs(x);
    return a < 101 ? 21 + 23 * (a / 101) ** 2 : 44 - 26 * ((a - 101) / 87) ** 0.86;
  };
  for (const s of [-1, 1])
    g.in({ at: [s * 101, 0, 0] }, (t) => {
      t.cylinder(15, 11, 13, [0, -2, 0], { ...stone, power: 0.4 }, 8);
      t.in({ turn: 90 }, (u) => {
        u.arcade(21, 32, 10, 1, [0, 10, 0], stone, { open: 0.42, rise: 0.66 });
        for (const x of [-8.4, 8.4]) for (const z of [-5.2, 5.2]) u.box([3.4, 32, 1], [x, 10, z], { ...stone, power: 0.8 });
      });
      t.box([12.6, 1.6, 23.6], [0, 40, 0], { ...stone, power: 0.9 });
      t.box([13.6, 2, 24.6], [0, 42, 0], stone);
      t.box([9, 2.6, 19], [0, 44, 0], stone);
    });
  const iron: Look = { color: 0x8a8468, light: 0xffd880, power: 0.5, wash: 'even' };
  for (const z of [-8.6, 8.6]) {
    const pts = Array.from({ length: 77 }, (_, i): Vec3 => [-188 + i * 4.947, cable(-188 + i * 4.947), z]);
    g.tube(pts, 0.7, iron, { sides: 3 });
    g.lamps(pts.map(([x, y]): Vec3 => [x, y + 1.2, z]), 0xffe6a8, 2.1);
    for (const [x, y] of pts) if (y > deck + 3 && Math.abs(Math.abs(x) - 101) > 5) g.bar([x, deck, z], [x, y, z], 0.32, iron, 3);
    g.string([-196, deck - 0.6, z * 1.2], [196, deck - 0.6, z * 1.2], 56, 0xffd890, 1.9);
  }
  g.box([400, 3, 20], [0, deck - 3, 0], { color: 0x5a5648, light: 0xffca70, power: 0.45, wash: 'even' });
  // 橋頭的石獅
  for (const s of [-1, 1])
    for (const z of [-11, 11]) {
      g.box([12, deck + 5, 6], [s * 193, 0, z], stone);
      g.in({ at: [s * 193, deck + 5, z], scale: [3.6, 1.7, 1.6] }, (l) => l.ball(1, [0, 1, 0], stone, 8));
      g.ball(1.9, [s * 196, deck + 9.2, z], stone, 8);
    }
}

/** 布達城堡：山上的長形宮殿，中央柱廊後面是銅綠圓頂 */
function budaCastle(g: Pen) {
  const wall: Look = { color: 0xd0b890, light: 0xffc460, power: 0.55, windows: { color: 0xffa840, on: 0.5, size: [6.4, 8], power: 0.3 } };
  const plain: Look = { ...wall, windows: undefined };
  const trim: Look = { color: 0xe8d4a8, light: 0xffd078, power: 0.66 };
  const green: Look = { color: 0x5f9a86, light: 0xa0e4c0, power: 0.3, wash: 'even' };
  // 城堡下方兩道帶拱龕的擋土牆
  g.box([330, 34, 14], [0, -32, 26], { color: 0x9a8468, light: 0xffb868, power: 0.34 });
  for (let i = 0; i < 26; i++) lancet(g, 6, 15, [-150 + i * 12, -24, 33.2], { color: 0x4a3828, light: 0xffa850, power: 0.2, wash: 'even' });
  g.box([332, 1.6, 16], [0, 2, 26], trim);
  for (const [x, w, h, z] of [[-108, 92, 26, 0], [108, 92, 26, 0], [0, 128, 24, -8], [-150, 26, 31, 4], [-64, 26, 31, 4], [64, 26, 31, 4], [150, 26, 31, 4]] as const) {
    g.box([w, h, 40], [x, 0, z - 10], wall);
    g.box([w + 2, 1.4, 42], [x, h * 0.42, z - 10], trim);
    g.box([w + 2.4, 1.8, 42.4], [x, h, z - 10], trim);
    g.in({ at: [x, h + 1.8, z - 10], scale: [w / 40, 1, 1] }, (r) => r.cylinder(28, 20, 8.6, [0, 0, 0], green, 4));
  }
  // 中央的柱廊與圓頂
  g.box([44, 30, 14], [0, 0, 10], plain);
  for (let i = 0; i < 8; i++) for (const d of [-0.9, 0.9]) g.cylinder(0.95, 0.85, 19, [-19 + i * 5.43 + d, 9, 18.4], trim, 8);
  for (let i = 0; i < 7; i++) panel(g, 2.8, 12, [-16.3 + i * 5.43, 10, 17.2], { ...HALL, power: 0.55 });
  g.box([46, 2, 18], [0, 28.6, 11], trim);
  g.in({ at: [0, 30, -6] }, (d) => {
    d.cylinder(15, 14.6, 6, [0, 0, 0], plain, 16);
    d.cylinder(12.6, 12.2, 15, [0, 5, 0], plain, 16);
    for (let i = 0; i < 16; i++) d.in({ turn: i * 22.5 }, (u) => { panel(u, 2.3, 9.4, [0, 7.4, 12.5], PANE); u.in({ turn: 11.25 }, (v) => v.cylinder(0.9, 0.8, 14, [0, 5.4, 13], trim, 6)); });
    d.cylinder(14, 14, 1.6, [0, 19.6, 0], trim, 20);
    const shape: Point[] = [[12.4, 0], [12.4, 4], [11.4, 8.6], [8.8, 12.8], [5, 15.8], [2.2, 16.8]];
    d.lathe(shape, [0, 21.2, 0], { ...green, power: 0.5, wash: 'up' }, 20);
    for (let i = 0; i < 12; i++) d.in({ turn: i * 30 }, (u) => u.tube(shape.map(([r, y]): Vec3 => [0, y + 21.2, r + 0.1]), 0.3, { color: 0x9ad4ba, light: 0xc8ffe0, power: 0.55, wash: 'even' }, { sides: 3 }));
    d.cylinder(2.4, 2, 4.4, [0, 37.6, 0], trim, 8);
    d.lathe([[3, 0], [2, 1.6], [0.6, 2.8], [0.3, 7]], [0, 42, 0], green, 8);
  });
}

/** 漁人堡與馬提亞斯教堂：圓錐頂石塔、拱廊，後面是細長白塔與花磚屋頂 */
function bastion(g: Pen) {
  const stone: Look = { color: 0xe4dcc8, light: 0xffd896, power: 0.4 };
  const edge: Look = { color: 0xf4eedc, light: 0xffe4b0, power: 0.55 };
  const hole: Look = { color: 0x5a442c, light: 0xffb050, power: 0.5, wash: 'even' };
  const cone = (x: number, z: number, r: number, h: number, base = -26) => {
    g.cylinder(r * 1.12, r, h - base, [x, base, z], stone, 16);
    g.cylinder(r * 1.18, r * 1.18, 1.1, [x, h * 0.48, z], edge, 16);
    for (let i = 0; i < 10; i++) g.in({ at: [x, 0, z], turn: i * 36 }, (s) => { lancet(s, r * 0.36, h * 0.32, [0, h * 0.58, r * 1.03], hole); s.in({ turn: 18 }, (t) => t.box([r * 0.2, 1.6, 0.8], [0, h + 1, r * 1.08], edge)); });
    g.cylinder(r * 1.22, r * 1.22, 1.2, [x, h, z], edge, 16);
    g.cylinder(r * 0.98, 0, r * 3, [x, h + 1.2, z], stone, 16);
    g.ball(r * 0.13, [x, h + 1 + r * 3, z], edge, 6);
  };
  g.box([132, 30, 10], [0, -28, 4], { ...stone, power: 0.34 });
  g.arcade(130, 9, 3, 22, [0, 2, 8], stone, { open: 0.68, rise: 0.82 });
  panel(g, 130, 7, [0, 2, 5.4], { ...hole, power: 0.7 });
  g.box([132, 1.2, 5], [0, 11, 8], edge);
  for (let i = 0; i < 44; i++) g.box([1.4, 1.5, 1], [-64 + i * 2.98, 12.2, 9.6], edge);
  cone(-3, 6, 8, 22);
  cone(-15, 9, 4.6, 16);
  cone(-62, 6, 6, 15);
  cone(62, 6, 6, 15);
  cone(-38, 7, 5, 14);
  cone(34, 7, 5.4, 15);
  cone(46, 9, 3.8, 12);
  // 馬提亞斯教堂
  g.in({ at: [30, 0, -34] }, (c) => {
    c.box([62, 20, 26], [8, 0, 0], stone);
    c.gable(63, 17, 28, [8, 20, 0], { color: 0xb8683a, light: 0xffb060, power: 0.36, wash: 'even' });
    // 屋頂上的菱形花磚
    for (let i = 0; i < 9; i++) c.in({ at: [-18 + i * 6.6, 28.6, 7.4], lean: -50.5 }, (s) => s.in({ tilt: 45 }, (d) => d.mesh(new THREE.PlaneGeometry(3.6, 3.6), { color: i % 2 ? 0x3f7a5a : 0xf0d080, light: i % 2 ? 0x60d090 : 0xffe090, power: 0.4, wash: 'even' })));
    for (let i = 0; i < 7; i++) lancet(c, 3.6, 13, [-16 + i * 8, 4, 13.2], hole);
    c.box([12, 44, 12], [-26, 0, 6], stone);
    for (const turn of FOUR) c.in({ at: [-26, 0, 6], turn }, (s) => { for (const y of [14, 30]) for (const x of [-2.4, 2.4]) lancet(s, 2.4, 10, [x, y, 6.15], hole); for (const x of [-6, 6]) { s.box([1.4, 44, 1.4], [x, 0, 6], edge); pinnacle(s, 0.9, 11, [x, 44, 6], edge); } });
    c.cylinder(5.2, 4.4, 15, [-26, 44, 6], stone, 8);
    for (let i = 0; i < 8; i++) c.in({ at: [-26, 0, 6], turn: i * 45 }, (s) => { lancet(s, 2, 10, [0, 46, 4.7], hole); s.in({ turn: 22.5 }, (t) => pinnacle(t, 0.6, 8, [0, 58, 4.6], edge)); });
    c.cylinder(4.4, 0, 26, [-26, 59, 6], edge, 8);
    c.bar([-26, 84, 6], [-26, 89, 6], 0.3, edge);
  });
}

/** 聖伊什特萬聖殿：圓頂與正面一對鐘塔 */
function basilica(g: Pen) {
  const wall: Look = { color: 0xd4c4a4, light: 0xffce88, power: 0.42 };
  const trim: Look = { color: 0xece0c4, light: 0xffdca0, power: 0.62 };
  const slate: Look = { color: 0x5a6a70, light: 0xb0d0d0, power: 0.3 };
  g.box([54, 30, 70], [0, 0, -30], wall);
  g.extrude([[-16, 0], [16, 0], [0, 8]], 4, [0, 32, 4], trim);
  for (const x of [-20, 20]) {
    g.box([13, 48, 13], [x, 0, 0], wall);
    for (const y of [30, 48]) g.box([14.6, 1.4, 14.6], [x, y, 0], trim);
    for (const dx of [-5.8, 5.8]) g.box([1.6, 48, 1.4], [x + dx, 0, 6.4], trim);
    for (const [y, h] of [[4, 9], [18, 8]] as const) panel(g, 3.4, h, [x, y, 6.7], PANE);
    // 鐘樓：四面拱窗、三角山花與小圓頂
    for (const turn of FOUR)
      g.in({ at: [x, 0, 0], turn }, (s) => {
        lancet(s, 4.8, 12, [0, 33, 6.7], PANE);
        for (const dx of [-3.8, 3.8]) s.cylinder(0.7, 0.6, 14, [dx, 32, 7], trim, 6);
        s.extrude([[-5, 0], [5, 0], [0, 3]], 1, [0, 49.4, 6.6], trim);
      });
    g.cylinder(5.6, 5.4, 4, [x, 49.4, 0], wall, 12);
    g.dome(5.8, [x, 53.4, 0], slate, 7, 12);
    g.cylinder(1.4, 1.2, 3, [x, 60, 0], trim, 6);
    g.cylinder(1.6, 0, 3.4, [x, 63, 0], slate, 6);
  }
  g.arcade(24, 28, 3, 1, [0, 0, 6], trim, { open: 0.6, rise: 0.84 });
  panel(g, 15, 22, [0, 0, 5.6], HALL);
  g.cylinder(14, 13.6, 18, [0, 34, -34], wall, 16);
  for (let i = 0; i < 16; i++) g.in({ at: [0, 0, -34], turn: i * 22.5 }, (s) => { panel(s, 2.6, 9, [0, 40, 14.1], PANE); s.in({ turn: 11.25 }, (t) => t.cylinder(0.9, 0.8, 14, [0, 37, 14.4], trim, 6)); });
  g.cylinder(15.4, 15.4, 1.4, [0, 52, -34], trim, 20);
  g.dome(13.6, [0, 53.4, -34], slate, 18, 20);
  g.cylinder(2.6, 2.2, 7, [0, 70, -34], trim, 8);
  g.cylinder(2.8, 0, 7, [0, 77, -34], slate, 8);
  g.box([0.5, 6, 0.5], [0, 83, -34], trim);
  g.box([3, 0.5, 0.5], [0, 86.4, -34], trim);
  for (let i = 0; i < 12; i++) g.in({ at: [0, 53.4, -34], turn: i * 30 }, (s) => s.tube([0, 1, 2, 3, 4].map((j): Vec3 => [0, Math.sin(j * 0.36) * 18.1, Math.cos(j * 0.36) * 13.8]), 0.3, trim, { sides: 3 }));
}

export default city({
  sky: { horizon: 0x2b3862 },
  echo: 'mountains',
  build(k) {
    const land = 0x2c2e3a;
    k.land({ from: 45, to: 378, color: land });
    k.land({ from: 18, to: 45, r: 1520, color: land });
    // 布達一側的丘陵：城堡山與蓋勒特山
    k.hills({ from: 34, to: 110, r: 1900, height: 230, seed: 12, color: 0x202c4c, lights: 130 });
    k.hills({ from: -100, to: -20, r: 1900, height: 200, seed: 31, color: 0x202c4c, lights: 110 });
    k.hills({ r: 2600, height: 160, seed: 6, color: 0x24305a });
    k.hills({ ridge: [[46, 0], [50, 36], [54, 46], [71, 46], [74, 34], [78, 0]], r: 905, depth: 80, color: 0x3e5c48, rough: 0.05 });
    k.hills({ ridge: [[76, 0], [82, 90], [88, 135], [94, 120], [104, 0]], r: 960, depth: 170, color: 0x3e5c48, lights: 26, rough: 0.06 });
    k.hills({ ridge: [[-60, 0], [-56, 38], [-52, 48], [-35, 48], [-31, 30], [-27.5, 0]], r: 900, depth: 80, color: 0x3e5c48, rough: 0.05 });

    k.at({ bearing: 0, r: 990, y: 6, scale: 1.5 }, parliament);
    k.at({ bearing: 31.5, r: 1090, turn: 27, scale: 1.32 }, chainBridge);
    k.at({ bearing: 62.5, r: 1015, y: 54, scale: 1.05 }, budaCastle);
    k.at({ bearing: -43.5, r: 1000, y: 50, scale: 1.4 }, bastion);
    k.at({ bearing: -20.5, r: 1130, y: 5, scale: 1.55, turn: 10 }, basilica);
    // 蓋勒特山頂舉著棕櫚葉的自由女神
    k.at({ bearing: 88, r: 1130, y: 128, scale: 1.4 }, (g) => {
      const s: Look = { color: 0xb8c4a8, light: 0xfff0c0, power: 0.7 };
      g.box([9, 26, 9], [0, 0, 0], s);
      g.lathe([[2, 0], [1.4, 5], [1.9, 9], [0.8, 11]], [0, 26, 0], s, 8);
      g.ball(0.9, [0, 38, 0], s, 6);
      for (const x of [-1, 1]) g.bar([x, 36, 0], [x * 1.6, 41, 0], 0.45, s);
      g.extrude([[-2.6, 0], [2.6, 0], [4, 2], [0, 1], [-4, 2]], 0.6, [0, 41, 0], s);
    });
    // 佩斯岸邊整齊的多瑙河大樓
    const plaster = [0xc8ac80, 0xb89c78, 0xd0b890, 0xa89070];
    k.blocks({ from: -30, to: 17, count: 40, r: [925, 1010], height: [30, 42], width: [34, 54], bias: 1, colors: plaster, roof: 'hip', roofColor: 0x8a5446, light: 0xffc070, power: 0.24, windows: { on: 0.5, size: [4.6, 5.6], power: 0.65 }, clear: [[-12.5, 12.5], [-24, -17]] });
    k.blocks({ from: -34, to: 17, count: 50, r: [1120, 1400], height: [30, 56], width: [34, 60], colors: plaster, roof: 'hip', roofColor: 0x8a5446, light: 0xffc070, power: 0.12, windows: { on: 0.42, size: [5, 6], power: 0.65 }, clear: [[-25, -16]] });
    k.blocks({ from: 18, to: 45, count: 34, r: [1550, 1700], height: [28, 60], width: [40, 70], colors: plaster, roof: 'hip', roofColor: 0x8a5446, light: 0xffc070, power: 0.14, windows: { on: 0.45, size: [7, 7] } });
    k.blocks({ from: -100, to: -60, count: 34, height: [22, 42], width: [28, 48], colors: plaster, roof: 'gable', roofColor: 0x6a3a30, light: 0xffc070, power: 0.14 });
    k.blocks({ from: 100, to: 260, count: 66, height: [22, 46], width: [28, 48], colors: plaster, roof: 'hip', roofColor: 0x8a5446 });
    k.trees({ from: 47, to: 78, count: 80, r: [884, 935], size: [10, 18], color: 0x2a4634, light: 0xffc870, power: 0.07 });
    k.trees({ from: -58, to: -28, count: 70, r: [880, 930], size: [10, 18], color: 0x2a4634, light: 0xffc870, power: 0.07 });
    k.trees({ from: 78, to: 300, count: 110 });
    // 停在河邊的遊船
    for (const [bearing, r] of [[-17, 835], [20, 820], [-48, 840], [64, 838]] as const)
      k.at({ bearing, r, turn: bearing > 0 ? -7 : 7 }, (g) => {
        g.extrude([[-36, 4], [-32, -1], [31, -1], [38, 5]], 12, [0, 0, 0], { color: 0xe8ecf4, light: 0xc8dcff, power: 0.3 });
        g.box([56, 4.6, 10], [-3, 4, 0], { color: 0xc8d4e4, windows: { color: 0xffe0a8, on: 0.95, size: [4, 4.6], power: 1 } });
        g.box([42, 4, 9], [-6, 9, 0], { color: 0xc8d4e4, windows: { color: 0xe0ecff, on: 0.95, size: [4, 4], power: 0.9 } });
        g.string([-34, 15, 0], [32, 15, 0], 14, 0xffe6b0, 1.9);
      });
    k.quay({ from: 45, to: 377, step: 1.7 });
    k.quay({ from: 18.5, to: 44.5, step: 1.5, r: 1520 });
  },
});
