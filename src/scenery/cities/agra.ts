import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
/** 月光下的白色大理石：受光面偏冷白，凹處偏灰 */
const MARBLE: Look = { color: 0xf6f3ee, light: 0xe8ecff, power: 0.36, wash: 'up' };
const BRIGHT: Look = { color: 0xffffff, light: 0xf0f2ff, power: 0.42, wash: 'even' };
const NICHE: Look = { color: 0xa8a8bc, light: 0xa8b4e8, power: 0.1, wash: 'even' };
const INLAY: Look = { color: 0x8c90a0, light: 0xa0a8c8, power: 0.12, wash: 'even' };
const SAND: Look = { color: 0xb87458, light: 0xffaa7c, power: 0.27, wash: 'up' };
const SANDLIT: Look = { color: 0xd09070, light: 0xffbc90, power: 0.34, wash: 'even' };
const HOLLOW: Look = { color: 0x54362c, light: 0xffa860, power: 0.09, wash: 'even' };

/** 蒙兀兒式的尖拱輪廓：下段直、上段四心拱，頂端微微尖起 */
const arch = (x: number, y: number, w: number, h: number): Point[] => {
  const half = w / 2;
  const spring = h - w * 0.62;
  const side = [[1, 0], [1, spring], [0.97, spring + w * 0.16], [0.86, spring + w * 0.3], [0.62, spring + w * 0.43], [0.32, spring + w * 0.53], [0.1, spring + w * 0.6]] as const;
  return [...side.map(([a, b]): Point => [x + a * half, y + b]), [x, y + h], ...[...side].reverse().map(([a, b]): Point => [x - a * half, y + b])];
};

/** 貼在牆上的平面圖樣 */
const panel = (g: Pen, outline: Point[], at: Vec3, look: Look) => g.mesh(new THREE.ShapeGeometry(new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)))), look, at);

/** 挖了拱龕的牆面，後面補上較暗的內壁。niches 是 [中心 x, 底 y, 寬, 高] */
function wall(g: Pen, w: number, h: number, niches: readonly (readonly [number, number, number, number])[], depth: number, look: Look, back: Look, frame?: Look, open: Point[] = []) {
  g.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], depth, [0, 0, -depth / 2], look, [...niches.map((n) => arch(...n)), ...(open.length ? [open] : [])]);
  for (const [x, y, nw, nh] of niches) {
    g.box([nw + 0.6, nh + 0.4, 0.2], [x, y, -depth - 0.1], back);
    if (!frame) continue;
    // 龕外的長方形鑲嵌邊框
    const [l, r, t] = [x - nw * 0.68, x + nw * 0.68, y + nh * 1.09];
    g.tube([[l, y, 0.08], [l, t, 0.08], [r, t, 0.08], [r, y, 0.08]], 0.17, frame);
  }
}

/** 洋蔥形圓頂與頂端的金屬尖飾。r 是最寬處的半徑，h 是圓頂高 */
function onion(g: Pen, r: number, h: number, at: Vec3, look: Look, sides = 32) {
  const fine = [[0.8, 0], [0.9, 0.08], [0.98, 0.22], [1, 0.38], [0.965, 0.52], [0.86, 0.66], [0.68, 0.79], [0.44, 0.89], [0.2, 0.96], [0.08, 1], [0, 1.01]];
  g.lathe((sides > 16 ? fine : fine.filter((_, i) => i % 2 === 0)).map(([a, b]): Point => [a! * r, b! * h]), at, look, sides);
  if (sides > 16) g.lathe([[r * 0.3, h * 0.93], [r * 0.2, h * 0.975], [r * 0.06, h * 1.02]], at, { ...look, power: (look.power ?? 0.4) * 1.3, wash: 'even' }, 12); // 蓮瓣
}
const finial = (g: Pen, at: Vec3, h: number) => g.lathe([[0.03, 0], [0.09, 0.12], [0.03, 0.24], [0.075, 0.38], [0.025, 0.5], [0.05, 0.6], [0.015, 0.7], [0, 1]].map(([a, b]): Point => [a! * h, b! * h]), at, { color: 0xc8a860, light: 0xffd890, power: 0.7, wash: 'even' }, 5);

