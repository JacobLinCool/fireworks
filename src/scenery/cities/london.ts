import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const STONE: Look = { color: 0xc4a066, light: 0xffab42, power: 0.5 };
const RIB: Look = { color: 0xe0bd80, light: 0xffc062, power: 0.75 };
const SLATE: Look = { color: 0x3c4148, light: 0x8a8f9a, power: 0.1 };
const GOLD: Look = { color: 0xe8c070, light: 0xffd080, power: 1, wash: 'even' };

/** 哥德式小尖塔：方柱加尖錐 */
function pinnacle(g: Pen, [x, y, z]: Vec3, w: number, h: number, look: Look = RIB) {
  g.box([w, h * 0.45, w], [x, y, z], look);
  g.cylinder(w * 0.62, 0, h * 0.55, [x, y + h * 0.45, z], look, 4);
}

/** 伊莉莎白塔（大笨鐘）：直條石飾的塔身、四面鐘、鐘室，最上面兩段斜屋頂 */
function bigBen(g: Pen) {
  g.box([12, 50, 12], [0, 0, 0], STONE);
  g.box([13.4, 6, 13.4], [0, 0, 0], STONE);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (const x of [-6, 6]) s.box([1.7, 62, 1.7], [x, 0, 6], RIB);
      for (const x of [-3.4, -1.15, 1.15, 3.4]) s.box([0.7, 44, 0.8], [x, 6, 6], RIB);
      for (const y of [14, 23, 32, 41, 49]) s.box([12.4, 0.8, 1.2], [0, y, 6], RIB);
      for (let y = 7; y < 48; y += 9) for (const x of [-2.3, 0, 2.3]) s.box([1, 6, 0.3], [x, y, 6.1], { color: 0x3a2a18 });
      // 鐘面
      s.box([10.6, 10.6, 0.8], [0, 50.6, 7], { ...GOLD, power: 0.55 });
      s.in({ at: [0, 55.9, 7.5], lean: 90 }, (d) => {
        d.cylinder(4.9, 4.9, 0.3, [0, 0, 0], { color: 0x2a2620 }, 24);
        d.cylinder(4.3, 4.3, 0.5, [0, 0, 0], { color: 0xffffff, light: 0xfff2cf, power: 1.05, wash: 'even' }, 24);
      });
      s.bar([0, 55.9, 8.2], [0.6, 59.5, 8.2], 0.22, { color: 0x101418 });
      s.bar([0, 55.9, 8.2], [-2.3, 57, 8.2], 0.28, { color: 0x101418 });
      // 鐘室：一排透光的窄拱
      s.arcade(12.6, 7, 0.8, 7, [0, 63.5, 6.2], RIB, { pointed: true, rise: 0.86, open: 0.6 });
      s.box([4.4, 3.4, 0.5], [0, 72.5, 5.3], GOLD);
      pinnacle(s, [-6.6, 62, 6.6], 1.5, 11);
    });
  g.box([13.6, 13, 13.6], [0, 50, 0], STONE);
  g.box([15, 1, 15], [0, 62.6, 0], GOLD);
  g.box([10.5, 7, 10.5], [0, 63.5, 0], { color: 0xc8ffd0, light: 0xbfffc0, power: 0.75, wash: 'even' });
  g.box([13.6, 0.9, 13.6], [0, 70.5, 0], GOLD);
  g.cylinder(9, 4.4, 9.5, [0, 71.4, 0], SLATE, 4);
  g.box([6.2, 0.7, 6.2], [0, 80.6, 0], GOLD);
  g.box([4.6, 3.6, 4.6], [0, 81.2, 0], { color: 0xffe2a0, light: 0xffd890, power: 0.9, wash: 'even' });
  g.box([6, 0.6, 6], [0, 84.8, 0], GOLD);
  g.cylinder(4, 0.5, 9.5, [0, 85.4, 0], SLATE, 4);
  g.cylinder(0.35, 0.15, 5, [0, 94, 0], GOLD, 5);
}

