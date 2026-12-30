import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;

/** 一圈圈輪廓往上接成的塔身，每圈的點數要一樣 */
function loft(g: Pen, rings: Vec3[][], look: Look, cap = true) {
  const pos: number[] = [];
  for (let j = 1; j < rings.length; j++)
    rings[j]!.forEach((c, i, top) => {
      const low = rings[j - 1]!;
      const k = (i + 1) % top.length;
      pos.push(...low[i]!, ...low[k]!, ...c, ...c, ...low[k]!, ...top[k]!);
    });
  if (cap) {
    const top = rings.at(-1)!;
    const mid = [0, 1, 2].map((a) => top.reduce((s, p) => s + p[a]!, 0) / top.length) as [number, number, number];
    top.forEach((p, i) => pos.push(...p, ...top[(i + 1) % top.length]!, ...mid));
  }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 圓筒形的外牆。每一面都是平的，窗戶才排得整齊 */
const round = (g: Pen, r: number, h: number, y: number, sides: number, look: Look) =>
  loft(g, [y, y + h].map((at) => Array.from({ length: sides }, (_, i): Vec3 => [Math.cos((i / sides) * 2 * Math.PI) * r, at, Math.sin((i / sides) * 2 * Math.PI) * r])), look);

/** 東方明珠：三根斜柱撐起大球，三根直柱串著小球到上球，最上面是太空艙與天線 */
function orientalPearl(g: Pen) {
  const legs: Look = { color: 0xd8d4e8, light: 0x9a78ff, power: 0.62, wash: 'even' };
  const shaft: Look = { color: 0xe8d0e0, light: 0xff5cc8, power: 0.55, wash: 'even' };
  const pink: Look = { color: 0xd83a86, light: 0xff2a90, power: 0.6, wash: 'up' };
  const line: Look = { color: 0xffffff, light: 0xff9ad8, power: 0.7, wash: 'even' };
  /** 主球：上下兩個粉紅球殼，中間是一圈觀景窗 */
  const pearl = (y: number, r: number) => {
    g.ball(r, [0, y, 0], pink, 28);
    round(g, r * 1.015, r * 0.24, y - r * 0.2, 28, { color: 0x504868, light: 0xffb8e0, power: 0.12, wash: 'even', windows: { color: 0xfff0d8, on: 1, size: [3, r * 0.24], power: 0.8 } });
    for (const t of [-0.24, 0.06]) {
      const c = Math.sqrt(1 - t * t) * r * 1.01;
      g.cylinder(c, c, 0.9, [0, y + t * r, 0], line, 28);
    }
    // 球面上一格格三角形的燈
    const points: Vec3[] = [];
    for (const t of [-0.55, 0.22, 0.4, 0.58, 0.76])
      for (let i = 0; i < 26; i++) {
        const a = ((i + (t > 0.4 && t < 0.6 ? 0.5 : 0)) / 26) * Math.PI * 2;
        const c = Math.sqrt(1 - t * t) * r * 1.03;
        points.push([Math.cos(a) * c, y + t * r, Math.sin(a) * c]);
      }
    g.lamps(points, 0xffc0f0, 2.4);
  };
  // 直柱兩根在前、一根在後，正面才看得到中間那串小球
  const spot = (i: number, r: number): Point => [Math.cos((i * 120 - 90) * RAD) * r, Math.sin((i * 120 - 90) * RAD) * r];
  for (let i = 0; i < 3; i++) {
    const [x, z] = spot(i, 12);
    g.cylinder(5.6, 5.6, 78, [x, 0, z], legs, 12);
    g.cylinder(5.6, 5.6, 190, [x, 78, z], shaft, 12);
    const [a, b] = spot(i, 47);
    const [c, d] = spot(i, 14);
    g.bar([a, 0, b], [c, 84, d], 5.2, legs, 10);
    g.ball(7.5, [a, 5, b], pink, 12);
    g.string([a * 1.08, 6, b * 1.08], [c * 1.2, 72, d * 1.2], 9, 0xffa0e8, 3);
  }
  pearl(93, 34);
  for (let i = 0; i < 5; i++) {
    g.ball(8, [0, 140 + i * 21.5, 0], { ...pink, light: 0xff70c0, power: 1 }, 14);
    g.cylinder(15, 15, 1.6, [0, 130 + i * 21.5, 0], line, 14);
  }
  g.cylinder(15, 15, 1.6, [0, 237, 0], line, 14);
  pearl(271, 30);
  g.lathe([[13, 297], [9, 303], [7.5, 328], [6, 334]], [0, 0, 0], shaft, 14);
  g.ball(9, [0, 342, 0], pink, 16);
  g.cylinder(9.4, 9.4, 2, [0, 341, 0], line, 16);
  g.cylinder(4.2, 3.4, 26, [0, 349, 0], shaft, 10);
  g.cylinder(5, 5, 2, [0, 375, 0], line, 10);
  g.cylinder(2.8, 2, 40, [0, 377, 0], { ...pink, power: 0.8 }, 8);
  g.cylinder(3, 3, 1.6, [0, 417, 0], line, 8);
  g.cylinder(1.5, 0.5, 50, [0, 418, 0], { ...line, power: 0.9 }, 6);
  g.lamps([[0, 470, 0]], 0xff3b2a, 9, true);
  g.cylinder(60, 56, 9, [0, 0, 0], { color: 0x808098, light: 0xffb0e0, power: 0.35, windows: { on: 0.9, size: [5, 6] } }, 28);
}

/** 上海中心：圓角三角形的平面往上旋轉 120 度，同時縮小，側面有一道凹槽，頂端斜切 */
function shanghaiTower(g: Pen) {
  const n = 30;
  const h = 420;
  const at = (t: number, y = t * h): Vec3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const notch = i === 0 ? 0.86 : 1;
      const r = 40 * (1 - 0.45 * t ** 1.1) * (1 + 0.13 * Math.cos(3 * (a - 0.5))) * notch;
      const turn = a + t * 120 * RAD + 0.4;
      return [Math.cos(turn) * r, y, Math.sin(turn) * r];
    });
  const steps = 40;
  const rings = Array.from({ length: steps }, (_, i) => at((i / (steps - 1)) * 0.955));
  loft(g, rings, { color: 0x6f8fb4, light: 0x7cc0ff, power: 0.24, wash: 'down', windows: { color: 0xe6f2ff, on: 0.5, size: [2.8, 4], power: 0.55 } });
  // 沿著凹槽盤旋上去的燈
  g.tube(rings.map((r) => [r[0]![0] * 1.05, r[0]![1], r[0]![2] * 1.05]), 1.1, { color: 0xffffff, light: 0xd8f0ff, power: 1.3, wash: 'even' });
  // 每個機電層是一圈亮線
  for (let i = 1; i < 9; i++) {
    const t = (i / 9) * 0.955;
    loft(g, [at(t).map(([x, y, z]) => [x * 1.015, y, z * 1.015] as Vec3), at(t).map(([x, y, z]) => [x * 1.015, y + 1.8, z * 1.015] as Vec3)], { color: 0xffffff, light: 0xbfe4ff, power: 0.75, wash: 'even' });
  }
  const top = at(0.955);
  loft(g, [top, top.map(([x, y, z]) => [x * 0.97, y + 14 + x * 0.5, z * 0.97] as Vec3)], { color: 0xb8d0e8, light: 0xd8f0ff, power: 0.95, wash: 'even' }, false);
  g.lamps([[0, 428, 0]], 0xff3b2a, 7, true);
}