/** 有柱子的小圓頂亭 */
function chhatri(g: Pen, r: number, post: number, at: Vec3, dome: Look, body: Look, n = 8) {
  g.in({ at }, (c) => {
    c.cylinder(r * 1.12, r * 1.12, r * 0.12, [0, 0, 0], body, n);
    for (let i = 0; i < n; i++) {
      const [x, z] = [Math.cos(((i + 0.5) / n) * 6.283) * r * 0.92, Math.sin(((i + 0.5) / n) * 6.283) * r * 0.92];
      c.bar([x, 0, z], [x, post + r * 0.12, z], r * 0.1, body, 4);
    }
    c.cylinder(r * 1.38, r * 1.05, r * 0.16, [0, post + r * 0.1, 0], body, n);
    c.cylinder(r * 0.95, r * 0.92, r * 0.24, [0, post + r * 0.24, 0], body, 8);
    onion(c, r * 0.98, r * 1.36, [0, post + r * 0.44, 0], dome, 12);
    c.cylinder(r * 0.07, r * 0.01, r * 0.8, [0, post + r * 1.76, 0], { color: 0xc8a860, light: 0xffd890, power: 0.7, wash: 'even' }, 4);
  });
}

/** 泰姬瑪哈陵。單位是真實的公尺 */
function tajMahal(g: Pen) {
  // 大理石臺基，外牆是一整排淺拱龕
  g.box([95, 6.5, 95], [0, 0, 0], MARBLE);
  for (const turn of [0, 90, -90]) g.in({ turn }, (s) => {
    s.in({ at: [0, 0, 47.9] }, (f) => {
      for (let i = 0; i < 20; i++) panel(f, arch(-44.6 + i * 4.7, 0.7, 2.9, 4.7), [0, 0, 0], NICHE);
      f.box([96, 0.5, 1.2], [0, 6.1, 0], BRIGHT);
      f.box([96, 0.5, 1], [0, 0, 0], BRIGHT);
    });
  });
  g.in({ at: [0, 6.5, 0] }, (t) => {
    const H = 23.6;
    const [w, cut] = [38.4, 13.3]; // 正面寬、切角面寬
    const half = 28.5;
    // 正面與兩個側面
    for (const turn of [0, 90, -90]) // 背面鏡頭看不到，不做
      t.in({ turn }, (s) =>
        s.in({ at: [0, 0, half] }, (f) => {
          wall(f, w, H, [[-14.4, 1, 6, 9], [14.4, 1, 6, 9], [-14.4, 12.2, 6, 9], [14.4, 12.2, 6, 9]], 2.6, MARBLE, NICHE, INLAY, arch(0, 0.3, 11.6, 21.5));
          // 中央高起的大拱門
          f.in({ at: [0, 0, 1.6] }, (p) => {
            wall(p, 20.4, 29, [[0, 0.3, 11.6, 21.5]], 5, { ...MARBLE, power: 0.5 }, { ...NICHE, power: 0.05 }, undefined);
            // 拱門裡的凹室：上下兩層小拱與門
            panel(p, arch(0, 0.3, 5, 8.6), [0, 0, -4.9], { color: 0x4a4a5c, light: 0xffc890, power: 0.42, wash: 'even' });
            for (const [x, y] of [[-4.1, 0.6], [4.1, 0.6], [-4.1, 10.6], [0, 10.6], [4.1, 10.6]] as const) if (y > 1 || x) panel(p, arch(x, y, x ? 2.2 : 4.2, 6.4), [0, 0, -4.9], { ...NICHE, power: 0.2 });
            for (const [d, y] of [[7.6, 24.6], [9.2, 27.4]] as const) p.tube([[-d, 0.3, 0.1], [-d, y, 0.1], [d, y, 0.1], [d, 0.3, 0.1]], 0.2, INLAY); // 經文飾帶
            // 拱肩的花草鑲嵌，下緣順著拱的弧線
            const curve = arch(0, 0.3, 12.8, 22.3).filter(([x, y]) => x >= 0 && y > 14);
            for (const x of [-1, 1]) panel(p, [[x * 6.6, 14.6], ...curve.map(([a, b]): Point => [a * x, b]), [0, 23.6], [x * 6.6, 23.6]], [0, 0, 0.05], INLAY);
            p.box([21.2, 0.8, 1.4], [0, 28.8, -0.6], BRIGHT);
            for (const x of [-10.2, 10.2]) {
              p.cylinder(0.75, 0.7, 31.5, [x, 0, 0], BRIGHT, 8);
              onion(p, 1.05, 1.7, [x, 31.4, 0], BRIGHT, 8);
              finial(p, [x, 33, 0], 1.8);
            }
          });
          f.box([w, 1, 0.8], [0, H - 0.2, -0.2], BRIGHT);
        }));
    // 朝前的兩個切角面，背面用一般牆
    t.box([38, H, 20], [0, 0, -18], MARBLE);
    for (const turn of [45, 315])
      t.in({ turn }, (s) =>
        s.in({ at: [0, 0, (half + w / 2) / Math.SQRT2] }, (f) => {
          wall(f, cut, H, [[0, 1, 6, 9], [0, 12.2, 6, 9]], 2.4, { ...MARBLE, power: 0.36 }, NICHE, INLAY);
          f.box([cut, 1, 0.8], [0, H - 0.2, -0.2], BRIGHT);
          for (const x of [-cut / 2, cut / 2]) {
            f.cylinder(0.6, 0.55, H + 3, [x, 0, 0], BRIGHT, 8);
            onion(f, 0.9, 1.5, [x, H + 3, 0], BRIGHT, 8);
          }
        }));
    t.cylinder(half * 1.03, half * 1.03, 0.4, [0, H - 0.6, 0], NICHE, 8);
    // 主圓頂：高鼓座、洋蔥形，底下一圈花紋
    t.cylinder(11.7, 11.5, 9.4, [0, H - 0.3, 0], { ...MARBLE, power: 0.42 }, 36);
    for (const [y, r] of [[29.8, 11.9], [32.2, 12]] as const) t.cylinder(r, r, 0.45, [0, y, 0], INLAY, 36);
    t.cylinder(12.2, 12.2, 0.6, [0, 32.7, 0], BRIGHT, 36);
    onion(t, 13.8, 22.4, [0, 33.2, 0], { ...MARBLE, color: 0xffffff, power: 0.48, wash: 'up' }, 34);
    finial(t, [0, 55.4, 0], 8.6);
    for (const x of [-15.4, 15.4]) for (const z of [-15.4, 15.4]) chhatri(t, 4.1, 5.6, [x, H, z], { ...MARBLE, power: 0.46 }, BRIGHT);
    // 四座宣禮塔：三層陽臺，頂上是小圓頂亭
    for (const x of [-44.6, 44.6]) for (const z of [-44.6, 44.6]) t.in({ at: [x, 0, z] }, (m) => {
      const levels = [0, 11.6, 22.6, 33];
      for (let i = 0; i < 3; i++) {
        const [r0, r1] = [2.3 - i * 0.22, 2.12 - i * 0.22];
        m.cylinder(r0, r1, levels[i + 1]! - levels[i]!, [0, levels[i]!, 0], MARBLE, 14);
        m.cylinder(r1, r1 + 1.05, 0.9, [0, levels[i + 1]! - 1.2, 0], BRIGHT, 16);
        m.cylinder(r1 + 1.15, r1 + 1.15, 0.9, [0, levels[i + 1]! - 0.3, 0], BRIGHT, 16);
      }
      m.cylinder(3, 3, 1, [0, 0, 0], BRIGHT, 8);
      chhatri(m, 1.85, 3, [0, 33.4, 0], { ...MARBLE, power: 0.46 }, BRIGHT);
    });
  });
}

