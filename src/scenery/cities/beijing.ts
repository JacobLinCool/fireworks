import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
const MARBLE: Look = { color: 0xe8e4da, light: 0xffe6c0, power: 0.36, wash: 'up' };
const RAIL: Look = { color: 0xf4f0e6, light: 0xfff0d4, power: 0.55, wash: 'even' };
const GILT: Look = { color: 0xffd060, light: 0xffc040, power: 1, wash: 'even' };
const RED: Look = { color: 0xa8281c, light: 0xff6a40, power: 0.5, wash: 'even' };
const YELLOW: Look = { color: 0xe0a030, light: 0xffb038, power: 0.5, wash: 'even' };

const circle = (r: number, y: number, a: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];

/** 一圈圈輪廓往上接成的塔身，每圈的點數要一樣 */
function loft(g: Pen, rings: Vec3[][], look: Look) {
  const pos: number[] = [];
  for (let j = 1; j < rings.length; j++)
    rings[j]!.forEach((c, i, top) => {
      const low = rings[j - 1]!;
      const k = (i + 1) % top.length;
      pos.push(...low[i]!, ...low[k]!, ...c, ...c, ...low[k]!, ...top[k]!);
    });
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 祈年殿：三層漢白玉圓臺，上面是三重藍琉璃瓦圓頂的木造大殿 */
function prayerHall(g: Pen) {
  // 石臺：每層都有欄杆與望柱，正面是臺階
  [[166, 13], [143, 13], [121, 13]].forEach(([r, h], i) => {
    const y = i * 13;
    g.lathe([[r!, 0], [r!, h! * 0.7], [r! + 2.5, h! * 0.78], [r! + 2.5, h!], [0, h!]], [0, y, 0], MARBLE, 48);
    const top = y + h!;
    const n = 72 - i * 8;
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      const p = circle(r!, top, a);
      if (p[2] > 0 && Math.abs(p[0]) < 25) continue;
      const q = circle(r!, top, a + (Math.PI * 2) / n);
      g.cylinder(1.3, 1.1, 8.5, p, RAIL, 4);
      g.bar([p[0], top + 5.6, p[2]], [q[0], top + 5.6, q[2]], 0.8, RAIL);
      g.bar([p[0], top + 2.4, p[2]], [q[0], top + 2.4, q[2]], 1.4, { ...RAIL, power: 0.34 });
    }
    for (let k = 0; k < 7; k++) g.box([44, 13 - k * 1.86, 3.6], [0, y, r! + 1.8 + k * 3.6], { ...MARBLE, power: k % 2 ? 0.14 : 0.27, wash: 'even' });
    g.in({ at: [0, y + 6.8, r! + 13], lean: 27.5 }, (s) => s.box([12, 1.2, 28], [0, 0, 0], { ...RAIL, power: 0.38 })); // 中間的雕龍御道
    for (const x of [-23, 23]) g.bar([x, y + 17, r!], [x, y + 4, r! + 26], 1.6, RAIL);
  });

  g.in({ at: [0, 39, 0] }, (hall) => {
    const roof: Look = { color: 0x1c5e96, light: 0x1c8ae0, power: 0.3, wash: 'even' };
    const rib: Look = { color: 0x4a9cc8, light: 0x50b4f0, power: 0.34, wash: 'even' };
    const paint: Look = { color: 0x2f8f8a, light: 0x58e0c0, power: 0.4, wash: 'even' };
    /** 一重屋簷：往內凹的圓形斜面、瓦壟、簷口金邊，與簷下彩繪斗拱 */
    const tier = (y: number, out: number, inn: number, h: number) => {
      const curve = Array.from({ length: 7 }, (_, i): Point => { const t = i / 6; return [out + (inn - out) * t, y + h * t ** 1.55]; });
      hall.lathe(curve, [0, 0, 0], roof, 48);
      for (let k = 0; k < 56; k++) {
        const a = (k / 56) * Math.PI * 2;
        for (const [i, j] of [[0, 3], [3, 6]] as const) hall.bar(circle(curve[i]![0], curve[i]![1] + 0.4, a), circle(curve[j]![0], curve[j]![1] + 0.4, a), 0.62, rib, 3);
      }
      hall.lathe([[out - 1, y - 1.8], [out + 0.4, y - 1.4], [out + 0.4, y + 0.5], [out - 1, y + 0.7]], [0, 0, 0], { ...GILT, power: 0.6 }, 56);
      hall.lathe([[inn + 1, y - 9], [out - 9, y - 4], [out - 1, y - 2.4]], [0, 0, 0], { color: 0x2f7a70, light: 0x7affc8, power: 0.34, wash: 'even' }, 56);
    };
    /** 簷下的一圈牆：彩繪與金色斗拱 */
    const drum = (r: number, y: number, h: number) => {
      hall.lathe([[r, y], [r, y + h]], [0, 0, 0], paint, 48);
      for (const t of [0.12, 0.62]) hall.lathe([[r + 0.6, y + h * t], [r + 0.6, y + h * t + 1.6]], [0, 0, 0], GILT, 48);
      for (let k = 0; k < 36; k++) hall.box([1.9, h * 0.42, 1.5], circle(r + 0.8, y + h * 0.18, (k / 36) * Math.PI * 2), k % 2 ? GILT : { color: 0x2038a0, light: 0x4a70ff, power: 0.7, wash: 'even' });
    };
    // 最下層：紅柱與金色格扇門
    hall.cylinder(74, 74, 3, [0, 0, 0], RAIL, 40);
    loft(hall, [3, 20].map((y) => Array.from({ length: 36 }, (_, i) => circle(63, y, (i / 36) * Math.PI * 2))), { color: 0x8a2a1c, light: 0xff8a40, power: 0.5, wash: 'even', windows: { color: 0xffc860, on: 1, size: [3.6, 8], power: 0.75 } });
    for (let k = 0; k < 24; k++) hall.cylinder(2.1, 2.1, 20, circle(67, 3, ((k + 0.5) / 24) * Math.PI * 2), { color: 0xc03020, light: 0xff5a38, power: 0.75, wash: 'even' }, 8);
    drum(67, 21, 8);
    tier(33, 91, 60, 21);
    drum(59, 52, 13);
    tier(69, 76, 47, 19);
    drum(46, 87, 13);
    tier(104, 60, 5, 46);
    hall.lathe([[6.5, 148], [7.5, 151], [4.5, 153], [4, 156], [7, 160], [7.6, 164], [5.5, 169], [2.5, 172], [2.2, 174], [0, 176]], [0, 0, 0], { ...GILT, power: 1.25 }, 16);
    // 正面簷下直掛的匾額，藍底金框
    hall.in({ at: [0, 84, 50], lean: 10 }, (s) => {
      s.box([11, 19, 1], [0, 0, 0], GILT);
      s.box([8, 16, 1], [0, 1.5, 0.6], { color: 0x1c2f9a, light: 0x3050ff, power: 0.6, wash: 'even' });
    });
  });
  // 兩側的配殿：紅柱、藍瓦
  for (const s of [-1, 1]) {
    g.box([60, 13, 12], [s * 206, 2, 60], { ...RED, power: 0.22, windows: { color: 0xffc060, on: 1, size: [5, 13], power: 0.35 } });
    for (let i = 0; i <= 8; i++) g.box([1.2, 13, 1.2], [s * 206 - 30 + i * 7.5, 2, 67], RED);
    g.box([66, 2, 20], [s * 206, 0, 60], MARBLE);
    g.eaves(70, 10, 24, [s * 206, 15, 60], { color: 0x1c5e96, light: 0x1c8ae0, power: 0.26, wash: 'even' }, { ridge: 0.8, lift: 1.4 });
  }
}