/** 環球金融中心：方形底往上削成一片薄刃，頂端開一個梯形的洞，像開瓶器 */
function financialCenter(g: Pen) {
  const a = 34;
  const h = 326;
  const skin: Look = { color: 0x5f7ea0, light: 0x6aa8f0, power: 0.18, wash: 'down', windows: { color: 0xe0ecff, on: 0.42, size: [3, 4.2], power: 0.5 } };
  const at = (t: number): Vec3[] => {
    const z = a * (1 - 0.86 * t ** 0.85);
    const k = a - z;
    const w = a * (1 - 0.06 * t);
    return [[-w, t * h, 0], [-k * 0.94, t * h, z], [k * 0.94, t * h, z], [w, t * h, 0], [k * 0.94, t * h, -z], [-k * 0.94, t * h, -z]];
  };
  loft(g, Array.from({ length: 15 }, (_, i) => at((i / 14) * 0.86)), skin);
  const y = h * 0.855;
  g.extrude([[-32.4, y], [32.4, y], [32, h], [-32, h]], 10, [0, 0, 0], { ...skin, power: 0.4 }, [[[-19, y + 5], [19, y + 5], [24, h - 7], [-24, h - 7]]]);
  const line: Look = { color: 0xffffff, light: 0xdcefff, power: 1.35, wash: 'even' };
  g.tube([[-19, y + 5, 5.4], [19, y + 5, 5.4], [24, h - 7, 5.4], [-24, h - 7, 5.4]], 0.9, line, { closed: true });
  g.tube([[-32, h, 5.4], [32, h, 5.4]], 1, line);
  for (const s of [-1, 1]) g.tube(Array.from({ length: 12 }, (_, i) => { const p = at((i / 11) * 0.86)[s < 0 ? 1 : 2]!; return [p[0], p[1], p[2] + 0.4] as const; }), 0.7, { ...line, power: 0.8 });
  for (const x of [-32, 32]) g.lamps([[x, h + 4, 0]], 0xff3b2a, 6, true);
}