/** 兩側對稱的紅砂岩清真寺與迎賓殿：白色圓頂三座，中間最大 */
function redMosque(g: Pen) {
  const back: Look = { ...HOLLOW, power: 0.13 };
  g.box([62, 3, 34], [0, 0, 0], SAND);
  g.in({ at: [0, 3, 0] }, (t) => {
    t.box([56, 17, 20], [0, 0, -5], SAND);
    t.in({ at: [0, 0, 8] }, (f) => {
      wall(f, 56, 18, [[-20, 0.5, 9, 13], [20, 0.5, 9, 13]], 2.6, SAND, back, { color: 0xf0e8e0, light: 0xe8ecff, power: 0.45, wash: 'even' });
      f.in({ at: [0, 0, 1.4] }, (p) => {
        wall(p, 18, 23.5, [[0, 0.5, 10.6, 17.6]], 4, SANDLIT, back);
        const white: Look = { color: 0xf4f0ea, light: 0xe8ecff, power: 0.45, wash: 'even' };
        p.tube([[-7.2, 0.5, 0.1], [-7.2, 20.6, 0.1], [7.2, 20.6, 0.1], [7.2, 0.5, 0.1]], 0.32, white);
        p.box([19, 0.7, 1.4], [0, 23.2, -0.4], white);
        for (const x of [-9, 9]) { p.cylinder(0.8, 0.7, 26, [x, 0, 0], SANDLIT, 6); onion(p, 1.1, 2, [x, 26, 0], white, 8); }
      });
      f.box([57, 0.8, 1.4], [0, 17.8, -0.2], SANDLIT);
    });
    const dome: Look = { ...MARBLE, power: 0.5 };
    for (const [x, r] of [[0, 8], [-18.5, 6.4], [18.5, 6.4]] as const) {
      t.cylinder(r * 0.86, r * 0.86, r * 0.5, [x, 17, -4], SANDLIT, 20);
      onion(t, r, r * 1.5, [x, 17 + r * 0.5, -4], dome, 20);
      finial(t, [x, 17 + r * 1.95, -4], r * 0.6);
    }
    for (const x of [-29, 29]) {
      t.cylinder(3, 2.8, 19, [x, 0, 8], SAND, 8);
      chhatri(t, 2.8, 3.6, [x, 19, 8], dome, SANDLIT);
    }
  });
}

