import * as THREE from 'three';
import { city, shoreline, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const STONE: Look = { color: 0xc8a880, light: 0xffc27c, power: 0.44 };
const RIB: Look = { color: 0xe4c89c, light: 0xffd090, power: 0.62 };
const SLOT: Look = { color: 0x5a3c22, light: 0xffa448, power: 0.22 };
const WHITE: Look = { color: 0xfff6e8, light: 0xfff0d8, power: 0.72, wash: 'even' };
const GLOW: Look = { color: 0xe0a050, light: 0xffb850, power: 0.8, wash: 'even' };

/** 塔身的半徑比例：底部幾乎垂直，越往上收得越快，像一根筍 */
const taper = (t: number) => 0.2 + 0.8 * (1 - t ** 1.75) ** 0.86;

/** 聖家堂的一座尖塔：旋轉體加上直向石肋，肋之間是一層層的百葉窗洞 */
function spire(g: Pen, [x, z]: Point, base: number, h: number, r: number, o: { ribs?: number; slots?: number; dim?: number; top?: (s: Pen) => void } = {}) {
  const n = o.ribs ?? 10;
  const steps = 7;
  // 後面的塔打得暗一點，前後排才分得開
  const dim = o.dim ?? 1;
  const wall = { ...STONE, power: STONE.power! * dim };
  const rib = { ...RIB, power: RIB.power! * dim };
  const at = (a: number, t: number, k = 1): Vec3 => [Math.sin(a) * r * taper(t) * k, base + (h - base) * t, Math.cos(a) * r * taper(t) * k];
  g.in({ at: [x, 0, z] }, (s) => {
    s.lathe([[r, 0], ...Array.from({ length: steps + 1 }, (_, i): Point => [r * taper(i / steps), base + ((h - base) * i) / steps]), [0, h + r * 0.1]], [0, 0, 0], wall, n * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      s.tube(Array.from({ length: 6 }, (_, k) => at(a, k / 5, 1.02)), r * 0.09, rib, { sides: 3 });
      const m = a + Math.PI / n;
      // 背面看不到，不做窗洞
      if (Math.cos(m) > -0.35)
        for (let k = 0; k < (o.slots ?? 6); k++) {
          const t = 0.06 + (k / (o.slots ?? 6)) * 0.86;
          const w = r * taper(t) * (2.7 / n);
          s.in({ at: at(m, t, 0.985), turn: (m * 180) / Math.PI }, (e) => e.box([w, ((h - base) / (o.slots ?? 6)) * 0.52, 0.5], [0, 0, 0], k % 3 === 1 ? { ...GLOW, power: 0.42 } : SLOT));
        }
    }
    s.in({ at: [0, h, 0] }, (e) => o.top?.(e));
  });
}

/** 使徒塔頂端的彩色馬賽克：像主教權杖的彎頭與圓盤 */
const mitre = (color: number) => (s: Pen) => {
  s.cylinder(1.5, 1, 4, [0, -1, 0], { color, light: 0xffb060, power: 0.8 }, 6);
  s.ball(1.5, [0, 4, 0], { color: 0xffe0a0, light: 0xffd070, power: 0.9 }, 7);
  s.in({ at: [0, 7.4, 0], lean: 90 }, (d) => d.cylinder(2.3, 2.3, 0.9, [0, -0.45, 0], { color: 0xf4ead8, light: 0xfff0d0, power: 0.5, wash: 'even' }, 8));
  s.cylinder(0.7, 0.1, 5, [0, 9, 0], { color, light: 0xffc060, power: 1 }, 5);
};

/** 聖家堂，由誕生立面看過去：中央是最高的耶穌塔，四座福音塔圍著它，前後各四座使徒塔，右側是聖母塔與後殿，左側是中殿 */
function sagrada(g: Pen) {
  // 中殿：兩層彩色玻璃窗，屋簷上一排排三角山牆與水果尖飾
  g.box([62, 48, 44], [-44, 0, 0], { ...STONE, power: 0.34 });
  g.box([60, 60, 24], [-44, 0, 0], { ...STONE, power: 0.3 });
  const fruit = [0xd84a30, 0xe8b030, 0x7ab048, 0xe07a30, 0xb04a80];
  for (let i = 0; i < 6; i++) {
    const x = -70 + i * 10.4;
    g.extrude([[-5, 0], [5, 0], [5, 9], [0, 19], [-5, 9]], 3, [x, 40, 22], STONE);
    g.cylinder(1, 0.6, 5, [x, 58, 22], RIB, 5);
    g.ball(1.7, [x, 64, 22], { color: fruit[i % 5]!, light: 0xffc890, power: 0.75 }, 7);
    g.box([1.5, 50, 3], [x - 5.2, 0, 23], RIB);
    g.cylinder(1.6, 0.1, 13, [x - 5.2, 50, 23], RIB, 5);
    for (const [y, h] of [[6, 14], [25, 13]] as const) {
      g.extrude([[-3, 0], [3, 0], [3, h * 0.7], [0, h], [-3, h * 0.7]], 0.6, [x, y, 22.4], { color: i < 3 ? 0x6a80a8 : 0xd89848, light: i < 3 ? 0x70b0ff : 0xffb050, power: 0.5, wash: 'even' });
      g.box([0.6, h * 0.86, 0.5], [x, y, 22.9], RIB);
      g.in({ at: [x, y + h * 0.66, 22.9], lean: 90 }, (d) => d.cylinder(1.9, 1.9, 0.5, [0, 0, 0], RIB, 8));
    }
    g.extrude([[-4.6, 0], [4.6, 0], [0, 10]], 24, [x, 60, 0], { ...STONE, power: 0.3 });
  }
  // 後殿：圍成半圓的尖塔與高窗
  g.cylinder(21, 20, 44, [29, 0, 0], STONE, 16);
  for (let i = 0; i < 9; i++) {
    const a = -0.2 + (i / 8) * 3.6;
    const [x, z] = [29 + Math.sin(a) * 21, Math.cos(a) * 21];
    g.cylinder(2, 1.5, 48, [x, 0, z], RIB, 6);
    g.cylinder(1.8, 0.1, 17, [x, 48, z], RIB, 6);
    g.in({ at: [29, 0, 0], turn: ((a + 0.22) * 180) / Math.PI }, (s) => s.extrude([[-2.6, 0], [2.6, 0], [2.6, 14], [0, 20], [-2.6, 14]], 0.6, [0, 16, 20], { color: 0x7a80b0, light: 0x80b0ff, power: 0.42, wash: 'even' }));
  }

  // 誕生立面：三座深凹的門廊，中間最高，頂上是翠綠的生命之樹
  g.extrude([[-25, 0], [25, 0], [25, 24], [21, 34], [17, 42], [13, 33], [9, 40], [4.5, 53], [0, 62], [-4.5, 53], [-9, 40], [-13, 33], [-17, 42], [-21, 34], [-25, 24]], 10, [0, 0, 29], { ...STONE, power: 0.36 });
  // 山牆與牆面上凹凸不平的石雕
  for (let i = 0; i < 74; i++) {
    const x = -23 + g.random() * 46;
    const top = Math.abs(x) < 9 ? 56 - Math.abs(x) * 2.4 : 36 - Math.abs(Math.abs(x) - 17) * 1.2;
    const y = 4 + g.random() * (top - 6);
    g.cylinder(0.7 + g.random() * 0.8, 0.2, 2 + g.random() * 3, [x, y, 34.2], g.random() < 0.6 ? { ...RIB, power: 0.5 } : { ...SLOT, power: 0.3 }, 4);
  }
  for (const [x, w, h] of [[0, 15, 44], [-15.4, 11, 32], [15.4, 11, 32]] as const) {
    for (const [k, z] of [[1, 34], [0.82, 35], [0.64, 35.6]] as const) {
      const gable: Point[] = Array.from({ length: 11 }, (_, i) => {
        const t = -1 + i / 5;
        return [t * (w / 2) * k, h * k * (1 - Math.abs(t) ** 1.7)];
      });
      g.extrude([[-(w / 2) * k, -0.1], ...gable, [(w / 2) * k, -0.1]], 1.4, [x, 0, z], k === 0.82 ? SLOT : k === 1 ? RIB : STONE);
    }
    g.box([w * 0.28, h * 0.26, 0.6], [x, 0, 36.6], GLOW);
    // 立面上密密麻麻的雕像
    for (let i = 0; i < 9; i++) {
      const y = 10 + g.random() * (h * 0.7);
      const half = (w / 2) * (1 - y / h) ** 0.6;
      g.cylinder(0.9, 0.4, 2.6, [x + (g.random() * 2 - 1) * half, y, 36.4], { ...RIB, power: 0.8 }, 5);
    }
  }
  g.lathe([[0, 0], [2.7, 3], [2.4, 8], [0, 17]], [0, 54, 35], { color: 0x4a8a50, light: 0x90e890, power: 0.55 }, 8);
  for (let i = 0; i < 8; i++) g.ball(0.7, [Math.sin(i * 2.4) * 2.3, 57 + i * 1.4, 35 + Math.cos(i * 2.4) * 2.3], WHITE, 5);
  for (const [x, h] of [[-20.4, 98], [-7.6, 107], [7.6, 107], [20.4, 98]] as const) {
    spire(g, [x, 29], 24, h, 4.6, { dim: 1.25, top: mitre(h > 100 ? 0xe08030 : 0xd84a38) });
    spire(g, [x, -29], 30, h + 5, 4.6, { ribs: 6, slots: 3, dim: 0.6, top: mitre(0xe8b040) });
  }
  g.box([46, 36, 12], [0, 0, -27], STONE);
  // 福音塔頂上是展翼的白色雕像
  for (const [x, z] of [[-12, 11], [12, 11], [-12, -11], [12, -11]] as const)
    spire(g, [x, z], 60, 127, 5.6, {
      ribs: 8,
      dim: 0.72,
      slots: 7,
      top: (s) => {
        s.ball(1.6, [0, 2, 0], WHITE, 6);
        s.extrude([[-0.9, -1], [0.9, -1], [2.2, 1], [3.3, 5.6], [2.9, 7.4], [1.3, 4.6], [0.9, 6], [0, 7], [-0.9, 6], [-1.3, 4.6], [-2.9, 7.4], [-3.3, 5.6], [-2.2, 1]], 1, [0, 1, 0], WHITE);
      },
    });
  // 聖母塔，頂上是發亮的星星
  spire(g, [33, 0], 44, 128, 6.8, {
    ribs: 9,
    dim: 0.85,
    slots: 8,
    top: (s) => {
      for (const a of [-1, 1]) s.cylinder(1.3, 0.3, 5, [a * 1.4, -1, 0], WHITE, 5);
      const star = Array.from({ length: 12 }, (_, i): Point => [Math.sin((i * Math.PI) / 6) * (i % 2 ? 1.9 : 5), 8 + Math.cos((i * Math.PI) / 6) * (i % 2 ? 1.9 : 5)]);
      s.extrude(star, 1.6, [0, 0, 0], { ...WHITE, power: 1 });
      s.lamps([[0, 8, 2]], 0xffffff, 6);
    },
  });
  // 耶穌塔與四臂十字架
  g.cylinder(15, 11, 34, [0, 40, 0], { ...STONE, power: 0.26 }, 12);
  spire(g, [0, 0], 66, 155, 9.2, {
    ribs: 12,
    slots: 9,
    dim: 0.85,
    top: (s) => {
      s.cylinder(3.6, 2.6, 3, [0, -2, 0], RIB, 8);
      s.box([3, 16.5, 3], [0, 0.6, 0], WHITE);
      s.box([13, 3, 3], [0, 7.6, 0], WHITE);
      s.box([3, 3, 13], [0, 7.6, 0], WHITE);
      for (const p of [[-7, 9.1, 0], [7, 9.1, 0], [0, 9.1, 7], [0, 18, 0]] as Vec3[]) s.ball(2.2, p, WHITE, 6);
      s.lamps([[0, 9, 5]], 0xffffff, 9);
    },
  });
}

/** 阿格巴塔：子彈形，外層玻璃一格格亮著紅、藍、紫光 */
function agbar(g: Pen) {
  const h = 144;
  const r = (t: number) => 19.6 * (t < 0.55 ? 0.94 + 0.06 * Math.sin((t / 0.55) * Math.PI) : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.452) ** 2.3)) * 0.94);
  const [rows, cols] = [36, 40];
  const groups: { look: Look; pos: number[] }[] = [
    { look: { color: 0x3058d8, light: 0x2a60ff, power: 0.62, wash: 'even' }, pos: [] },
    { look: { color: 0x50a0f0, light: 0x46a8ff, power: 0.7, wash: 'even' }, pos: [] },
    { look: { color: 0xe83850, light: 0xff2c50, power: 0.8, wash: 'even' }, pos: [] },
    { look: { color: 0xa040c8, light: 0xb838ff, power: 0.62, wash: 'even' }, pos: [] },
    { look: { color: 0x28304c, light: 0x2a3cb0, power: 0.18, wash: 'even' }, pos: [] },
  ];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (Math.cos(((i + 0.5) / cols) * Math.PI * 2) < -0.5) continue; // 背面看不到
      const p = (a: number, t: number): Vec3 => [Math.sin((a / cols) * Math.PI * 2) * r(t), t * h, Math.cos((a / cols) * Math.PI * 2) * r(t)];
      const t = j / rows;
      const [a, b, c, d] = [p(i, t), p(i + 0.93, t), p(i, t + 0.88 / rows), p(i + 0.93, t + 0.88 / rows)];
      // 紅色集中在下半部，往上轉成藍色
      const warm = Math.max(0, 0.72 - t * 1.05 + Math.sin(i * 0.55) * 0.16);
      const u = g.random();
      const k = u < 0.14 ? 4 : g.random() < warm ? (g.random() < 0.75 ? 2 : 3) : g.random() < 0.62 ? 0 : 1;
      groups[k]!.pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  for (const { look, pos } of groups) if (pos.length) g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  g.lathe(Array.from({ length: 13 }, (_, i): Point => [r(i / 12) * 0.95, (i / 12) * h]), [0, 0, 0], { color: 0x20263c }, 20);
  g.lamps([[0, h + 2, 0]], 0xff3b2a, 5, true);
}