/** 金茂大廈：像寶塔一樣一節節內縮，越高每節越短，每節的簷口微微外張 */
function jinMao(g: Pen) {
  const skin: Look = { color: 0xa8a698, light: 0xffd8a0, power: 0.32, wash: 'down', windows: { color: 0xffecc8, on: 0.5, size: [2.6, 4], power: 0.55 } };
  const trim: Look = { color: 0xfff0d0, light: 0xffe0a8, power: 1.1, wash: 'even' };
  const heights = [62, 46, 36, 28, 22, 17, 13, 10, 8];
  let y = 0;
  heights.forEach((h, i) => {
    const w = 27 * (1 - i * 0.024) * (i > 5 ? 1 - (i - 5) * 0.12 : 1);
    // 十字形的平面，角落內凹
    for (const [p, q] of [[w, w * 0.72], [w * 0.72, w], [w * 0.88, w * 0.88]] as const) loft(g, [[[-p, y, q], [p, y, q], [p, y, -q], [-p, y, -q]], [[-p * 1.045, y + h, q * 1.045], [p * 1.045, y + h, q * 1.045], [p * 1.045, y + h, -q * 1.045], [-p * 1.045, y + h, -q * 1.045]]], skin);
    for (const [p, q] of [[w * 1.06, w * 0.76], [w * 0.76, w * 1.06]] as const) g.box([p * 2, 1.6, q * 2], [0, y + h - 0.6, 0], trim);
    y += h;
  });
  for (let i = 0; i < 4; i++) g.cylinder(11 - i * 2.6, 8.4 - i * 2.4, 7, [0, y + i * 7, 0], { ...trim, power: 0.9 }, 8);
  g.cylinder(1.4, 0.3, 28, [0, y + 28, 0], trim, 6);
  g.lamps([[0, y + 58, 0]], 0xff3b2a, 6, true);
}

const STONE: Look = { color: 0xd8c4a0, light: 0xffb464, power: 0.36 };
const TRIM: Look = { color: 0xf0e0c0, light: 0xffcc84, power: 0.5, wash: 'even' };

/** 外灘的石造樓：基座、整排高窗、簷口與女兒牆 */
function bundBlock(g: Pen, w: number, h: number, d: number, bays: number) {
  g.box([w, h, d], [0, 0, 0], { ...STONE, windows: { color: 0xffd890, on: 0.85, size: [w / bays, h / 5], power: 0.32 } });
  g.box([w + 2.5, h * 0.05, d + 2.5], [0, h * 0.2, 0], TRIM);
  g.box([w + 4, h * 0.05, d + 4], [0, h * 0.95, 0], TRIM);
  for (let i = 0; i <= bays; i += 2) g.box([1.6, h * 0.72, 1.6], [(i / bays - 0.5) * w, h * 0.22, d / 2 + 0.4], TRIM);
}

/** 滙豐銀行大樓：長列石樓、中央六根柱與穹頂 */
function domedBank(g: Pen) {
  bundBlock(g, 118, 42, 46, 18);
  g.box([40, 47, 50], [0, 0, 0], STONE);
  for (let i = 0; i < 6; i++) g.cylinder(1.9, 1.7, 26, [-14 + i * 5.6, 13, 26], TRIM, 10);
  g.box([42, 4, 54], [0, 39, 0], TRIM);
  g.arcade(36, 12, 3, 3, [0, 0, 26], TRIM, { open: 0.6, rise: 0.9 });
  g.box([26, 9, 26], [0, 47, 0], STONE);
  g.cylinder(12, 12, 9, [0, 56, 0], { ...STONE, windows: { color: 0xffd890, on: 1, size: [3.6, 9], power: 0.8 } }, 16);
  g.dome(13, [0, 65, 0], { color: 0xc8b898, light: 0xffc880, power: 0.75, wash: 'up' }, 12, 20);
  g.cylinder(2, 1.6, 5, [0, 77, 0], TRIM, 8);
  g.cylinder(0.6, 0.2, 9, [0, 82, 0], TRIM, 5);
}