/** 紫禁城角樓：城牆轉角上，三重簷、十字屋脊、層層疊疊的黃琉璃瓦屋頂 */
function cornerTower(g: Pen) {
  const brick: Look = { color: 0x7c7468, light: 0xffc080, power: 0.24 };
  g.cylinder(138, 133, 44, [0, 0, -80], brick, 4);
  for (const y of [7, 14, 21, 28, 35]) g.cylinder(138.6 - (y * 5) / 44, 138.6 - (y * 5) / 44, 0.8, [0, y, -80], { ...brick, power: 0.09, wash: 'even' }, 4); // 磚牆的橫縫
  g.box([196, 3, 196], [0, 44, -80], { ...brick, power: 0.32, wash: 'even' });
  for (let i = 0; i < 20; i++) for (const turn of [0, 90, -90]) g.in({ at: [0, 0, -80], turn }, (f) => f.box([6, 7, 3], [-93 + i * 9.8, 47, 96], brick));
  g.in({ at: [0, 47, -40], scale: 1.32 }, (t) => {
    t.box([84, 9, 84], [0, 0, 0], { color: 0xe8e0d0, light: 0xffecc8, power: 0.42, wash: 'even' });
    const wall: Look = { color: 0xb03020, light: 0xff7040, power: 0.6, wash: 'even', windows: { color: 0xffc870, on: 1, size: [5, 9], power: 0.6 } };
    const beam: Look = { color: 0x2c7a78, light: 0x60e0c8, power: 0.42, wash: 'even' };
    /** 十字形平面：兩個長方形交叉，牆、額枋與屋簷都畫兩次 */
    const cross = (y: number, h: number, w: number, d: number, eave: number, rise: number, ridge: number) => {
      for (const turn of [0, 90]) t.in({ turn }, (c) => {
        c.box([w, h, d], [0, y, 0], wall);
        c.box([w + 1.5, h * 0.24, d + 1.5], [0, y + h * 0.76, 0], beam);
        for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) c.cylinder(1.1, 1.1, h, [(i / 6 - 0.5) * w, y, s * (d / 2 + 0.6)], { color: 0xd03a26, light: 0xff6a40, power: 0.8, wash: 'even' }, 6);
        c.eaves(w + eave, rise, d + eave, [0, y + h, 0], YELLOW, { ridge, lift: 5, curve: 1.4 });
        c.box([(w + eave) * ridge, 1.6, 1.6], [0, y + h + rise - 0.4, 0], GILT);
      });
    };
    cross(9, 21, 68, 44, 22, 13, 0.62);
    cross(39, 11, 54, 34, 18, 12, 0.6);
    cross(59, 9, 38, 24, 16, 8, 0.7);
    // 最上面是十字歇山頂，四面都看得到山花
    for (const turn of [0, 90]) t.in({ turn }, (c) => {
      c.gable(42, 17, 24, [0, 74, 0], YELLOW);
      c.box([44, 1.8, 1.8], [0, 90, 0], GILT);
      for (const s of [-1, 1]) {
        c.in({ at: [s * 21.3, 75.5, 0], turn: 90 }, (f) => f.extrude([[-8, 0], [8, 0], [0, 12.5]], 0.5, [0, 0, 0], { color: 0xc03a24, light: 0xffa040, power: 0.7, wash: 'even' }));
        c.cylinder(1.6, 0.5, 6, [s * 21, 90, 0], GILT, 5);
      }
    });
    t.lathe([[3, 89], [4, 94], [2, 98], [3.6, 102], [2.4, 106], [0, 110]], [0, 0, 0], { ...GILT, power: 1.2 }, 10);
  });
}