/** 維多利亞塔：方形巨塔，四角有八角小塔與冠狀塔尖 */
function victoriaTower(g: Pen) {
  g.box([20, 80, 20], [0, 0, 0], STONE);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      s.cylinder(2.7, 2.7, 84, [-10, 0, 10], RIB, 8);
      s.cylinder(3.2, 2.4, 4, [-10, 84, 10], RIB, 8);
      s.cylinder(2.5, 0.2, 9, [-10, 88, 10], { ...RIB, power: 0.45 }, 8);
      for (const x of [-3.4, 3.4]) s.box([1, 80, 1.2], [x, 0, 10], RIB);
      for (const y of [22, 36, 50, 72, 79]) s.box([20, 1, 1.4], [0, y, 10], RIB);
      for (const x of [-6.6, 0, 6.6]) {
        s.extrude([[-2, 0], [2, 0], [2, 14], [0, 18], [-2, 14]], 0.4, [x, 52, 10.1], { color: 0x4a3216, light: 0xff9a30, power: 0.25 });
        s.extrude([[-1.8, 0], [1.8, 0], [1.8, 8], [0, 10.5], [-1.8, 8]], 0.4, [x, 24, 10.1], { color: 0x4a3216, light: 0xff9a30, power: 0.25 });
        s.box([3, 9, 0.4], [x, 38, 10.1], { color: 0x4a3216 });
        pinnacle(s, [x + 3.3, 80, 10], 1.1, 7);
      }
    });
  g.cylinder(0.5, 0.3, 26, [0, 80, 0], SLATE, 5);
}

/** 沿河立面的一段：垛柱、兩排尖拱窗、女兒牆上的小尖塔 */
function front(g: Pen, x: number, w: number, h: number, z: number, d = 26) {
  const n = Math.round(w / 6);
  g.box([w, h, d], [x, 0, z - d / 2], { ...STONE, power: 0.4 });
  for (let i = 0; i <= n; i++) pinnacle(g, [x - w / 2 + (i * w) / n, h * 0.02, z + 0.6], 1.3, h * 1.24);
  for (const [y, k] of [[0.05, 0.24], [0.36, 0.3], [0.72, 0.2]] as const)
    for (let i = 0; i < n; i++) g.box([w / n - 2.6, h * k, 0.5], [x - w / 2 + ((i + 0.5) * w) / n, h * y, z + 0.2], { color: 0xffdf9a, light: 0xffc460, power: 0.62, wash: 'even' });
  for (const y of [0.32, 0.68, 0.96]) g.box([w, 0.9, 1.4], [x, h * y, z + 0.3], RIB);
  g.gable(w, h * 0.36, d * 0.8, [x, h, z - d / 2], SLATE);
}

function westminster(g: Pen) {
  g.box([300, 7, 60], [0, -2, 0], { color: 0x8a7a60, light: 0xffa040, power: 0.22 });
  g.in({ at: [0, 5, 18] }, (s) => {
    front(s, -70, 84, 21, 0);
    front(s, 48, 84, 21, 0);
    front(s, -11, 34, 25, 3, 30);
    // 四座凸出的樓塔
    for (const x of [-117, -26, 4, 95]) {
      front(s, x, 12, 33, 5, 22);
      for (const [a, b] of [[-6, 5], [6, 5], [-6, -16], [6, -16]] as const) {
        s.cylinder(1.5, 1.5, 38, [x + a, 0, b], RIB, 8);
        s.cylinder(1.7, 0, 7, [x + a, 38, b], RIB, 8);
      }
    }
    // 後方議事廳的屋頂與通風小塔
    s.box([190, 24, 24], [-12, 0, -40], { ...STONE, power: 0.2 });
    s.gable(190, 12, 26, [-12, 24, -40], SLATE);
    for (const x of [-84, -58, 34, 62]) {
      s.box([5, 40, 5], [x, 0, -40], { ...STONE, power: 0.35 });
      pinnacle(s, [x, 40, -40], 4.4, 17, { ...STONE, power: 0.4 });
    }
  });
  // 中央塔：八角尖塔
  g.in({ at: [-10, 0, -22], scale: 1.3 }, (s) => {
    s.cylinder(9, 9, 46, [0, 0, 0], STONE, 8);
    s.cylinder(7, 6, 16, [0, 46, 0], RIB, 8);
    for (let i = 0; i < 8; i++) pinnacle(s, [Math.cos(i * 0.785 + 0.39) * 8.2, 44, Math.sin(i * 0.785 + 0.39) * 8.2], 1.4, 14);
    s.cylinder(5.4, 0.3, 30, [0, 62, 0], { ...STONE, power: 0.4 }, 8);
  });
  g.in({ at: [-108, 0, -14], scale: 1.5 }, victoriaTower);
  g.in({ at: [126, 0, 6], scale: 1.85 }, bigBen);
}