/** 亞穆納河岸的紅砂岩護牆，一段段盲拱，中間隔著小塔 */
function riverWall(k: Kit, from: number, to: number) {
  const step = 4;
  for (let b = from; b < to; b += step)
    k.at({ bearing: b + step / 2, r: 884, y: 0 }, (g) => {
      const w = 2 * 884 * Math.tan((step / 2) * RAD) + 0.5;
      g.box([w, 21, 10], [0, 0, -6], SAND);
      for (let i = 0; i < 6; i++) panel(g, arch((i - 2.5) * (w / 6), 4.5, w / 9, 12), [0, 0, -0.5], HOLLOW);
      for (const y of [1.6, 18]) g.box([w, 1.1, 2], [0, y, -0.6], SANDLIT);
      for (let i = 0; i < 9; i++) g.box([3.4, 2.8, 1.4], [((i + 0.5) / 9 - 0.5) * w, 21, -1.8], SANDLIT);
    });
}
/** 護牆兩端的八角塔亭 */
function riverTower(g: Pen) {
  g.cylinder(13, 12.4, 34, [0, 0, 0], SAND, 8);
  for (const y of [12, 23, 33]) g.cylinder(15, 14.4, 1.4, [0, y, 0], SANDLIT, 8);
  for (let i = 0; i < 8; i++) for (const y of [14.6, 25]) g.in({ turn: i * 45 + 22.5 }, (f) => panel(f, arch(0, y, 5.4, 7.2), [0, 0, 12.5], HOLLOW));
  chhatri(g, 11, 11, [0, 34, 0], { ...MARBLE, power: 0.5 }, SANDLIT);
}