/** 蒙特惠奇的國家宮：中央大圓頂、四座塔樓，前方是層層階梯與水瀑 */
function palau(g: Pen) {
  const wall: Look = { color: 0xdcc090, light: 0xffc468, power: 0.5 };
  const bright: Look = { color: 0xf0d8a8, light: 0xffd488, power: 0.75 };
  g.box([190, 30, 40], [0, 0, -10], wall);
  g.box([64, 40, 30], [0, 0, 6], wall);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) {
    g.box([1.2, 28, 1.4], [s * (34 + i * 4.8), 0, 10.4], bright);
    if (i < 12) g.box([2, 9, 0.4], [s * (36.4 + i * 4.8), 8, 10.2], { ...GLOW, power: 0.55 });
  }
  for (const y of [22, 29]) g.box([192, 1.4, 42], [0, y, -10], bright);
  // 中央立面：成對巨柱與三角楣
  for (const x of [-28, -22, -12, -7, 7, 12, 22, 28]) g.cylinder(1.4, 1.2, 28, [x, 5, 22], bright, 8);
  g.box([66, 2, 34], [0, 34, 6], bright);
  g.extrude([[-17, 0], [17, 0], [0, 7]], 5, [0, 36, 19], bright);
  for (const x of [-17, 0, 17]) g.extrude([[-3.4, 0], [3.4, 0], [3.4, 12], [0, 16], [-3.4, 12]], 0.6, [x, 8, 21.2], GLOW);
  const domed = (s: Pen, r: number, y: number) => {
    s.cylinder(r, r, r * 0.9, [0, y, 0], wall, 16);
    for (let i = 0; i < 12; i++) s.box([r * 0.16, r * 0.9, r * 0.16], [Math.cos((i * Math.PI) / 6) * r * 1.05, y, Math.sin((i * Math.PI) / 6) * r * 1.05], bright);
    s.cylinder(r * 1.12, r * 1.12, r * 0.1, [0, y + r * 0.9, 0], bright, 16);
    s.dome(r, [0, y + r, 0], { color: 0xb8a078, light: 0xffc870, power: 0.4 }, r * 1.05, 16);
    s.lathe([[r * 0.26, 0], [r * 0.24, r * 0.4], [r * 0.3, r * 0.44], [r * 0.12, r * 0.72], [0, r * 1.05]], [0, y + r * 2.02, 0], bright, 8);
  };
  g.box([42, 14, 42], [0, 36, -14], wall);
  g.in({ at: [0, 0, -14] }, (s) => domed(s, 17, 50));
  // 內側兩座高塔，層層縮小
  for (const x of [-52, 52]) {
    g.box([14, 48, 14], [x, 0, -6], wall);
    g.box([15.4, 1.2, 15.4], [x, 48, -6], bright);
    g.box([10, 13, 10], [x, 49, -6], bright);
    g.cylinder(4.4, 4, 9, [x, 62, -6], wall, 8);
    g.cylinder(4.4, 0.2, 13, [x, 71, -6], bright, 8);
  }
  for (const x of [-88, 88]) g.in({ at: [x, 0, -4] }, (s) => {
    s.box([19, 36, 19], [0, 0, 0], wall);
    domed(s, 7.6, 36);
  });
  // 撐住整座宮殿的寬基座，再往下才是階梯、平台與水瀑
  g.box([204, 44, 56], [0, -44, -6], { ...wall, color: 0xa89470, power: 0.16 });
  g.box([206, 1.4, 58], [0, -1, -6], bright);
  for (let i = 0; i < 4; i++) {
    g.box([110 + i * 10, 10, 14], [0, -10 - i * 10, 30 + i * 13], { ...wall, power: 0.3 });
    g.box([16, 9, 0.8], [0, -10 - i * 10, 37.4 + i * 13], { color: 0xbfe8ff, light: 0x9fdcff, power: 0.9, wash: 'even' });
    g.string([-52 - i * 5, 2 - i * 10, 36 + i * 13], [52 + i * 5, 2 - i * 10, 36 + i * 13], 12, 0xffd890, 3);
  }
}