/** 倫敦眼：細幅條的大輪，A 字支架只在一側 */
function londonEye(g: Pen) {
  const steel: Look = { color: 0xe8e8f4, light: 0xc878ff, power: 0.7, wash: 'even' };
  const r = 100;
  const hub: Vec3 = [0, r + 12, 0];
  const rim = (a: number, k: number, z = 0): Vec3 => [Math.cos(a) * r * k, hub[1] + Math.sin(a) * r * k, z];
  const n = 64;
  for (const [k, z] of [[1, 3], [1, -3], [0.95, 0]] as const) g.tube(Array.from({ length: n }, (_, i) => rim((i / n) * Math.PI * 2, k, z)), 0.9, steel, { closed: true });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.bar(rim(a, 0.95), rim(a + 0.049, 1, 3), 0.5, steel, 3);
    if (i % 2) g.bar([0, hub[1], 7], rim(a, 0.95), 0.35, { ...steel, power: 0.35 }, 3);
  }
  for (let i = 0; i < 32; i++) {
    const p = rim((i / 32) * Math.PI * 2, 1.06);
    g.mesh(new THREE.SphereGeometry(4, 8, 6).scale(1.2, 0.9, 1), { color: 0xffffff, light: 0xe8d8ff, power: 0.9, wash: 'even' }, p);
  }
  g.lamps(Array.from({ length: 80 }, (_, i) => rim((i / 80) * Math.PI * 2, 1)), 0xff4fb8, 4.5);
  g.in({ at: [0, hub[1], 0], lean: 90 }, (s) => s.cylinder(4, 4, 26, [0, -14, 0], steel, 10));
  for (const x of [-46, 46]) g.bar([x, 0, -48], [0, hub[1], -10], 2.6, { ...steel, light: 0xffffff }, 8);
  g.box([110, 9, 26], [0, 0, 0], { color: 0x8a90a0, light: 0xb060ff, power: 0.4, windows: { on: 0.7 } });
}