/** 中國尊：上下寬、腰身細，外形像古代的酒器 */
function zun(g: Pen) {
  const h = 372;
  const w = (t: number) => 34 - 11.5 * Math.sin(Math.min(1, t / 1.28) * Math.PI) ** 1.2 + 1.5 * t ** 6;
  const ring = (t: number): Vec3[] => {
    const r = w(t);
    const c = r * 0.34;
    return [[-r + c, t * h, r], [r - c, t * h, r], [r - c * 0.3, t * h, r - c * 0.3], [r, t * h, r - c], [r, t * h, -r + c], [r - c * 0.3, t * h, -r + c * 0.3], [r - c, t * h, -r], [-r + c, t * h, -r], [-r + c * 0.3, t * h, -r + c * 0.3], [-r, t * h, -r + c], [-r, t * h, r - c], [-r + c * 0.3, t * h, r - c * 0.3]];
  };
  loft(g, Array.from({ length: 19 }, (_, i) => ring(i / 18)), { color: 0x6a88a8, light: 0x8ab8ff, power: 0.2, wash: 'down', windows: { color: 0xe8f0ff, on: 0.45, size: [2.8, 4.2], power: 0.5 } });
  const strip: Look = { color: 0xffffff, light: 0xffd890, power: 0.9, wash: 'even' };
  for (let k = 0; k < 12; k += 1) if (k % 3 !== 2) g.tube(Array.from({ length: 13 }, (_, i) => ring(i / 12)[k]!), 0.8, { ...strip, power: 0.6 });
  g.tube([...ring(1), ring(1)[0]!], 1.8, { ...strip, power: 1.4 });
  g.lamps([[-20, h + 5, 0], [20, h + 5, 0]], 0xff3b2a, 7, true);
}