/** 奎爾公園的門房：石牆、起伏的馬賽克屋頂，其中一座有藍白格的高塔 */
function guell(g: Pen) {
  const wall: Look = { color: 0xb88858, light: 0xffb870, power: 0.5 };
  const tile: Look = { color: 0xf0e4d4, light: 0xffeacc, power: 0.6 };
  const house = (s: Pen, w: number) => {
    s.lathe([[w * 0.56, 0], [w * 0.52, 6], [w * 0.5, 12]], [0, 0, 0], wall, 12);
    for (let i = 0; i < 6; i++) s.in({ turn: -60 + i * 24 }, (e) => e.box([1.7, 4, 0.6], [0, 5, w * 0.52], GLOW));
    // 波浪邊的屋簷與薑餅般的屋頂
    for (let i = 0; i < 12; i++) s.ball(1.6, [Math.sin(i * 0.5236) * w * 0.52, 12.4 + (i % 2) * 1.2, Math.cos(i * 0.5236) * w * 0.52], tile, 6);
    s.lathe([[w * 0.55, 0], [w * 0.5, 2.6], [w * 0.34, 5], [w * 0.2, 9], [w * 0.1, 11]], [0, 12, 0], { color: 0xb8927a, light: 0xffd0a8, power: 0.42 }, 12);
    for (let i = 0; i < 9; i++) s.ball(0.8, [Math.sin(i * 1.94) * w * (0.46 - (i % 3) * 0.09), 14.4 + (i % 3) * 2, Math.cos(i * 1.94) * w * (0.46 - (i % 3) * 0.09)], tile, 5);
  };
  g.in({ at: [-21, 0, 0] }, (s) => {
    house(s, 20);
    // 藍白相間的塔，用一格格色塊排成
    for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) s.in({ turn: i * 45 }, (e) => e.box([1.55, 1.8, 0.8], [0, 17 + j * 1.8, 1.7 - j * 0.05], (i + j) % 2 ? { color: 0x3a6ad0, light: 0x5a90ff, power: 0.6, wash: 'even' } : { ...tile, wash: 'even' }));
    s.lathe([[2.4, 0], [2, 1.6], [0.5, 4.6]], [0, 33.2, 0], tile, 8);
    s.box([0.7, 5, 0.7], [0, 37, 0], WHITE);
    s.box([3.4, 0.7, 0.7], [0, 39.4, 0], WHITE);
    s.box([0.7, 0.7, 3.4], [0, 39.4, 0], WHITE);
  });
  g.in({ at: [21, 0, 0], scale: 0.95 }, (s) => {
    house(s, 22);
    s.lathe([[2.2, 0], [3.8, 1.6], [3.4, 3.6], [0, 5]], [0, 22.6, 0], { color: 0xd84a38, light: 0xff8a68, power: 0.6 }, 8); // 蘑菇形的頂飾
  });
  // 兩座門房後方的石階與百柱廳
  g.in({ at: [0, 9, -46] }, (s) => {
    for (let i = 0; i < 9; i++) s.cylinder(1.5, 1.3, 15, [-24 + i * 6, 0, 0], tile, 7);
    s.box([54, 14, 0.6], [0, 0, -5], { ...GLOW, power: 0.55 });
    s.box([56, 3, 16], [0, 15, -5], tile);
    const bench = [0x4a90d0, 0xe8b040, 0x58a868, 0xd86048, 0xf0e8d8];
    for (let i = 0; i < 18; i++) s.cylinder(2, 2, 2.4, [-26 + i * 3.06, 18, 2 + Math.sin(i * 1.05) * 1.6], { color: bench[i % 5]!, light: 0xffe0b8, power: 0.6, wash: 'even' }, 6);
    s.box([14, 9, 30], [0, -9, 16], { ...tile, power: 0.34 });
  });
}

