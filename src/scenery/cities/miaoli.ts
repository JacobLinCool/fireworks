import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const BRICK: Look = { color: 0xbc6c4e, light: 0xffb27a, power: 0.46 };
const STAIN: Look = { color: 0x6c5c54, light: 0xffbe8c, power: 0.34 };
// 拱腳高度、拱的半徑、柱身半寬、橋面高度
const [SPRING, R, HALF, TOP] = [92, 34, 13, 142];

/**
 * 斷橋的一根橋柱。left、right 是左右兩側還剩多少拱：1 是整半個拱，0 是整個掉光。
 * 地震後斷口參差不齊，用亂數做出磚塊剝落的邊緣。
 */
function pier(g: Pen, x: number, left: number, right: number, depth = 38) {
  const side = (keep: number): Point[] => {
    const a = keep * (Math.PI / 2);
    const pts: Point[] = [];
    for (let i = 0; i <= 8; i++) pts.push([HALF + R * (1 - Math.cos((a * i) / 8)), SPRING + R * Math.sin((a * i) / 8)]);
    const [ex, ey] = pts.at(-1)!;
    if (keep >= 1) pts.push([HALF + R, TOP]);
    else {
      const n = 6;
      for (let i = 1; i < n; i++) pts.push([Math.max(HALF - 3, ex + (i % 2 ? 4.4 : -2.6) * (0.5 + g.random() * 0.7) + (i / n) * 5), ey + ((TOP - ey) * i) / n]);
      pts.push([ex + 7, TOP]);
    }
    return pts;
  };
  const rightSide = side(right);
  const leftSide = side(left).map(([a, b]): Point => [-a, b]);
  g.in({ at: [x, 0, 0] }, (p) => {
    // 下半部的橋墩往下漸寬，長年水漬而發黑
    p.extrude([[-19, 0], [19, 0], [14.5, 78], [-14.5, 78]], depth + 10, [0, 0, 0], STAIN);
    p.box([33, 5, depth + 9], [0, 78, 0], { color: 0xb8ac9c, light: 0xffc890, power: 0.5, wash: 'even' });
    p.extrude([[-15.5, 83], [15.5, 83], [HALF, SPRING], [-HALF, SPRING]], depth + 4, [0, 0, 0], { ...BRICK, wash: 'even', power: 0.4 });
    p.extrude([...rightSide, ...leftSide.reverse()], depth, [0, 0, 0], { ...BRICK, wash: 'even', power: 0.34 });
    // 正面拱圈的立砌磚，顏色較淺
    for (const [keep, s] of [[right, 1], [left, -1]] as const) {
      const n = Math.round(keep * 9);
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / 9) * (Math.PI / 2), ((i + 0.82) / 9) * (Math.PI / 2)];
        const q = (t: number, r: number): Point => [s * (HALF + R - r * Math.cos(t)), SPRING + r * Math.sin(t)];
        p.extrude([q(a, R), q(b, R), q(b, R + 4.6), q(a, R + 4.6)], 1.4, [0, 0, depth / 2 + 0.6], { color: 0xd8a080, light: 0xffc090, power: 0.46, wash: 'even' });
      }
    }
    // 柱面中央突出的壁柱與頂端的線腳
    p.box([13, TOP - SPRING - 6, 3], [0, SPRING, depth / 2 + 1], { ...BRICK, power: 0.55 });
    const w2 = rightSide.at(-1)![0];
    const l = -(HALF + R * (1 - Math.cos(left * Math.PI / 2)) + (left < 1 ? 7 : 0));
    p.box([w2 - l - 3, 3, depth + 5], [(w2 + l) / 2, TOP - 7, 0], { color: 0xc88a68, light: 0xffb880, power: 0.42, wash: 'even' });
    for (let i = 0; i < 7; i++) if (p.random() < 0.72) p.box([(w2 - l) / 7.6, 2 + p.random() * 5, depth - 3], [l + ((i + 0.5) * (w2 - l)) / 7, TOP - 1, 0], { color: 0x8a5a48, light: 0xffb070, power: 0.24, wash: 'even' });
    // 磚面斑駁：剝落、發黑或補過的磚塊
    const patch = [0x7a4030, 0xd89070, 0x5a4038, 0xc87858, 0xe0b090];
    for (let i = 0; i < 46; i++) {
      const y = SPRING - 8 + p.random() * (TOP - SPRING);
      const reach = HALF + (y > SPRING ? R * (1 - Math.sqrt(Math.max(0, 1 - ((y - SPRING) / R) ** 2))) : 0) - 5;
      const px = (p.random() * 2 - 1) * Math.min(reach, HALF + R * 0.5);
      if (y > TOP - 10 || (px > 0 ? right : left) < 0.6 && Math.abs(px) > HALF) continue;
      p.box([3 + p.random() * 5, 1.6 + p.random() * 1.8, 1], [px, y, depth / 2 + (Math.abs(px) < 7 && y > SPRING ? 2.6 : 0.7)], { color: patch[Math.floor(p.random() * 5)]!, light: 0xffb27a, power: 0.1 + p.random() * 0.3, wash: 'even' });
    }
    // 橋墩上往下流的白色水漬與黑色水痕
    for (let i = 0; i < 15; i++) {
      const len = 12 + p.random() * 52;
      const px = (p.random() * 2 - 1) * 12.5;
      p.box([2 + p.random() * 4, len, 1], [px, 78 - len, depth / 2 + 5 + i * 0.14], i % 3 ? { color: 0xa89888, light: 0xffc8a0, power: 0.16 + p.random() * 0.12, wash: 'even' } : { color: 0x4a3c36, light: 0xffb27a, power: 0.12, wash: 'even' });
    }
    // 磚縫長出來的樹與草
    if (p.random() < 0.8) for (let i = 0; i < 3; i++) p.mesh(new THREE.IcosahedronGeometry(5 + p.random() * 4, 0), { color: 0x3a6a40, light: 0xffb870, power: 0.14 }, [(p.random() - 0.5) * 30, TOP + 4 + p.random() * 3, (p.random() - 0.5) * 18]);
  });
  // 地上的投射燈
  g.lamps([[x - 24, 3, 40], [x + 24, 3, 40]], 0xffc27a, 5);
}