/** 阿格拉堡：雙層紅砂岩城牆、半圓稜堡與連續的尖頂城垛 */
function fortWall(k: Kit, from: number, to: number, r: number, height: number, look: Look) {
  const step = 3.2;
  const merlon: Point[] = [[-2, 0], [2, 0], [2, 3.6], [0, 6.4], [-2, 3.6]];
  let i = 0;
  for (let b = from; b < to - 0.01; b += step, i++)
    k.at({ bearing: b + step / 2, r, y: 4 }, (g) => {
      const w = 2 * r * Math.tan((step / 2) * RAD) + 0.5;
      g.box([w, height, 10], [0, 0, 0], look);
      g.box([w, 1.6, 12], [0, height * 0.72, 0], SANDLIT);
      for (let m = 0; m < 6; m++) g.extrude(merlon, 2.4, [((m + 0.5) / 6 - 0.5) * w, height, 4], look);
      if (height < 40) for (let m = 0; m < 4; m++) g.box([1.1, height * 0.12, 0.5], [((m + 0.5) / 4 - 0.5) * w, height * 0.8, 5.1], HOLLOW);
      if (i % 2) return;
      // 半圓稜堡
      g.cylinder(15, 13.6, height + 5, [0, 0, 2], look, 14);
      g.cylinder(14.8, 14.8, 1.6, [0, height * 0.76, 2], SANDLIT, 14);
      for (let m = 0; m < 7; m++) { const a = (m / 6) * Math.PI; g.in({ at: [Math.cos(a) * 12.6, height + 5, 2 + Math.sin(a) * 12.6], turn: 90 - a / RAD }, (f) => f.extrude(merlon.map(([x, y]): Point => [x * 0.8, y * 0.9]), 2, [0, 0, 0], look)); }
    });
}
/** 堡壘的城門：兩座巨大圓塔夾著高拱門，塔身有一圈圈白色與藍綠色鑲嵌 */
function fortGate(g: Pen) {
  const band: Look = { color: 0xe8e0d4, light: 0xffe8c8, power: 0.42, wash: 'even' };
  for (const s of [-1, 1]) {
    g.lathe([[25, 0], [23, 14], [22, 50], [23, 52], [23, 62]], [s * 40, 0, 0], SAND, 24);
    for (const [y, l] of [[16, band], [33, { ...band, color: 0x5aa0a0, light: 0x80e0d8 }], [50, band]] as const) g.cylinder(23.4, 23.2, 2, [s * 40, y, 0], l, 24);
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; g.in({ at: [s * 40, 0, 0], turn: 90 - a / RAD }, (f) => { panel(f, arch(0, 36, 5, 11), [0, 0, 23.2], HOLLOW); f.box([5.4, 7, 2.6], [0, 62, 21], SAND); }); }
    chhatri(g, 11, 11, [s * 40, 62, 0], { ...MARBLE, power: 0.42 }, SANDLIT);
  }
  g.in({ at: [0, 0, 6] }, (f) => {
    wall(f, 46, 56, [[0, 0.5, 20, 34]], 6, SANDLIT, { ...HOLLOW, power: 0.22 }, band);
    for (let i = 0; i < 6; i++) panel(f, arch(-17.5 + i * 7, 42, 4.6, 9), [0, 0, 0.3], HOLLOW);
    for (let i = 0; i < 7; i++) f.box([4.4, 6, 3], [-19.5 + i * 6.5, 56, -1.5], SANDLIT);
  });
}
/** 堡內臨河的白色大理石宮殿，露在城牆上方 */
function fortPalace(g: Pen) {
  g.box([150, 42, 24], [0, 0, 0], SAND);
  g.arcade(96, 17, 2, 9, [0, 42, 10], { ...BRIGHT, power: 0.2 }, { open: 0.7, rise: 0.82, pointed: true });
  g.box([96, 17, 10], [0, 42, 0], { color: 0x9a8c84, light: 0xffc880, power: 0.24, wash: 'even' });
  g.box([102, 1.6, 18], [0, 59, 4], { ...BRIGHT, power: 0.18 });
  chhatri(g, 13, 17, [64, 42, 2], { ...MARBLE, power: 0.55 }, BRIGHT);
  for (const x of [-42, 42]) chhatri(g, 6, 7, [x, 60, 4], { color: 0xf0c860, light: 0xffd070, power: 0.4 }, { ...BRIGHT, power: 0.2 });
}

