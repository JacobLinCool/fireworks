import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const STONE: Look = { color: 0xf0eee8, light: 0xfff0d6, power: 0.4 };
const FOLD: Look = { ...STONE, power: 0.3 };
const TERRACE: Look = { color: 0xc2ae90, light: 0xffd49a, power: 0.34 };

/** 有垂直衣褶的旋轉體。輪廓是 [半徑, 高度]，flat 是前後壓扁的比例 */
function drape(g: Pen, profile: Point[], at: Vec3, look: Look, o: { folds: number; deep: number; flat?: number }) {
  const n = o.folds * 6;
  const pos: number[] = [];
  const p = (i: number, j: number) => {
    const [r, y] = profile[j]!;
    const a = (i / n) * Math.PI * 2;
    // 越往下衣褶越深
    const k = 1 + o.deep * Math.cos(a * o.folds) * (1 - (0.75 * j) / (profile.length - 1));
    return [Math.sin(a) * r * k, y, Math.cos(a) * r * k * (o.flat ?? 1)] as const;
  };
  for (let j = 1; j < profile.length; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [p(i, j - 1), p(i + 1, j - 1), p(i, j), p(i + 1, j)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look, at);
}

/** 媽祖巨神像：頭戴冕冠，一手提燈、一手持如意，衣袖垂到膝邊。高度以 100 為單位 */
function goddess(g: Pen) {
  g.cylinder(21.5, 21, 14.5, [0, 0, 0], { ...STONE, power: 0.34 }, 40);
  g.lathe([[21, 14.5], [20.4, 16], [17, 18.6], [14.5, 20]], [0, 0, 0], STONE, 40);
  for (const y of [5, 10]) g.cylinder(21.7, 21.6, 0.3, [0, y, 0], { ...STONE, power: 0.18 }, 40);
  // 長裙與上身
  drape(g, [[15.8, 17.5], [13.6, 22], [11.8, 29], [10.7, 38], [10.2, 47], [10.4, 56], [10.8, 64], [11, 70], [9.8, 75], [6.6, 78.2], [3.4, 80]], [0, 0, 0], STONE, { folds: 14, deep: 0.075, flat: 0.8 });
  // 肩上的披肩
  drape(g, [[12.6, 67], [12.8, 71], [10.8, 75.8], [7, 78.6], [3.6, 80.4]], [0, 0, 0], { ...STONE, power: 0.46 }, { folds: 9, deep: 0.05, flat: 0.78 });
  for (const side of [-1, 1]) {
    // 寬大的衣袖
    g.in({ at: [side * 12.3, 0, 0.6], tilt: side * 1.5 }, (s) => drape(s, [[2.2, 34], [3.9, 36], [4.2, 42], [3.7, 52], [3.5, 60], [4.1, 68], [3.4, 74], [1.4, 76.5]], [0, 0, 0], FOLD, { folds: 6, deep: 0.13, flat: 1.55 }));
    // 冠上垂下的流蘇
    g.tube([[side * 4.6, 91.5, 1.6], [side * 5.3, 86, 2.6], [side * 5, 80, 5]], 0.65, STONE, { smooth: true, sides: 6, segments: 8 });
  }
  // 提燈的手
  g.tube([[-12.4, 71, 2], [-13.2, 65, 6], [-10.4, 73.5, 9.5]], 1.9, STONE, { smooth: true, sides: 8, segments: 10 });
  g.ball(1.7, [-10.2, 75.2, 9.8], STONE, 10);
  g.cylinder(0.5, 0.5, 4, [-10.2, 75.6, 9.8], STONE, 6);
  g.cylinder(1.3, 2, 1, [-10.2, 79.4, 9.8], STONE, 6);
  g.cylinder(2, 2, 3.6, [-10.2, 80.4, 9.8], { color: 0xfff2d8, light: 0xffd890, power: 1.1, wash: 'even' }, 6);
  g.cylinder(2.6, 0.3, 1.9, [-10.2, 84, 9.8], STONE, 6);
  // 持如意的手，橫在胸前
  g.tube([[12.4, 70, 2], [13.2, 62.5, 6], [6, 61, 10.4]], 1.9, STONE, { smooth: true, sides: 8, segments: 10 });
  g.ball(1.7, [5, 61, 10.6], STONE, 10);
  g.tube([[3, 59.4, 11.2], [6.4, 63.5, 11.6], [9.6, 71, 10.6]], 0.95, { ...STONE, power: 0.58 }, { smooth: true, sides: 6, segments: 8 });
  g.ball(1.7, [9.8, 71.6, 10.6], { ...STONE, power: 0.58 }, 8);
  // 腰帶、胸前瓔珞與垂下的綬帶
  const front = (x: number, y: number, r: number): Vec3 => [x, y, Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) * r * 0.8 + 0.5];
  const swag = (y: number, w: number, sag: number, r: number) => g.tube(Array.from({ length: 9 }, (_, i) => front((i / 4 - 1) * w, y - sag * (1 - (i / 4 - 1) ** 2), r)), 0.5, { ...STONE, power: 0.58 }, { sides: 5 });
  swag(76, 5.6, 3, 11.8);
  swag(72.5, 7.6, 4, 13.4);
  swag(59, 8.6, 1.2, 10.9);
  swag(57, 8.6, 1.6, 10.9);
  swag(51, 6, 4.6, 10.7);
  swag(44, 5, 3.6, 10.8);
  for (const x of [-2.6, 2.6]) g.tube([front(x * 0.5, 56, 10.9), front(x, 44, 11), front(x * 1.4, 31, 12.6), front(x * 1.6, 23, 14.4)], 0.6, { ...STONE, power: 0.6 }, { smooth: true, sides: 5, segments: 8 });
  // 頭部：臉、髮髻、鳳冠與方形冕板
  g.cylinder(2.9, 2.6, 5, [0, 78, 0.6], STONE, 12);
  g.in({ at: [0, 86, 1.3], scale: [0.86, 1.14, 0.9] }, (s) => s.ball(4.7, [0, 0, 0], { ...STONE, power: 0.46 }, 18));
  // 眉眼低垂、神情安詳
  const shade: Look = { color: 0xa39888, light: 0xffe6c4, power: 0.17, wash: 'even' };
  const face = (x: number, y: number): Vec3 => [x, y, 1.42 + 4.23 * Math.sqrt(Math.max(0, 1 - (x / 4.04) ** 2 - ((y - 86) / 5.36) ** 2))];
  g.tube([face(0, 87.4), [0, 86, 5.95], [0, 84.9, 6.1]], 0.36, FOLD, { smooth: true, sides: 6, segments: 6 });
  g.in({ at: [0, 82.9, 5.05], scale: [1.5, 0.5, 0.6] }, (s) => s.ball(0.62, [0, 0, 0], shade, 8));
  g.ball(0.5, [0, 84.7, 6], FOLD, 8);
  for (const x of [-1, 1]) {
    g.tube([face(x * 0.75, 87.8), face(x * 1.6, 88.3), face(x * 2.6, 87.9)], 0.12, shade, { smooth: true, sides: 5 });
    g.tube([face(x * 0.8, 86.5), face(x * 1.6, 86.15), face(x * 2.4, 86.55)], 0.17, shade, { smooth: true, sides: 5 });
  }
  g.in({ at: [0, 87, -1], scale: [1.08, 1.15, 1] }, (s) => s.ball(4.7, [0, 0, 0], FOLD, 14));
  g.lathe([[4.7, 0], [5.3, 1.4], [5.1, 3.4], [4, 5]], [0, 88.8, 0.4], { ...STONE, power: 0.55 }, 18);
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.35;
    g.ball(0.85, [Math.sin(a) * 5.3, 91 + Math.cos(a) * 1.4, 0.4 + Math.cos(a) * 5.2], { ...STONE, power: 0.6 }, 6);
  }
  g.box([6.4, 5, 5], [0, 93, 0], STONE);
  g.box([8.4, 0.8, 8.6], [0, 98, 0.4], { ...STONE, power: 0.6 });
  for (let i = 0; i < 6; i++) g.box([0.35, 2.2, 0.35], [-3.4 + i * 1.36, 95.8, 4.4], STONE);
}