/** 沿著橋柱往下爬的老樹根 */
function roots(g: Pen, x: number) {
  const bark: Look = { color: 0x6c6050, light: 0xffd0a0, power: 0.16, wash: 'even' };
  const sway = () => (g.random() - 0.5) * 9;
  for (let i = 0; i < 5; i++) {
    const s = (i - 2) * 4.4;
    const low = i % 2 ? 34 + g.random() * 26 : 0;
    g.tube([[x + s * 0.5, TOP + 2, 23], [x + s * 0.6 + sway(), 122, 23.5], [x + s * 0.4 + sway(), 98, 25], [x + s + sway(), 74, 28], [x + s * 0.9 + sway(), Math.max(low, 40), 28.5], [x + s * 1.4, low, 29.5]], 1.5 - i * 0.16, bark, { smooth: true, sides: 5, segments: 16 });
  }
}

/** 龍騰斷橋：左端還留著一孔完整的拱，其餘的拱都震斷了，只剩一根根頂著半截拱的橋柱與殘墩 */
function brokenBridge(g: Pen) {
  const step = 2 * (HALF + R);
  // 左端接山坡的橋臺
  g.extrude([[-30, 0], [28, 0], [28, SPRING], [31, SPRING + 30], [24, SPRING + 36], [10, SPRING + 30], [-4, SPRING + 38], [-30, SPRING + 20]], 44, [-step * 2.5 - 54, 0, 0], { ...STAIN, power: 0.3 });
  for (let i = 0; i < 26; i++) g.mesh(new THREE.IcosahedronGeometry(11 + g.random() * 9, 0), { color: 0x3a6a44, light: 0xffc890, power: 0.13 }, [-step * 2.5 - 100 + g.random() * 66, g.random() ** 1.4 * 125, (g.random() - 0.2) * 40]);
  pier(g, -step * 2.5 + 8, 0.75, 1);
  pier(g, -step * 1.5 + 8, 1, 0.52);
  roots(g, -step * 1.5 + 8);
  pier(g, -step * 0.5 + 8, 0.6, 0.46);
  // 中段倒下的殘墩
  g.extrude([[-20, 0], [20, 0], [15, 34], [6, 40], [2, 32], [-8, 44], [-16, 38]], 44, [step * 0.42, 0, 0], STAIN);
  g.in({ at: [step * 0.42 + 32, 0, 22], tilt: -24, turn: 20 }, (p) => p.box([26, 15, 20], [0, 0, 0], STAIN));
  pier(g, step * 1.3, 0.5, 0.68);
  pier(g, step * 2.3 + 6, 0.55, 0.62);
  g.extrude([[-18, 0], [22, 0], [22, 60], [14, 74], [4, 68], [-6, 80], [-14, 78]], 46, [step * 3.1, 0, 0], { ...STAIN, power: 0.36 });
}