/** 伊蒂默德道拉陵：低矮的白色方形陵墓，四角圓塔，中央方亭 */
function babyTaj(g: Pen) {
  g.box([58, 3, 58], [0, 0, 0], SAND);
  g.in({ at: [0, 3, 0] }, (t) => {
    t.box([28, 11, 25], [0, 0, 0], MARBLE);
    t.in({ at: [0, 0, 14.6] }, (f) => {
      wall(f, 28, 11, [[-9, 0.4, 5, 7.6], [0, 0.4, 5.6, 8.6], [9, 0.4, 5, 7.6]], 1.6, MARBLE, { ...NICHE, light: 0xffd8a0, power: 0.3 }, INLAY);
      f.box([31, 0.6, 3.4], [0, 11, -0.4], BRIGHT);
    });
    for (const x of [-15, 15]) for (const z of [-15, 15]) {
      t.cylinder(3.2, 3, 12, [x, 0, z], MARBLE, 8);
      t.cylinder(4, 4, 0.7, [x, 11.6, z], BRIGHT, 8);
      t.cylinder(2.7, 2.6, 6, [x, 12, z], MARBLE, 12);
      chhatri(t, 2.7, 3.4, [x, 18, z], { ...MARBLE, power: 0.55 }, BRIGHT);
    }
    t.box([12, 6, 12], [0, 11, 0], { ...NICHE, light: 0xffe0b0, power: 0.35 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) t.box([0.8, 6, 0.8], [-6 + i * 4, 11, s * 6.4], BRIGHT);
    t.box([16, 0.7, 16], [0, 17, 0], BRIGHT);
    t.lathe([[9, 17.7], [7.6, 20.4], [4.4, 22.2], [0, 23]], [0, 0, 0], MARBLE, 4);
    finial(t, [0, 23, 0], 3);
  });
}

/** 平底小木船 */
function boat(g: Pen) {
  g.extrude([[-13, 4.4], [-9, 0], [9, 0], [14, 5], [8, 2.6], [-8, 2.6]], 5, [0, 0, 0], { color: 0x7a5638, light: 0xffb870, power: 0.4, wash: 'even' });
  g.box([9, 0.6, 5.4], [-1, 7.4, 0], { color: 0xb8a888, light: 0xffc880, power: 0.5 });
  for (const x of [-5, 3]) g.box([0.4, 5, 4.8], [x, 2.6, 0], { color: 0x5a4430 });
  g.lamps([[4, 6, 3]], 0xffc070, 4);
}

export default city({
  sky: { horizon: 0x34446f, zenith: 0x0a1230 },
  echo: 'open',
  build(k) {
    k.land({ color: 0x35373c });
    k.at({ bearing: 0, r: 1092, y: 14, scale: 3.95 }, tajMahal);
    // 襯在白色陵墓下方的紅砂岩平臺
    k.at({ bearing: 0, r: 1080, y: 4 }, (g) => g.box([400, 12, 382], [0, 0, 0], SAND));
    for (const s of [-1, 1]) {
      k.at({ bearing: s * 21.6, r: 1000, y: 8, turn: s * 12, scale: 3 }, redMosque);
      k.at({ bearing: s * 32, r: 886, y: 0 }, riverTower);
    }
    riverWall(k, -32, 32);

    // 左邊：阿格拉堡
    fortWall(k, -84, -65.5, 915, 34, SAND);
    fortWall(k, -53.5, -38, 915, 34, SAND);
    fortWall(k, -84, -38, 975, 58, { ...SAND, power: 0.28 });
    k.at({ bearing: -59.5, r: 925, y: 4, scale: 1.12 }, fortGate);
    k.at({ bearing: -46.5, r: 1010, y: 14 }, fortPalace);
    k.at({ bearing: -72, r: 1040, y: 20, scale: 2.4 }, (g) => {
      // 堡內的珍珠清真寺，只露出三座白圓頂
      g.box([50, 18, 20], [0, 0, 0], MARBLE);
      for (const [x, r] of [[0, 7], [-15, 5.4], [15, 5.4]] as const) { onion(g, r, r * 1.5, [x, 19, 0], { ...MARBLE, power: 0.55 }, 20); finial(g, [x, 19 + r * 1.45, 0], 4); }
      for (let i = 0; i < 5; i++) chhatri(g, 1.7, 2.2, [-21 + i * 10.5, 18, 10], { ...MARBLE, power: 0.5 }, BRIGHT, 4);
    });

    // 右邊：小泰姬陵與老城的平頂磚屋
    k.at({ bearing: 48, r: 975, y: 5, scale: 3 }, babyTaj);
    const homes = { colors: [0xb89878, 0xc8b090, 0x9a7a68, 0xa8b0b0, 0xc09080], light: 0xffb878, power: 0.12, windows: { color: 0xffc878, on: 0.45, size: [5.4, 5.6] as Point, power: 0.8 } };
    k.blocks({ from: 60, to: 100, count: 62, r: [900, 1080], height: [11, 26], width: [16, 32], ...homes });
    k.blocks({ from: 34, to: 60, count: 26, r: [1060, 1200], height: [11, 24], width: [16, 32], ...homes });
    k.blocks({ from: -100, to: -85, count: 14, height: [11, 26], width: [16, 32], ...homes });
    k.blocks({ from: 100, to: 260, count: 60, height: [10, 24], width: [16, 34], ...homes });

    // 花園裡的絲柏與兩岸的樹
    k.trees({ from: -31, to: 31, count: 44, r: [1120, 1240], size: [26, 44], y: 6, color: 0x24483c, clear: [[-13, 13]] });
    k.trees({ from: -36, to: 36, count: 30, r: [905, 960], size: [16, 26], kind: 'cypress', y: 5, color: 0x2a5444, light: 0xa0c8b0, power: 0.1, clear: [[-14, 14], [-34, -30], [30, 34]] });
    k.trees({ from: 33, to: 100, count: 36, size: [13, 26], color: 0x26493a, clear: [[42.5, 53.5]] });
    k.trees({ from: -36, to: 36, count: 18, r: [1260, 1400], size: [28, 46], color: 0x203f38 });
    k.trees({ from: 100, to: 324, count: 40, size: [12, 26], color: 0x26493a });
    k.quay({ from: 33, to: 327, step: 2.4, color: 0xffc078 });

    for (const [b, r, turn] of [[-16, 700, 20], [13, 640, -14], [38, 720, 160], [-48, 760, -30]] as const) k.at({ bearing: b, r, turn }, boat);
  },
});