/** 神像的平臺：石階、欄杆，前方兩側是斜面玻璃屋 */
function shrine(g: Pen) {
  g.box([210, 44, 150], [0, -34, 0], TERRACE);
  g.box([160, 9, 120], [0, 10, 0], TERRACE);
  g.box([128, 8, 108], [0, 19, 0], TERRACE);
  for (let i = 0; i < 13; i++) g.box([50, 24, 3.4], [0, -14 - i * 3.3, 76 + i * 3], { ...TERRACE, power: 0.4 });
  for (const s of [-1, 1]) {
    g.in({ at: [s * 80, 10, 58], scale: [s, 1, 1] }, (p) => p.extrude([[-22, 0], [22, 0], [14, 22]], 26, [0, 0, 0], { color: 0x4f7f90, light: 0x8fd6e8, power: 0.42, windows: { color: 0xc8f0ff, on: 0.8, size: [5, 5], power: 0.35 } }));
    for (let i = 0; i < 9; i++) g.box([1.6, 5, 1.6], [s * (30 + i * 9), 10, 74.5], TERRACE);
  }
  g.in({ at: [0, 27, 0], scale: 2.8 }, goddess);
  g.lamps([[-46, 31, 46], [46, 31, 46], [-64, 22, 56], [64, 22, 56]], 0xfff0d0, 4);
}