const STEEL: Look = { color: 0x8a94a0, light: 0xbfd0f0, power: 0.26, wash: 'even' };

/** 一節車廂，長 20 公尺、朝 x */
function car(g: Pen, x: number, y: number, body: number, front = false) {
  const look: Look = { color: body, light: 0xffb070, power: 0.4, wash: 'even' };
  g.box([19, 3.4, 4], [x, y, 0], look);
  g.box([19, 2.2, 4], [x, y + 3.4, 0], { color: 0xf0e0c0, light: 0xffd890, power: 1.1, wash: 'even' });
  g.box([19.4, 0.9, 4.3], [x, y + 5.6, 0], { color: 0x9aa0a8, light: 0xffe0b0, power: 0.2 });
  for (let i = 0; i < 7; i++) g.box([0.9, 2.2, 4.2], [x - 9 + i * 3, y + 3.4, 0], look);
  if (front) g.lamps([[x - 10.5, y + 2, 1], [x - 10.5, y + 2, -1]], 0xfff0c8, 6);
}

/** 舊山線的鋼樑橋：高瘦的水泥圓墩撐著長長的鋼樑，列車正要過橋 */
function railBridge(g: Pen, spans: number, h: number) {
  const w = 74;
  const total = spans * w;
  for (let i = 0; i <= spans; i++) {
    const x = -total / 2 + i * w;
    g.cylinder(7.6, 4.4, h - 5, [x, 0, 0], { color: 0x9a9288, light: 0xffc890, power: 0.4 }, 12);
    g.box([12, 3, 12], [x, h - 6, 0], { color: 0xaaa298, light: 0xffc890, power: 0.25 });
  }
  for (const z of [-4, 4]) {
    g.box([total, 5.4, 1.2], [0, h - 3, z], STEEL);
    for (let i = 0; i < spans * 6; i++) g.box([0.9, 5.4, 1.8], [-total / 2 + (i + 0.5) * (total / spans / 6), h - 3, z], { ...STEEL, power: 0.4 });
    g.bar([-total / 2, h + 6, z * 1.6], [total / 2, h + 6, z * 1.6], 0.6, STEEL, 3);
  }
  g.box([total, 1, 13], [0, h + 2.4, 0], STEEL);
  g.in({ at: [30, h + 3.6, 0], scale: 1.55 }, (p) => { for (let i = 0; i < 5; i++) car(p, i * 20.6 - 40, 0, i % 2 ? 0xd8682c : 0xe07a34, i === 0); });
}