/** 塔橋：兩座哥德塔、上方走道、兩側斜垂的懸索，橋身是藍白色 */
function towerBridge(g: Pen) {
  const stone: Look = { color: 0xc9bda2, light: 0xffdca0, power: 0.55 };
  const trim: Look = { color: 0xefe6d0, light: 0xffeac0, power: 0.75 };
  const blue: Look = { color: 0x6fb4e8, light: 0x58b4ff, power: 0.75, wash: 'even' };
  const roof: Look = { color: 0x4a5870, light: 0x9ab0d8, power: 0.2 };
  for (const x of [-38, 38])
    g.in({ at: [x, 0, 0] }, (s) => {
      s.box([26, 10, 42], [0, -2, 0], { color: 0x8a8578, light: 0xffd090, power: 0.4 });
      s.arcade(18, 48, 20, 1, [0, 8, 0], stone, { open: 0.5, rise: 0.36, pointed: true });
      s.in({ turn: 90 }, (e) => {
        e.box([14, 24, 18.4], [0, 32, 0], stone);
        for (const z of [-9.3, 9.3]) for (const y of [34, 44]) for (const a of [-4, 0, 4]) e.box([2, 6, 0.4], [a, y, z], { color: 0xffc870, light: 0xffb850, power: 0.8, wash: 'even' });
      });
      for (const y of [28, 41, 54.5]) s.box([19.4, 1.2, 21.4], [0, y, 0], trim);
      for (const y of [31, 44]) for (const a of [-5, -1.7, 1.7, 5]) for (const z of [-10.2, 10.2]) s.box([1.9, 7, 0.4], [a, y, z], { color: 0xffc870, light: 0xffb850, power: 0.8, wash: 'even' });
      for (const a of [-9, 9]) for (const z of [-10, 10]) {
        s.cylinder(2.3, 2.3, 53, [a, 8, z], trim, 8);
        s.cylinder(2.6, 0, 11, [a, 61, z], roof, 8);
      }
      s.cylinder(12.5, 2.6, 17, [0, 56, 0], roof, 4);
      for (const z of [-9, 9]) s.extrude([[-3.4, 0], [3.4, 0], [3.4, 7], [0, 12], [-3.4, 7]], 3, [0, 56, z], stone);
      s.cylinder(1.6, 0, 8, [0, 73, 0], GOLD, 6);
    });
  // 上方兩條走道
  for (const z of [-6, 6]) {
    g.truss([[-29, 45, z], [29, 45, z]], [[-29, 51, z], [29, 51, z]], 12, 0.7, blue);
    g.box([58, 1, 4], [0, 44.6, z], blue);
    g.box([58, 1.2, 4.6], [0, 51, z], { ...trim, power: 0.9 });
  }
  for (const s of [-1, 1]) {
    g.box([31, 1.8, 13], [s * 14, 15.5, 0], blue);
    // 側跨的懸索由塔往外垂，再升到岸上的小塔
    for (const z of [-7.5, 7.5]) {
      const pts = Array.from({ length: 13 }, (_, i): Vec3 => {
        const t = i / 12;
        return [s * (48 + t * 66), 17.5 + (t < 0.68 ? 30 * (1 - t / 0.68) ** 1.8 : 9 * ((t - 0.68) / 0.32) ** 1.6), z];
      });
      const top = pts.map(([x, y, q], i): Vec3 => [x, y + 3.6 * Math.sin((i / 12) * Math.PI) + 1, q]);
      for (let i = 0; i < 12; i++) {
        g.truss([pts[i]!, pts[i + 1]!], [top[i]!, top[i + 1]!], 1, 0.75, blue);
        g.bar(pts[i]!, [pts[i]![0], 16, z], 0.4, { ...trim, power: 0.8 }, 3);
      }
      g.lamps(top, 0xbfe4ff, 2.6);
    }
    g.box([80, 2.2, 15], [s * 87, 14, 0], blue);
    g.in({ at: [s * 118, 0, 0] }, (e) => {
      e.arcade(10, 34, 18, 1, [0, 0, 0], stone, { open: 0.5, rise: 0.7, pointed: true });
      for (const a of [-5, 5]) for (const z of [-9, 9]) pinnacle(e, [a, 30, z], 2.6, 12, trim);
      e.cylinder(6, 1, 7, [0, 34, 0], roof, 4);
    });
  }
}