/** 海邊的帆形飯店：一側筆直、一側是帆的弧線 */
function sail(g: Pen) {
  const curve = Array.from({ length: 13 }, (_, i): Point => {
    const t = i / 12;
    return [34 - 40 * t ** 2.6, 8 + t * 92];
  });
  g.extrude([[-20, 8], ...curve, [-20, 100]], 22, [0, 0, 0], { color: 0x5a7ea8, light: 0x7ab8f0, power: 0.26, wash: 'down', windows: { color: 0xe8f4ff, on: 0.5, size: [4.4, 5], power: 0.55 } });
  g.tube(curve.map(([x, y]): Vec3 => [x, y, 11.4]), 0.8, { color: 0xe0f0ff, light: 0xc0e4ff, power: 1, wash: 'even' });
  g.box([26, 92, 18], [-26, 8, 0], { color: 0x8ea0b8, light: 0xb0d0f0, power: 0.2, windows: { on: 0.35, size: [5, 5] } });
  g.box([110, 9, 34], [0, 0, 0], { color: 0xc8ccd4, light: 0xffe0b0, power: 0.4, windows: { on: 0.8, size: [7, 7] } });
}

/** 擴展區街廓：四角截成斜角、樓高一致的方形街區 */
function eixample(k: Kit, bearing: number, r: number, w: number) {
  const rand = k.random;
  const c = w * 0.2;
  const colors = [0xd8b48c, 0xe0c4a0, 0xc89c78, 0xd0a890, 0xc8b89c];
  const h = 30 + Math.floor(rand() * 3) * 3;
  const [a, d] = [w / 2, w / 2 - c];
  k.at({ bearing, r, y: 4 }, (g) => {
    g.in({ at: [0, 0, 0], lean: -90 }, (s) => s.extrude([[-a, -d], [-d, -a], [d, -a], [a, -d], [a, d], [d, a], [-d, a], [-a, d]], h, [0, 0, h / 2], { color: colors[Math.floor(rand() * 5)]!, light: 0xffb870, power: 0.2, wash: 'even', windows: { color: 0xffcf88, on: 0.32 + rand() * 0.16, size: [4.6, 6], power: 0.75 } }));
    g.box([w * 0.4, 5, w * 0.3], [(rand() - 0.5) * w * 0.4, h, 0], { color: 0xb89878, windows: { on: 0.5 } });
  });
}