/** 芹壁的石屋：花崗石牆、小窗，屋頂平緩並壓著石塊 */
function stoneHouse(g: Pen, w: number, h: number, d: number, kind: number) {
  const tone = [0xb0a898, 0xa09a90, 0xbcae98, 0x928c86][kind % 4]!;
  g.box([w, h, d], [0, -6, 0], { color: tone, light: 0xffdcb4, power: 0.2 + (kind % 4) * 0.06 });
  const roof: Look = { color: 0x5a4c48, light: 0xffb27a, power: 0.12, wash: 'even' };
  if (kind % 5 < 3) g.cylinder(w * 0.75, w * 0.1, w * 0.2, [0, h - 6, 0], roof, 4);
  else g.gable(w * 1.04, w * 0.24, d * 1.08, [0, h - 6, 0], roof);
  const lit: Look = { color: 0x7a4a26, light: 0xffbe6e, power: 1.2, wash: 'even' };
  const rows = h > 21 ? 2 : 1;
  for (let j = 0; j < rows; j++) for (const x of [-0.28, 0.28]) if (g.random() < 0.72) g.box([w * 0.13, 4, 0.8], [x * w, h - 13.5 - j * 9, d / 2 + 0.3], lit);
  g.box([w * 0.16, 7, 0.8], [0, -1, d / 2 + 0.3], { color: 0x5a4030, light: 0xffb878, power: 0.35, wash: 'even' });
}

/** 東引島燈塔：白色圓塔，兩段塔身、環形欄杆、玻璃燈室與黑色圓頂 */
function lighthouse(g: Pen) {
  const white: Look = { color: 0xf6f6f2, light: 0xf2f4ff, power: 0.4 };
  const iron: Look = { color: 0x23262c, light: 0xbfd0ff, power: 0.16 };
  g.cylinder(15.5, 14, 34, [0, 0, 0], white, 28);
  g.lathe([[14, 34], [15.5, 36], [19, 39], [19, 41]], [0, 0, 0], { ...white, power: 0.46, wash: 'even' }, 28);
  g.cylinder(12.6, 12.2, 11, [0, 41, 0], white, 24);
  g.cylinder(11, 11, 14, [0, 52, 0], { color: 0xd0e8e8, light: 0xfff2c0, power: 0.8, wash: 'even' }, 20);
  for (let i = 0; i < 12; i++) g.bar([Math.cos((i / 12) * 6.283) * 11.3, 52, Math.sin((i / 12) * 6.283) * 11.3], [Math.cos((i / 12) * 6.283) * 11.3, 66, Math.sin((i / 12) * 6.283) * 11.3], 0.45, iron, 3);
  g.lathe([[13, 0], [12.4, 1.6], [10, 5], [6.4, 8], [4, 9], [3.6, 12], [0, 13.4]], [0, 66, 0], iron, 20);
  g.bar([0, 79, 0], [0, 89, 0], 0.7, iron);
  const rail = (r: number, y: number) => {
    for (const h of [3, 6]) g.tube(Array.from({ length: 24 }, (_, i): Vec3 => [Math.cos((i / 24) * 6.283) * r, y + h, Math.sin((i / 24) * 6.283) * r]), 0.4, white, { closed: true, sides: 3 });
    for (let i = 0; i < 24; i++) g.bar([Math.cos((i / 24) * 6.283) * r, y, Math.sin((i / 24) * 6.283) * r], [Math.cos((i / 24) * 6.283) * r, y + 6, Math.sin((i / 24) * 6.283) * r], 0.35, white, 3);
  };
  rail(18.4, 41);
  // 塔門與陡直的階梯
  g.box([8, 14, 4], [0, 22, 14], { color: 0x707880, light: 0xcfe0ff, power: 0.3 });
  for (let i = 0; i < 11; i++) g.box([11, 24 - i * 2.2, 3.6], [0, -2, 17 + i * 3.6], { color: 0x6a5a50, light: 0xffd0a0, power: 0.32 });
  for (const s of [-1, 1]) g.bar([s * 6, 27, 16], [s * 6, 4, 56], 0.8, iron);
  g.box([70, 19, 20], [56, -9, 2], { ...white, power: 0.3 });
  g.gable(74, 8, 24, [56, 10, 2], iron);
  for (let i = 0; i < 4; i++) g.box([4, 5, 1], [32 + i * 15, 1, 12.6], { color: 0x806040, light: 0xffc070, power: 1, wash: 'even' });
  // 沿著山徑的白牆
  for (let i = 0; i < 7; i++) g.in({ at: [-22 - i * 13, -3 - i * 1.5, 16 + i * 2], tilt: 6 }, (s) => s.box([14, 6, 2.4], [0, 0, 0], { ...white, power: 0.24 }));
  g.lamps([[0, 59, 0]], 0xfff4c8, 16);
}