/** 聖保羅座堂：柱廊鼓座上的大圓頂，西面有一對鐘塔 */
function stPauls(g: Pen) {
  const stone: Look = { color: 0xb8ad98, light: 0xffdcae, power: 0.3 };
  const lead: Look = { color: 0x8f9cae, light: 0xbfd4f4, power: 0.42 };
  const bright: Look = { color: 0xe0d6c0, light: 0xffe2b8, power: 0.62 };
  g.box([36, 30, 130], [0, 0, -50], stone);
  g.box([78, 30, 34], [0, 0, -62], stone);
  // 兩層壁柱與拱窗
  for (const s of [-1, 1]) {
    for (let z = 8; z > -112; z -= 9.5) if (z > -42 || z < -80) for (const y of [1, 16]) {
      g.box([1.4, 13, 1.8], [s * 18.3, y, z], bright);
      g.box([0.6, 8, 3], [s * 18.1, y + 2, z - 4.7], { color: 0x4a3c2a, light: 0xffb050, power: 0.3 });
    }
    for (let i = 0; i < 5; i++) for (const y of [1, 16]) g.box([0.8, 12, 1.4], [s * 39.2, y, -77 + i * 7.5], bright);
    for (let i = 0; i < 4; i++) for (const y of [1, 16]) g.box([1.4, 13, 0.8], [s * (21 + i * 5.8), y, -44.8], bright);
  }
  for (const y of [14.4, 29]) {
    g.box([38, 1.4, 131], [0, y, -50], bright);
    g.box([80, 1.4, 36], [0, y, -62], bright);
  }
  g.in({ at: [0, 0, 16] }, (s) => {
    s.box([54, 28, 10], [0, 0, -2], stone);
    // 上下兩層的門廊，每層都是成對圓柱
    s.box([34, 1.4, 8], [0, 14, 5], bright);
    s.box([30, 1.4, 8], [0, 27, 5], bright);
    for (const x of [-15, -12.6, -9, -6.6, -3, 3, 6.6, 9, 12.6, 15]) s.cylinder(0.95, 0.85, 14, [x, 0, 7], bright, 8);
    for (const x of [-10, -7.8, -2.6, 2.6, 7.8, 10]) s.cylinder(0.85, 0.75, 12, [x, 15, 7], bright, 8);
    s.extrude([[-15.5, 0], [15.5, 0], [0, 7.5]], 8, [0, 28.4, 5], bright);
    for (const x of [-22, 22]) {
      s.box([12, 40, 12], [x, 0, 0], stone);
      s.box([13.4, 1.3, 13.4], [x, 28, 0], bright);
      s.cylinder(5.4, 5, 11, [x, 40, 0], stone, 12);
      for (let i = 0; i < 8; i++) s.cylinder(0.8, 0.8, 11, [x + Math.cos(i * 0.785) * 6, 40, Math.sin(i * 0.785) * 6], bright, 5);
      s.lathe([[6.4, 0], [6.2, 1.5], [4, 3], [3.6, 8], [4.2, 9], [2.6, 13], [1, 16], [0.2, 20]], [x, 51, 0], { ...stone, power: 0.6 }, 12);
      s.lamps([[x, 72.5, 0]], 0xffd080, 2.5);
    }
  });
  g.in({ at: [0, 0, -62] }, (s) => {
    s.cylinder(21, 21, 16, [0, 28, 0], stone, 24);
    s.cylinder(16, 16, 17, [0, 44, 0], { ...stone, power: 0.7 }, 24);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      s.cylinder(1, 0.9, 14, [Math.cos(a) * 20, 44, Math.sin(a) * 20], bright, 6);
    }
    s.cylinder(21.6, 21.6, 1.8, [0, 58, 0], bright, 32);
    s.cylinder(17, 17, 7, [0, 59.8, 0], stone, 32);
    s.lathe([[17.4, 0], [16.9, 5], [15.2, 11], [12, 17], [7.6, 21.5], [3.4, 23.6]], [0, 66.8, 0], lead, 32);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      s.tube(([[17.6, 0], [17.1, 5], [15.4, 11], [12.1, 17], [7.7, 21.8]] as const).map(([r, y]): Vec3 => [Math.cos(a) * r, 66.8 + y, Math.sin(a) * r]), 0.35, { ...lead, power: 0.7 }, { sides: 3 });
    }
    s.lathe([[4.6, 0], [4.6, 1.4], [3, 2], [3, 10], [3.8, 11], [2.4, 14], [1, 15.4], [0.8, 17]], [0, 90, 0], { ...stone, light: 0xffd890, power: 0.9 }, 12);
    s.ball(1.4, [0, 108, 0], GOLD, 8);
    s.box([0.7, 5.5, 0.7], [0, 109, 0], GOLD);
    s.box([3.2, 0.7, 0.7], [0, 112, 0], GOLD);
  });
}

/** 碎片大廈：八面傾斜的玻璃，頂端裂開不相接 */
function shard(g: Pen) {
  const glass: Look = { color: 0x7090b8, light: 0x8fc4ff, power: 0.22, wash: 'down', windows: { color: 0xeaf2ff, on: 0.5, size: [4.5, 4.4], power: 0.45 } };
  const pane = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...c, ...b, ...d], 3));
    g.mesh(geo, glass);
  };
  const base: [number, number][] = [[-18, 30], [16, 31], [31, 17], [31, -16], [16, -30], [-17, -30], [-31, -17], [-31, 16]];
  const top = [300, 286, 306, 278, 300, 290, 308, 282];
  base.forEach(([x, z], i) => {
    const [p, q] = base[(i + 1) % 8]!;
    const [h, k] = [top[i]!, 4.2];
    const c: Vec3 = [x / 7 + (x > 0 ? k : -k) * 0.4, h, z / 7];
    const d: Vec3 = [p / 7 + (p > 0 ? k : -k) * 0.4, h - 9, q / 7];
    pane([x, 0, z], [p, 0, q], c, d);
    g.bar([x, 0, z], c, 0.7, { color: 0xbfd8f4, light: 0xbfe0ff, power: 0.7, wash: 'even' }, 3);
  });
  g.cylinder(7, 1.5, 52, [0, 246, 0], { color: 0xffffff, light: 0xdcecff, power: 0.8, wash: 'even' }, 8);
  g.lamps([[0, 312, 0]], 0xff3b2a, 6, true);
}