export default city({
  sky: { horizon: 0x2a3b6c },
  echo: 'open',
  build(k) {
    const ground = { color: 0x363338 };
    k.land({ from: -112, to: 57, ...ground });
    k.land({ from: 122, to: 248, ...ground });
    // 科爾塞羅拉山脈，山頂是提維達沃教堂與通訊塔
    k.hills({ r: 2050, depth: 330, ridge: [[-126, 0], [-108, 90], [-80, 180], [-52, 230], [-34, 270], [-18, 390], [-12, 372], [-4, 290], [14, 240], [34, 170], [52, 80], [64, 20]], rough: 0.02, color: 0x28335a, lights: 90 });
    k.at({ bearing: -18, r: 2350, y: 372 }, (g) => {
      const w: Look = { color: 0xf0dcb0, light: 0xffd890, power: 0.9 };
      g.box([46, 34, 40], [0, 0, 0], w);
      g.box([22, 62, 22], [0, 0, 0], w);
      for (const x of [-20, 20]) g.cylinder(5, 1, 58, [x, 0, 0], w, 6);
      g.cylinder(9, 1, 34, [0, 62, 0], w, 8);
    });
    k.at({ bearing: -9.5, r: 2320, y: 320 }, (g) => {
      g.cylinder(4, 2, 150, [0, 0, 0], { color: 0xd8dce8, light: 0xffffff, power: 0.6 }, 6);
      g.box([22, 34, 22], [0, 66, 0], { color: 0xc8d0e0, light: 0xd0e0ff, power: 0.7 });
      g.lamps([[0, 152, 0]], 0xff3b2a, 12, true);
    });

    k.at({ bearing: 1, r: 1035, y: 5, turn: 10, scale: 2.2 }, sagrada);
    k.at({ bearing: -25, r: 1010, y: 5, scale: 1.55 }, agbar);
    // 蒙特惠奇山
    k.hills({ r: 900, depth: 210, ridge: [[20, 10], [24, 48], [28, 76], [36, 80], [42, 66], [47, 30], [50, 8]], rough: 0.01, color: 0x35503c, lights: 14 });
    k.at({ bearing: 32, r: 1085, y: 74, turn: -4, scale: 1.4 }, palau);
    k.trees({ from: 23, to: 28.5, count: 20, r: [955, 1010], y: 26, size: [14, 24], color: 0x3a6044, light: 0xffc070, power: 0.12 });
    k.trees({ from: 36, to: 47, count: 22, r: [945, 1010], y: 26, size: [14, 24], color: 0x3a6044, light: 0xffc070, power: 0.12 });
    // 奎爾公園的山坡
    k.hills({ r: 890, depth: 190, ridge: [[-62, 8], [-57, 40], [-51, 58], [-45, 56], [-39, 36], [-34, 8]], rough: 0.01, color: 0x4a4a38, lights: 12 });
    k.at({ bearing: -48, r: 985, y: 34, turn: 6, scale: 2.7 }, guell);
    k.trees({ from: -58, to: -53.5, count: 7, r: [960, 1040], y: 30, kind: 'pine', size: [18, 30], color: 0x31543c });
    k.trees({ from: -42.5, to: -37, count: 8, r: [960, 1040], y: 28, kind: 'pine', size: [18, 30], color: 0x31543c });
    // 山腳的魔幻噴泉，低矮的彩色水柱
    k.at({ bearing: 32, r: 893, y: 5 }, (g) => {
      const colors = [0xff5aa0, 0xffb040, 0x50c0ff, 0xb070ff];
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const ring = i % 2 ? 1 : 0.6;
        g.cylinder(1.5, 0.5, ring < 1 ? 26 : 14, [Math.cos(a) * 40 * ring, 0, Math.sin(a) * 11 * ring], { color: 0xffffff, light: colors[i % 4]!, power: 0.95, wash: 'up' }, 5);
      }
      g.cylinder(4, 1, 34, [0, 0, 0], { color: 0xffffff, light: 0xffd890, power: 0.9 }, 7);
    });

    const grid = (from: number, to: number, r: (b: number) => number, clear: Point[]) => {
      const stops = [from, ...clear.flat(), to];
      for (let i = 0; i < stops.length; i += 2) {
        const [a, b] = [stops[i]!, stops[i + 1]!];
        const n = Math.max(1, Math.round((b - a) / (3500 / r(a))));
        for (let j = 0; j < n; j++) {
          const m = a + ((j + 0.5) * (b - a)) / n;
          eixample(k, m, r(m), (((b - a) / n) * Math.PI * r(m)) / 180 - 10);
        }
      }
    };
    grid(-112, 50, (b) => shoreline(b) + 48, [[-62, -34], [-28, -22], [-9.5, 9.5], [21, 47.5]]);
    grid(-112, 52, (b) => shoreline(b) + 128, [[-60, -36], [-28, -22], [-9.5, 9.5], [21, 47.5]]);
    grid(-84, 20, () => 1100, [[-60, -36], [-27, -23], [-8, 8]]);
    grid(-22, 24, () => 1185, []);
    grid(-60, 60, () => 1275, [[24, 44]]);
    grid(124, 246, (b) => shoreline(b) + 48, []);
    // 奧運港的一對高樓，其中一座外面包著白色鋼架
    k.at({ bearing: 53, r: 985, y: 5 }, (g) => {
      const glass: Look = { color: 0x3e5878, light: 0x70a8e0, power: 0.14, windows: { color: 0xeaf2ff, on: 0.45, size: [4.4, 4.6], power: 0.6 } };
      g.box([32, 176, 32], [-34, 0, 0], glass);
      const steel: Look = { color: 0xe8f0fa, light: 0xd8ecff, power: 0.6, wash: 'even' };
      for (const x of [-53, -34, -15]) g.bar([x, 0, 19], [x, 180, 19], 0.9, steel);
      for (let i = 0; i < 6; i++) {
        g.bar([-53, i * 30, 19], [-34, i * 30 + 30, 19], 0.7, steel, 3);
        g.bar([-15, i * 30, 19], [-34, i * 30 + 30, 19], 0.7, steel, 3);
        g.bar([-53, i * 30 + 30, 19], [-15, i * 30 + 30, 19], 0.7, steel, 3);
      }
      g.box([32, 176, 32], [22, 0, -10], { ...glass, color: 0x46586e });
      g.lamps([[-34, 184, 0], [22, 180, -10]], 0xff3b2a, 6, true);
    });
    k.at({ bearing: 62, r: 955, y: 5, turn: -10, scale: 1.65 }, (g) => {
      sail(g);
      g.box([128, 4, 70], [0, -4, -4], { color: 0x4a4644, light: 0xffc890, power: 0.12 });
    });
    // 海灘與防波堤，外面就是地中海
    k.at({ bearing: 57, r: 880 }, (g) => g.in({ scale: [1, 1, 0.2] }, (s) => s.cylinder(130, 124, 3.4, [0, -1, 0], { color: 0xa08862, light: 0xffc890, power: 0.16 }, 24)));
    k.trees({ from: 48, to: 58, count: 12, r: [872, 890], kind: 'palm', size: [14, 21], color: 0x3f7a4c, light: 0xffc070, power: 0.3 });
    k.trees({ from: -34, to: 20, count: 14, r: [876, 886], kind: 'palm', size: [14, 20], color: 0x3f7a4c, light: 0xffc070, power: 0.3 });
    k.trees({ from: -110, to: -62, count: 22 });
    k.quay({ from: -112, to: 56 });
    k.quay({ from: 122, to: 247 });
    // 港外的帆船，桅杆不高
    for (const [b, r, t] of [[72, 760, 20], [80, 820, -30], [90, 740, 50], [58, 720, -10], [15, 740, 30], [-30, 750, -20]] as const)
      k.at({ bearing: b, r, turn: t }, (g) => {
        g.extrude([[-9, 2.6], [-7, 0], [7, 0], [10, 3]], 4, [0, 0, 0], { color: 0xf0f0f4, light: 0xfff0d8, power: 0.5 });
        g.bar([0, 2, 0], [0, 22, 0], 0.4, { color: 0xffffff, light: 0xffffff, power: 0.5 });
        g.lamps([[0, 22.5, 0]], 0xffffff, 2.6);
        g.lamps([[8, 5, 0]], 0xffc880, 2.4);
      });
  },
});