/** 海關大樓：階梯狀內縮的石樓，正中是四面大鐘的鐘塔 */
function customsHouse(g: Pen) {
  bundBlock(g, 58, 52, 48, 9);
  g.box([46, 10, 38], [0, 52, 0], STONE);
  g.box([28, 12, 28], [0, 62, 0], STONE);
  g.box([19, 28, 19], [0, 74, 0], STONE);
  for (const turn of [0, 90, 180, 270]) g.in({ turn }, (f) => f.in({ at: [0, 91, 9.7], lean: 90 }, (c) => {
    c.cylinder(7, 7, 0.8, [0, 0, 0], { color: 0xffffff, light: 0xfff0c8, power: 1.35, wash: 'even' }, 20);
    c.box([0.8, 0.5, 5.4], [0, 0.7, -2.2], { color: 0x30281c });
    c.box([4, 0.5, 0.8], [1.8, 0.7, 0], { color: 0x30281c });
  }));
  g.box([21, 2, 21], [0, 102, 0], TRIM);
  g.box([14, 7, 14], [0, 104, 0], STONE);
  g.cylinder(7, 5, 6, [0, 111, 0], TRIM, 8);
  g.cylinder(0.7, 0.3, 20, [0, 117, 0], TRIM, 5);
}

/** 和平飯店：墨綠色的金字塔尖頂 */
function peaceHotel(g: Pen) {
  bundBlock(g, 40, 62, 60, 7);
  g.box([24, 12, 24], [0, 62, 4], STONE);
  g.cylinder(13, 0.6, 26, [0, 74, 4], { color: 0x3f9a72, light: 0x58e0a0, power: 0.65 }, 4);
  g.lamps([[0, 102, 4]], 0xffe0a0, 5);
}

/** 外白渡橋：兩孔弧頂鋼桁架橋 */
function gardenBridge(g: Pen) {
  const steel: Look = { color: 0x9aa0c0, light: 0xa890ff, power: 0.8, wash: 'even' };
  const span = 92;
  g.box([span * 2 + 24, 3, 20], [0, 11, 0], { color: 0x707890, light: 0xffc890, power: 0.5, wash: 'even' });
  for (const c of [-span / 2, span / 2])
    for (const z of [-9, 9]) {
      const high = (t: number) => 14 + 21 * Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) ** 0.6;
      for (let i = 0; i < 10; i++) {
        const at = (t: number, y: number): Vec3 => [c + (t - 0.5) * span, y, z];
        const [a, b] = [i / 10, (i + 1) / 10];
        g.bar(at(a, high(a)), at(b, high(b)), 1.1, steel);
        g.bar(at(b, 14), at(b, high(b)), 0.7, steel, 3);
        g.bar(i < 5 ? at(a, high(a)) : at(a, 14), i < 5 ? at(b, 14) : at(b, high(b)), 0.6, steel, 3);
      }
    }
  for (const x of [-span - 4, 0, span + 4]) g.box([8, 12, 24], [x, 0, 0], { color: 0xa89c88, light: 0xffc890, power: 0.4 });
}