/** 金融城的子彈形大樓，斜紋環繞 */
function gherkin(g: Pen) {
  const r = (t: number) => 27 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / (t < 0.35 ? 0.95 : 0.655)) ** 2));
  const at = (a: number, t: number, k = 1): Vec3 => [Math.cos(a) * r(t) * k, t * 178, Math.sin(a) * r(t) * k];
  g.lathe(Array.from({ length: 17 }, (_, i) => [r(i / 16), (i / 16) * 178] as const), [0, 0, 0], { color: 0x3a5a6a, light: 0x60b0c0, power: 0.16, windows: { color: 0xe8fff0, on: 0.4, power: 0.5 } }, 24);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.tube(Array.from({ length: 13 }, (_, k) => at((i / 9) * Math.PI * 2 + s * k * 0.17, k / 12.4, 1.02)), 0.7, { color: 0xcfe8ec, light: 0xbff0ff, power: 0.45, wash: 'even' }, { sides: 3 });
}

export default city({
  sky: { horizon: 0x2b3a66 },
  echo: 'skyline',
  build(k) {
    const land = { color: 0x2b3038 };
    k.land({ from: 55.5, to: 394.5, ...land });
    k.land({ from: 32, to: 58, r: 1420, ...land }); // 塔橋後方的下游河岸
    k.at({ bearing: -1, r: 955, y: 4, scale: 1.28 }, westminster);
    k.at({ bearing: 22.5, r: 985, y: 5, turn: -10 }, londonEye);
    k.at({ bearing: 45, r: 960, turn: -4, scale: 1.6 }, towerBridge);
    k.at({ bearing: -23, r: 1000, y: 6, turn: 22, scale: 1.75 }, stPauls);
    k.at({ bearing: -38, r: 1040, y: 5 }, shard);
    k.at({ bearing: -52, r: 1120, y: 5 }, gherkin);
    // 金融城的玻璃高樓
    k.blocks({ from: -74, to: -45, count: 22, r: [1080, 1300], height: [90, 235], width: [30, 48], bias: 1.1, clear: [[-54.5, -49.5]], colors: [0x4c6078, 0x3e5068, 0x5a6c80], windows: { color: 0xe6f0ff, on: 0.5, size: [5, 4.4], power: 0.6 }, beacon: true });
    k.blocks({ from: 33, to: 57, count: 18, r: [1450, 1600], height: [30, 150], bias: 1.4, windows: { color: 0xe6f0ff, on: 0.45 }, beacon: true });
    // 磚造排屋：樓高差不多，灰黑斜屋頂
    const brick = { colors: [0x7a5546, 0x8c6a52, 0xa08c74, 0x5e463e], roof: 'gable' as const, roofColor: 0x2c3038, windows: { color: 0xffd08a, on: 0.42, size: [5.5, 6.5] as const, power: 0.75 }, light: 0xffa860, power: 0.09 };
    k.blocks({ from: -100, to: 31.5, count: 99, r: [890, 1010], height: [18, 36], width: [22, 40], clear: [[-13.5, 11.5], [17, 28], [-30, -17], [-40.5, -35.5]], ...brick });
    k.blocks({ from: -60, to: 34, count: 40, r: [1110, 1290], height: [22, 62], width: [28, 48], clear: [[-32, -15], [-54, -49]], ...brick });
    k.blocks({ from: 59.5, to: 100, count: 38, height: [18, 60], ...brick });
    k.blocks({ from: 100, to: 260, count: 80, height: [16, 42], ...brick });
    k.blocks({ from: -100, to: 100, count: 110, r: [1330, 1700], height: [26, 74], width: [34, 60], clear: [[31, 59]], ...brick });
    k.trees({ from: -34, to: -13, count: 24, r: [880, 900], size: [10, 15] });
    k.trees({ from: 11, to: 32, count: 26, r: [882, 900], size: [12, 18], clear: [[17, 28]] });
    k.trees({ from: 57, to: 330, count: 110, r: undefined });
    k.quay({ from: 56, to: 393, color: 0xffd9a0 });
  },
});