/** 央視總部大樓：兩座斜塔在頂端與底部轉折相連成環 */
function loopTower(g: Pen) {
  const skin: Look = { color: 0x5a6880, light: 0x90b0e0, power: 0.22, wash: 'even', windows: { color: 0xdce8ff, on: 0.35, size: [4, 4.4], power: 0.5 } };
  const brace: Look = { color: 0xd0dcf0, light: 0xc0d8ff, power: 0.5, wash: 'even' };
  const slab = (a: Vec3[], b: Vec3[]) => {
    loft(g, [a, b], skin);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mix = (p: Vec3, q: Vec3, t: number): Vec3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      for (let k = 0; k < 4; k++) {
        g.bar(mix(a[i]!, b[i]!, k / 4), mix(a[j]!, b[j]!, (k + 1) / 4), 0.6, brace, 3);
        g.bar(mix(a[j]!, b[j]!, k / 4), mix(a[i]!, b[i]!, (k + 1) / 4), 0.6, brace, 3);
      }
    }
  };
  const quad = (x: number, z: number, w: number, d: number, y: number): Vec3[] => [[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]];
  slab(quad(-38, -20, 21, 21, 0), quad(-26, -8, 18, 18, 150));
  slab(quad(40, 22, 21, 21, 0), quad(28, 12, 18, 18, 134));
  // 頂端懸空的 L 形量體
  loft(g, [quad(1, 12, 46, 19, 136), quad(1, 12, 46, 19, 172)], skin);
  loft(g, [quad(-26, -8, 19, 24, 146), quad(-26, -8, 19, 24, 182)], skin);
  g.box([92, 1.6, 38], [1, 172, 12], brace);
  g.box([120, 26, 60], [0, 0, 0], skin);
}

/** 北京的胡同：灰牆灰瓦的四合院，院裡透出黃光 */
function hutong(k: Kit, from: number, to: number, r: number, clear: Point[]) {
  for (let b = from; b < to; ) {
    const w = 30 + k.random() * 26;
    const step = (w + 8) / r / RAD;
    const bearing = b + step / 2;
    b += step;
    if (clear.some(([x, y]) => bearing + step / 2 > x && bearing - step / 2 < y)) continue;
    const red = k.random() < 0.28;
    k.at({ bearing, r, y: 5, turn: k.random() * 8 - 4 }, (g) => {
      const h = 10 + k.random() * 6;
      g.box([w, h, 16], [0, 0, 0], { color: red ? 0x9a2c20 : 0x6c6864, light: 0xffa860, power: red ? 0.4 : 0.2, windows: { color: 0xffc070, on: 0.7, size: [5, 7], power: 0.8 } });
      const tile: Look = { color: red ? 0xc89038 : 0x5a606a, light: red ? 0xffb040 : 0xb0c0d8, power: red ? 0.35 : 0.1, wash: 'even' };
      // 臨水的紅牆小殿才做翹角屋頂，其餘用一般雙斜
      if (red && r < 910 && Math.abs(bearing) < 56) g.eaves(w + 7, 9, 24, [0, h, 0], tile, { ridge: 0.86, lift: 1.6 });
      else g.gable(w + 6, 8, 22, [0, h, 0], tile);
      if (red) g.string([-w * 0.4, h - 2, 9], [w * 0.4, h - 2, 9], 5, 0xff4a30, 3);
    });
  }
}