/** 蒸汽火車頭，朝 -x */
function steam(g: Pen) {
  const black: Look = { color: 0x343842, light: 0xffc890, power: 0.13, wash: 'even' };
  const red: Look = { color: 0xc03a28, light: 0xff6a40, power: 0.6, wash: 'even' };
  g.in({ at: [0, 5.6, 0], tilt: 90 }, (p) => p.cylinder(2.5, 2.5, 17, [0, -6, 0], black, 14));
  g.box([22, 1.2, 5.4], [0, 2.6, 0], red);
  g.cylinder(0.9, 1.2, 4, [-8, 8, 0], black, 10);
  g.dome(1.2, [-3, 8, 0], { color: 0xd8a840, light: 0xffc850, power: 0.7 }, 1.8, 10);
  g.dome(1.1, [1, 8, 0], black, 1.6, 10);
  g.box([6.4, 8, 5.4], [8.6, 3, 0], { ...black, windows: { color: 0xffc070, on: 1, size: [3.4, 4], power: 0.8 } });
  g.box([7.4, 0.8, 6.2], [8.6, 11, 0], black);
  g.box([10, 6, 5], [17.8, 2.6, 0], black);
  for (const z of [-2.5, 2.5]) {
    for (const x of [-7.6, -3, 1.6, 6.2]) g.in({ at: [x, 2.1, z], lean: 90 }, (p) => p.cylinder(2.1, 2.1, 0.7, [0, 0, 0], red, 12));
    g.bar([-7.6, 1.6, z * 1.3], [6.2, 1.6, z * 1.3], 0.4, { color: 0xd8dce0, light: 0xffffff, power: 0.6 }, 4);
  }
  g.lamps([[-11.6, 8.4, 0]], 0xfff0c0, 9);
}

/** 勝興車站：不用一根鐵釘的木造小站，入母屋黑瓦屋頂 */
function woodStation(g: Pen) {
  const wood: Look = { color: 0x7a5638, light: 0xffb060, power: 0.4, windows: { color: 0xffd08a, on: 0.72, size: [15, 22], power: 0.7 } };
  const tile: Look = { color: 0x3a404a, light: 0xffc890, power: 0.13, wash: 'even' };
  g.box([84, 4, 44], [0, 0, 0], { color: 0x8a8478, light: 0xffc080, power: 0.3 });
  g.box([66, 19, 26], [0, 4, -2], wood);
  g.eaves(84, 9, 46, [0, 21, 0], tile, { ridge: 0.62, lift: 0.6, curve: 1.05 });
  g.in({ at: [0, 26.6, 0] }, (p) => { p.gable(56, 14, 30, [0, 0, 0], tile); p.gable(52, 10.5, 24, [0, 1.4, 0], wood); p.box([58, 1.6, 2.6], [0, 13.2, 0], { ...tile, power: 0.3 }); }); // 入母屋：四坡屋簷上再接一段山形屋頂
  g.in({ at: [-14, 21, 14], turn: 90 }, (p) => p.gable(26, 9, 22, [0, 0, 0], tile)); // 入口的山牆
  for (let i = 0; i <= 6; i++) g.box([1.5, 17, 1.5], [-36 + i * 12, 4, 19], { color: 0x6a4a30, light: 0xffa850, power: 0.5 });
  g.string([-34, 18, 20], [34, 18, 20], 6, 0xffc070, 5);
}