/** hills 坡面上某個深度的高度 */
const slope = (crest: number, t: number) => (t < 0.45 ? (crest * 0.528 * t) / 0.45 : crest * (0.528 + (0.472 * (t - 0.45)) / 0.55));

export default city({
  sky: { horizon: 0x223e70 },
  echo: 'open',
  build(k) {
    const rock = 0x35404c;
    // 南竿：山頂平臺上的神像
    k.hills({ r: 868, depth: 90, ridge: [[-16, 0], [-12, 22], [-8, 42], [-4, 48], [3, 48], [7, 40], [12, 22], [15, 0]], rough: 0, color: rock });
    k.hills({ r: 1060, depth: 200, ridge: [[-22, 0], [-14, 60], [-8, 86], [0, 72], [8, 92], [15, 55], [21, 0]], rough: 0.06, seed: 9, color: 0x2a3b42 });
    k.at({ bearing: -2, r: 990, y: 48 }, shrine);
    k.trees({ from: -11, to: 8, count: 70, r: [905, 925], y: 14, size: [11, 19], color: 0x35604a, light: 0xd8e0a0, power: 0.1, clear: [[-4, 0]] });
    // 北竿芹壁：石屋順著山坡往上疊，中間夾著樹叢與石階路
    const ridge: Point[] = [[18, 0], [22, 92], [27, 150], [31, 178], [36, 232], [41, 214], [46, 172], [51, 150], [57, 84], [63, 0]];
    const crest = (b: number) => {
      const i = Math.max(1, ridge.findIndex((p) => p[0] >= b));
      const [p, q] = [ridge[i - 1]!, ridge[i]!];
      return p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
    };
    k.hills({ r: 868, depth: 360, ridge, rough: 0, color: 0x33453f });
    const spots: [number, number][] = [];
    const rand = k.random;
    for (let row = 0; row < 7; row++) {
      const t = 0.09 + row * 0.066;
      const [a, b] = [[23.5, 54], [25, 52], [26.5, 50], [29, 48.5], [29.5, 45], [32, 44], [34, 41]][row]! as [number, number];
      const n = Math.round((b - a) / 2.05);
      // 每一排前面的石砌駁坎，房子才像站在階地上
      for (let c = a - 0.6; c < b + 0.4; c += 1.15) {
        const r = 868 + 360 * t - 15;
        k.at({ bearing: c, r, y: slope(crest(c), Math.max(0, t - 0.042)) - 5, turn: (rand() - 0.5) * 10 }, (g) => g.box([19.5, 10 + rand() * 2.5, 4], [0, 0, 0], { color: 0x8f877a, light: 0xffcf9c, power: 0.1 + rand() * 0.09 }));
      }
      for (let i = 0; i < n; i++) {
        const bearing = a + ((b - a) * (i + 0.5 + (rand() - 0.5) * 0.3)) / n;
        const r = 868 + 360 * (t + (rand() - 0.5) * 0.02);
        if (rand() < 0.13 + row * 0.015) {
          spots.push([bearing, r]);
          continue;
        }
        const w = 19 + rand() * 9;
        k.at({ bearing, r, y: slope(crest(bearing), t) + 1, turn: (rand() - 0.5) * 34 }, (g) => stoneHouse(g, w, 18 + rand() * 11, w * 0.85, Math.floor(rand() * 20)));
        if (rand() < 0.5) k.at({ bearing: bearing + 0.95, r: r - 13, y: slope(crest(bearing), t) + 6 }, (g) => g.lamps([[0, 0, 0]], 0xffb45c, 3));
      }
    }
    for (let i = 0; i < 150; i++) {
      const bearing = 20 + rand() * 40;
      const t = 0.16 + rand() * 0.72;
      if (t < 0.56 && bearing > 24 && bearing < 53 - t * 14) continue;
      spots.push([bearing, 868 + 360 * t]);
    }
    for (const [b, r] of spots) k.trees({ from: b, to: b, count: 1, r: [r, r], y: slope(crest(b), (r - 868) / 360) - 3, size: [12, 21], color: 0x2c5040, light: 0xffb870, power: r < 1050 ? 0.05 : 0 });
    // 東引：懸崖上的燈塔
    k.hills({ r: 880, depth: 110, ridge: [[-62, 0], [-56, 40], [-50, 66], [-43, 84], [-36, 100], [-31, 106], [-26, 106], [-23, 92], [-20, 40], [-17, 0]], rough: 0.02, seed: 3, color: 0x3a4450 });
    k.hills({ r: 990, depth: 160, ridge: [[-66, 0], [-58, 60], [-46, 120], [-38, 106], [-30, 98], [-26, 50], [-24, 0]], rough: 0.05, seed: 6, color: 0x2a3a48, lights: 26 });
    k.at({ bearing: -31, r: 985, y: 103, scale: 1.55 }, lighthouse);
    // 遠近的離島
    k.hills({ from: -110, to: -66, r: 1700, height: 150, seed: 15, color: 0x20305a, lights: 30 });
    k.hills({ from: 62, to: 112, r: 1500, height: 170, seed: 25, color: 0x20325a, lights: 46 });
    k.hills({ from: -28, to: 26, r: 2300, height: 130, seed: 11, color: 0x20305c });
    k.land({ from: 122, to: 246, color: 0x2a3540 });
    k.hills({ from: 118, to: 250, r: 1330, height: 190, seed: 5, color: 0x243650, lights: 90 });
    k.blocks({ from: 128, to: 240, count: 46, height: [12, 26], width: [18, 30], roof: 'hip', roofColor: 0x5a4a46, colors: [0xa89a86, 0x96897a], windows: { on: 0.35, size: [7, 8] } });
    k.trees({ from: 124, to: 244, count: 70 });
    k.quay({ from: 124, to: 244, step: 4 });
    // 藍眼淚：岸邊浪頭上的藍光
    for (const [from, to] of [[-60, -19], [-15, 14], [20, 61]] as const)
      for (let line = 0; line < 7; line++) {
        const edge = (b: number) => 863 - line * (9 + line * 2.4) + Math.sin(b * 1.3 + line * 2) * 4;
        const lights: Vec3[] = [];
        const pos: number[] = [];
        // 浪頭往岸上微微立起來，從遠處平視才看得到一片藍光
        const at = (b: number, off: number): Vec3 => [Math.sin(b * 0.0174533) * (edge(b) + off), 0.5 + (off > 0 ? off * 0.5 : 0), -Math.cos(b * 0.0174533) * (edge(b) + off)];
        for (let b = from; b < to; b += 0.5) {
          // 浪頭斷斷續續，兩端收細
          const w = (x: number) => 5 * Math.max(0, Math.sin(x * 1.1 + line * 1.9) + 0.55 - line * 0.13);
          pos.push(...at(b, -w(b)), ...at(b + 0.5, -w(b + 0.5)), ...at(b, w(b)), ...at(b, w(b)), ...at(b + 0.5, -w(b + 0.5)), ...at(b + 0.5, w(b + 0.5)));
          if (w(b) > 1 && rand() < 0.3) lights.push([at(b, 0)[0], 1.4, at(b, 0)[2]]);
        }
        k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0x3a90ff, light: 0x2a8cff, power: 0.68 - line * 0.07, wash: 'even' });
        k.lamps(lights, 0x164892, 6 + rand() * 3);
      }
  },
});