const NEON = [0x52b8ff, 0xb070ff, 0xff60b0, 0xffc060, 0x60ffd0];
/** 浦東的高樓，依寬度往前排，彼此不重疊 */
function row(k: Kit, o: { from: number; to: number; r: number; height: Point; width: Point; clear?: Point[]; neon?: number }) {
  const pick = ([a, b]: Point) => a + (b - a) * k.random();
  for (let b = o.from; b < o.to; ) {
    const w = pick(o.width);
    const step = (w + 8 + k.random() * 14) / o.r / RAD;
    const bearing = b + step / 2;
    b += step;
    const h = pick(o.height);
    const kind = k.random();
    const neon = k.random() < (o.neon ?? 0.45) ? NEON[Math.floor(k.random() * NEON.length)]! : 0;
    if (o.clear?.some(([x, y]) => bearing + step / 2 > x && bearing - step / 2 < y)) continue;
    k.at({ bearing, r: o.r, y: 4, turn: k.random() * 24 - 12 }, (g) => {
      const look: Look = { color: [0x4a5c80, 0x5c6480, 0x6a6470][Math.floor(kind * 3)]!, light: neon || undefined, power: 0.12, wash: 'down', windows: { color: kind < 0.5 ? 0xffe4b8 : 0xdcecff, on: 0.3 + kind * 0.3, size: [3.6, 4.2], power: 0.6 } };
      const strip: Look = { color: 0xffffff, light: neon || 0xffd8a0, power: 1.1, wash: 'even' };
      if (kind < 0.25) {
        round(g, w * 0.52, h, 0, 18, look);
        g.dome(w * 0.52, [0, h, 0], { ...look, windows: undefined, light: neon || 0xffd8a0, power: 0.5 }, w * 0.3, 18);
        if (neon) g.cylinder(w * 0.54, w * 0.54, 2.4, [0, h - 2, 0], strip, 18);
        return;
      }
      g.box([w, h, w * 0.8], [0, 0, 0], look);
      if (kind > 0.7 && h > 90) g.cylinder(w * 0.5, 0, w * 0.6, [0, h, 0], { color: 0x8890a8, light: neon || 0xffd8a0, power: 0.5 }, 4);
      else g.box([w * 0.6, h * 0.1, w * 0.5], [0, h, 0], look);
      if (neon) {
        g.box([w + 1, 2.4, w * 0.8 + 1], [0, h - 2, 0], strip);
        for (const x of [-w / 2, w / 2]) g.box([1.3, h, 1.3], [x, 0, w * 0.4], { ...strip, power: 0.8 });
      }
    });
  }
}

export default city({
  sky: { horizon: 0x33386c },
  echo: 'skyline',
  build(k) {
    k.land({ from: -23, to: 100, color: 0x283044 });
    k.land({ from: -100, to: -31, color: 0x2c3040 });
    k.land({ from: 118, to: 262, color: 0x283044 });
    k.at({ bearing: -6, r: 945, y: 4, scale: 0.9 }, orientalPearl);
    k.at({ bearing: 7.2, r: 1100, y: 4, turn: 6 }, financialCenter);
    k.at({ bearing: 11, r: 985, y: 4, turn: 20, scale: 0.94 }, jinMao);
    k.at({ bearing: 15.6, r: 1100, y: 4 }, shanghaiTower);

    // 浦西外灘：一整排金色燈光的石造洋樓
    k.at({ bearing: -27, r: 925 }, gardenBridge);
    const bund: [number, (g: Pen) => void][] = [[-35.2, peaceHotel], [-43.4, customsHouse], [-49.8, domedBank]];
    for (const [bearing, draw] of bund) k.at({ bearing, r: 925, y: 5, scale: 1.12 }, draw);
    for (const [bearing, w, h, bays] of [[-32.2, 38, 38, 6], [-38.8, 52, 48, 9], [-55.5, 50, 40, 8], [-59.4, 46, 56, 7], [-63.4, 54, 38, 9], [-67.6, 48, 50, 8], [-71.8, 56, 40, 9], [-76, 48, 52, 7], [-80.2, 54, 42, 9], [-84.6, 56, 48, 9]] as const)
      k.at({ bearing, r: 925, y: 5 }, (g) => {
        bundBlock(g, w, h, 42, bays);
        if (w < 50) {
          g.box([14, 10, 14], [0, h, 6], STONE);
          g.dome(7.5, [0, h + 10, 6], { color: 0x8aa890, light: 0xffd8a0, power: 0.6 }, 8, 12);
        } else g.extrude([[-9, h], [9, h], [0, h + 7]], 4, [0, 0, 20], TRIM);
      });
    row(k, { from: -96, to: -32, r: 1080, height: [60, 190], width: [30, 44], neon: 0.25 });

    const clear: Point[] = [[-11, -1.6], [4.6, 18.6]];
    row(k, { from: -22, to: 98, r: 915, height: [22, 62], width: [36, 60], clear: [[-11, -1], [4.4, 18.8]] });
    row(k, { from: -22, to: 98, r: 1010, height: [80, 170], width: [32, 48], clear });
    row(k, { from: -21, to: 96, r: 1110, height: [120, 230], width: [32, 46], clear: [[-9.5, -2.5], ...clear.slice(1)] });
    k.blocks({ from: 120, to: 260, count: 66, height: [40, 120], width: [22, 40], windows: { color: 0xffdcae } });
    k.trees({ from: -22, to: 98, count: 110, size: [9, 14], clear: [[-10, -2]] });
    k.trees({ from: 120, to: 260, count: 50 });
    k.quay({ from: -22, to: 99, step: 1.4 });
    k.quay({ from: -99, to: -32, step: 1.3, color: 0xffd8a0 });
    k.quay({ from: 119, to: 261 });
  },
});