export default city({
  sky: { horizon: 0x2a4066 },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x263a30 });
    // 一重重的丘陵，近的偏綠、遠的偏藍
    k.hills({ r: 2450, height: 520, seed: 31, color: 0x2a4068 });
    k.hills({ r: 1700, height: 300, seed: 8, color: 0x223c4c, lights: 60 });
    k.hills({ r: 1230, ridge: [[-98, 90], [-84, 150], [-70, 96], [-60, 150], [-50, 205], [-40, 130], [-30, 84], [-20, 104], [-8, 74], [4, 92], [16, 128], [26, 100], [36, 150], [48, 112], [60, 176], [74, 110], [88, 160], [98, 110]], color: 0x24443a, depth: 260, lights: 34, rough: 0.06 });
    k.at({ bearing: -2.5, r: 985, y: 4, turn: -20, scale: 1.18 }, brokenBridge);
    k.at({ bearing: -41, r: 1105, y: 4, turn: 6 }, (g) => railBridge(g, 9, 104));
    // 右邊的木造車站與蒸汽火車
    k.at({ bearing: 33, r: 965, y: 5, turn: 6, scale: 2.1 }, woodStation);
    k.at({ bearing: 33, r: 912, y: 5, turn: 2 }, (g) => {
      g.box([560, 5, 17], [40, 0, 0], { color: 0x6a665e, light: 0xffc080, power: 0.18 });
      for (const z of [-3.4, 3.4]) g.bar([-240, 6, z], [320, 6, z], 0.7, { color: 0xd8d4cc, light: 0xffd8a0, power: 0.7, wash: 'even' });
      g.in({ at: [-118, 6, 0], scale: 2.1 }, (p) => { steam(p); for (let i = 0; i < 4; i++) car(p, 34 + i * 20.6, 1.6, [0x2a4a88, 0x2a6a58][i % 2]!); });
    });
    // 五月雪：油桐花開滿樹冠，近處的打上燈
    const bloom = (count: number, from: number, to: number, r: readonly [number, number], size: readonly [number, number], power: number, y = 4) => {
      for (let i = 0; i < count; i++) k.at({ bearing: from + k.random() * (to - from), r: r[0] + k.random() * (r[1] - r[0]), y }, (g) => {
        const h = size[0] + k.random() * (size[1] - size[0]);
        g.cylinder(h * 0.05, h * 0.035, h * 0.55, [0, 0, 0], { color: 0x6a5a4c, light: 0xffc890, power }, 5);
        for (let c = 0; c < 4; c++) {
          const a = c * 1.7 + k.random();
          g.mesh(r[0] < 882 ? new THREE.SphereGeometry(h * (0.2 + k.random() * 0.07), 7, 5) : new THREE.IcosahedronGeometry(h * (0.2 + k.random() * 0.07), 0), c % 3 === 1 ? { color: 0x4a7a50, light: 0xd8ffb0, power: power * 0.45 } : { color: 0xf4f2ea, light: 0xfff4e4, power }, [Math.cos(a) * h * 0.2 * (c ? 1 : 0), h * (0.58 + (c ? 0.02 : 0.2)), Math.sin(a) * h * 0.2 * (c ? 1 : 0)]);
        }
      });
    };
    bloom(22, -20, 16, [880, 905], [17, 27], 0.32);
    bloom(46, -96, -20, [885, 1010], [18, 34], 0.26);
    bloom(24, 44, 96, [885, 1010], [18, 34], 0.26);
    bloom(9, 20, 28, [965, 1040], [24, 34], 0.28);
    // 落在水邊草地上的花瓣
    k.lamps(Array.from({ length: 150 }, (): Vec3 => { const a = ((-24 + k.random() * 46) * Math.PI) / 180; const r = 874 + k.random() * 40; return [Math.sin(a) * r, 6, -Math.cos(a) * r]; }), 0xb8c0c8, 1.5);
    // 山坳裡的客家村：灰瓦、白牆或紅磚的三合院與平房
    k.blocks({ from: -96, to: -24, count: 34, r: [905, 1090], height: [9, 19], width: [26, 46], colors: [0xb0a698, 0x9a5a42, 0xa89c8c], light: 0xffb070, power: 0.16, windows: { color: 0xffc880, on: 0.42, size: [6, 6] }, roof: 'gable', roofColor: 0x3a3438 });
    k.blocks({ from: 45, to: 98, count: 26, r: [905, 1120], height: [9, 20], width: [26, 46], colors: [0xb0a698, 0x9a5a42, 0xa89c8c], light: 0xffb070, power: 0.16, windows: { color: 0xffc880, on: 0.42, size: [6, 6] }, roof: 'gable', roofColor: 0x3a3438 });
    k.blocks({ from: 98, to: 262, count: 60, height: [10, 38], roof: 'gable', roofColor: 0x3a3438, windows: { color: 0xffc880, on: 0.4 } });
    k.trees({ count: 170, size: [12, 24], color: 0x24483a, clear: [[0, 48], [336, 360]] });
    k.trees({ from: -24, to: 48, count: 90, r: [1050, 1200], size: [18, 34], color: 0x3a6450, light: 0xffd0a0, power: 0.05 });
    k.quay({ step: 3.2, color: 0xffb870 });
  },
});