/** 長城：沿著遠山稜線的城牆與敵樓。山的最高處就在 r + depth，牆蓋在那裡 */
function greatWall(k: Kit, ridge: Point[], r: number) {
  const height = (b: number) => {
    const i = Math.max(1, ridge.findIndex((p) => p[0] >= b - 1e-6));
    const [p, q] = [ridge[i - 1]!, ridge[i] ?? ridge.at(-1)!];
    return p[1] + (q[1] - p[1]) * ((b - p[0]) / (q[0] - p[0]));
  };
  const spot = (b: number, y: number, d = 0): Vec3 => [Math.sin(b * RAD) * (r + d), y, -Math.cos(b * RAD) * (r + d)];
  const [from, to] = [ridge[0]![0], ridge.at(-1)![0]];
  const wall: Look = { color: 0x9a8868, light: 0xffae58, power: 0.4, wash: 'even' };
  const step = 1 / 2;
  for (let b = from; b < to - 0.01; b += step) {
    const c = Math.min(to, b + step);
    const [y0, y1] = [height(b), height(c)];
    const look = { ...wall, power: 0.26 + 0.2 * Math.sin(b * 2.1) ** 2 };
    loft(k, [[spot(b, y0 - 9, -7), spot(c, y1 - 9, -7), spot(c, y1 - 9, 7), spot(b, y0 - 9, 7)], [spot(b, y0 + 7, -6), spot(c, y1 + 7, -6), spot(c, y1 + 7, 6), spot(b, y0 + 7, 6)]], look);
    // 牆頂的垛口
    const m = (b + c) / 2;
    k.at({ bearing: m, r: r - 6, y: height(m) + 6 }, (g) => g.box([7, 6, 2], [0, 0, 0], look));
  }
  for (const [i, [b, y]] of ridge.entries())
    if (i % 3 === 1) k.at({ bearing: b, r: r - 2, y: y - 6, scale: 0.8 }, (g) => {
      g.cylinder(26, 23, 44, [0, 0, 0], { ...wall, power: 0.6, wash: 'up' }, 4);
      for (const x of [-9, 0, 9]) g.box([4, 8, 1], [x, 26, 18], { color: 0x50301c, light: 0xffd070, power: 1.3, wash: 'even' });
      for (const x of [-14, -5, 5, 14]) g.box([5, 6, 36], [x, 44, 0], wall);
      g.lamps([[0, 52, 0]], 0xffb060, 5);
    });
}

export default city({
  sky: { horizon: 0x2c3a68 },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x2f3240 });
    // 燕山與長城：兩側的山脊起伏不定，越往中央越低，祈年殿背後留給夜空
    for (const side of [-1, 1]) {
      const ridge = Array.from({ length: 34 }, (_, i): Point => {
        const b = 17 + i * 2.6;
        const envelope = Math.min(1, i / 9) ** 0.8 * Math.min(1, (33.6 - i) / 5);
        return [side * b, 24 + envelope * (225 + 62 * Math.sin(i * 0.72 + side) + 34 * Math.sin(i * 1.9 + side * 2) + 26 * (k.random() - 0.5))];
      });
      if (side < 0) ridge.reverse();
      k.hills({ r: 1330, depth: 380, ridge, rough: 0, color: 0x5a7898, lights: 24 });
      greatWall(k, ridge, 1706);
    }
    k.hills({ r: 2300, height: 200, seed: 31, color: 0x25325c });

    k.at({ bearing: 0, r: 1110, y: 5, scale: 1.36 }, prayerHall);
    k.at({ bearing: -32, r: 960, y: 5, turn: 38, scale: 1.18 }, cornerTower);
    k.at({ bearing: 34, r: 1075, y: 5 }, zun);
    k.at({ bearing: 27, r: 1010, y: 5, turn: 24 }, loopTower);

    const clear: Point[] = [[-15.5, 15.5], [-46, -20], [22, 38]];
    hutong(k, -98, 98, 905, clear);
    hutong(k, -98, 98, 950, clear);
    hutong(k, -70, 70, 996, clear);
    hutong(k, 98, 262, 1150, []);
    // 國貿一帶的商業大樓，只在東側
    k.blocks({ from: 38, to: 60, count: 18, r: [1060, 1200], height: [70, 190], width: [30, 46], bias: 1.2, beacon: true });
    k.blocks({ from: 19, to: 40, count: 14, r: [1160, 1260], height: [60, 170], width: [30, 44], bias: 1.2, clear: [[31.5, 36.5]], beacon: true });
    k.blocks({ from: 100, to: 260, count: 44, r: [1220, 1400], height: [30, 90] });
    k.trees({ from: -19, to: 20, count: 80, size: [14, 24], kind: 'pine', color: 0x1f4034, clear: [[-12, 12]], light: 0x80c090, power: 0.08 });
    k.trees({ from: -98, to: 262, count: 64, clear: [[-42, 13]] });
    k.quay({ step: 1.6, color: 0xffc070 });
  },
});
