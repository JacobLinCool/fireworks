import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const CREAM: Look = { color: 0xe2d3ae, light: 0xffdb9c, power: 0.5 };
const BRONZE: Look = { color: 0x7c6450, light: 0xe8b88c, power: 0.3 };

/** 射日塔：橢圓柱外覆直條格柵，正中央從下到上裂開一道縫，頂層是兩圈奶油色的觀景窗 */
function sunTower(g: Pen) {
  const [H, a, b] = [222, 62, 52];
  const at = (deg: number, k = 1): [number, number] => [Math.sin((deg * Math.PI) / 180) * a * k, Math.cos((deg * Math.PI) / 180) * b * k];
  const gap = 9; // 縫的半角
  // 圓形臺座與正門
  g.cylinder(98, 96, 8, [0, 0, 0], CREAM, 36);
  g.cylinder(80, 78, 16, [0, 8, 0], CREAM, 36);
  g.in({ at: [0, 0, 88] }, (s) => {
    s.arcade(44, 24, 18, 1, [0, 0, 0], { ...CREAM, power: 0.65 }, { open: 0.36, rise: 0.8 });
    s.box([18, 20, 1], [0, 0, -7], { color: 0x8a5a30, light: 0xffb060, power: 1, wash: 'even' });
    for (const x of [-34, 34]) s.box([30, 13, 16], [x, 0, -4], CREAM);
  });
  // 左右兩半的塔身，中間留空，看得到後面的天空
  const shell = (from: number, to: number, r: number, h: number, look: Look, y: number) => {
    const pos: number[] = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const [p, q] = [at(from + ((to - from) * i) / n, r), at(from + ((to - from) * (i + 1)) / n, r)];
      pos.push(p[0], 0, p[1], q[0], 0, q[1], p[0], h, p[1], p[0], h, p[1], q[0], 0, q[1], q[0], h, q[1]);
    }
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look, [0, y, 0]);
  };
  const body: Look = { color: 0x3e3430, light: 0xd8a070, power: 0.07, windows: { color: 0xffd9a0, on: 0.22, size: [9, 11], power: 0.7 } };
  for (const s of [0, 180]) {
    shell(gap + s, 180 - gap + s, 0.94, H, body, 24);
    for (let i = 0; i <= 38; i++) {
      const p = at(gap + s + ((180 - gap * 2) * i) / 38);
      g.box([1.5, H, 2.2], [p[0], 24, p[1]], BRONZE);
    }
  }
  for (let i = 1; i < 6; i++) for (const s of [0, 180]) shell(gap + s, 180 - gap + s, 0.985, 1.6, BRONZE, 24 + (i * H) / 6);
  // 縫的兩壁打亮，中間是神木年輪與太陽的鐵花窗
  const [sx, sz] = at(gap, 0.94);
  for (const s of [-1, 1]) g.box([1.4, H, sz * 2], [s * sx, 24, 0], { color: 0xe8d8b0, light: 0xffce80, power: 0.85, wash: 'up' });
  const iron: Look = { color: 0x6a4a30, light: 0xffb050, power: 0.5, wash: 'even' };
  let last: Vec3 = [0, 26, sz * 0.7];
  for (let y = 34; y < 24 + H - 44; y += 9) {
    const p: Vec3 = [(g.random() - 0.5) * sx * 1.2, y, sz * 0.7];
    g.bar(last, p, 1, iron);
    for (const s of [-1, 1]) g.bar(p, [s * sx, y + 8 + g.random() * 10, sz * 0.7], 0.7, iron, 3);
    last = p;
  }
  for (const y of [70, 130, 190]) g.tube(Array.from({ length: 10 }, (_, i): Vec3 => [Math.cos((i / 10) * 6.283) * 5.6, y + Math.sin((i / 10) * 6.283) * 5.6, sz * 0.72]), 1, { ...iron, power: 1 }, { closed: true });
  g.box([sx * 2 + 2, 36, sz * 1.7], [0, 24 + H - 34, 0], { color: 0xc8b890, light: 0xffb060, power: 0.26, wash: 'even' });
  // 觀景層：兩圈窗，最上面再一圈格柵
  let y = 24 + H;
  const ring = (r: number, h: number, look: Look) => {
    g.in({ at: [0, y, 0], scale: [a * r, 1, b * r] }, (s) => s.cylinder(1, 1, h, [0, 0, 0], look, 40));
    y += h;
  };
  const glass: Look = { color: 0x6fb0b8, light: 0xbfe8e0, power: 0.16, wash: 'even', windows: { color: 0xfff0cc, on: 0.75, size: [8, 14], power: 0.42 } };
  ring(1.02, 5, { ...CREAM, power: 0.42, wash: 'even' });
  ring(0.98, 12, glass);
  ring(1.02, 5, { ...CREAM, power: 0.42, wash: 'even' });
  ring(0.98, 12, glass);
  ring(1.02, 7, { ...CREAM, power: 0.42, wash: 'even' });
  for (let i = 0; i < 64; i++) { const p = at((i / 64) * 360); g.box([1.5, 20, 2], [p[0], y - 3, p[1]], BRONZE); }
  g.lamps([[0, y + 22, 0]], 0xff3b2a, 7, true);
}

/** 阿里山林鐵：木造高架棧橋，上面是蒸汽小火車與紅色車廂 */
function railway(g: Pen) {
  const wood: Look = { color: 0x8a6440, light: 0xffb060, power: 0.42 };
  const L = 330;
  const deck = 66;
  g.box([L, 3, 17], [0, deck, 0], wood);
  for (const z of [-4, 4]) g.box([L, 1.4, 1.4], [0, deck + 3, z], { color: 0xb0b0b8, light: 0xffd9a0, power: 0.6, wash: 'even' });
  for (let i = 0; i <= 16; i++) {
    const x = (i / 16 - 0.5) * L;
        for (const [t, f] of [[-7, -17], [7, 17], [-3, -6], [3, 6]] as const) g.bar([x, 0, f], [x, deck, t], 1.3, wood);
    for (let y = 8; y < deck; y += 15) {
      const w = 17 - (10 * y) / deck;
      g.bar([x, y, -w], [x, y, w], 0.9, wood);
    }
    g.bar([x, 0, -17], [x, deck, 7], 0.8, wood, 3);
    if (i < 16) for (const y of [6, 36]) for (const s of [-1, 1]) {
      // 兩層交叉斜撐，跟著橋墩往下張開
      const nx = x + L / 16;
      const w = (v: number) => s * (17 - (10 * v) / deck);
      g.bar([x, y, w(y)], [nx, y + 27, w(y + 27)], 0.7, wood, 3);
      g.bar([x, y + 27, w(y + 27)], [nx, y, w(y)], 0.7, wood, 3);
      g.bar([x, y + 28, w(y + 28)], [nx, y + 28, w(y + 28)], 0.9, wood, 3);
    }
  }
  g.string([-L / 2, deck - 2, 10], [L / 2, deck - 2, 10], 24, 0xffc070, 3);
  g.in({ at: [-6, deck + 4, 0] }, (s) => {
    const black: Look = { color: 0x3c4450, light: 0xb0c0e0, power: 0.1, wash: 'even' };
    const brass: Look = { color: 0xd8a040, light: 0xffc050, power: 0.9, wash: 'even' };
    // 火車頭朝左，鍋爐、煙囪、駕駛室
    s.in({ at: [-104, 0, 0] }, (e) => {
      e.box([48, 4, 11], [0, 4, 0], { color: 0xb03020, light: 0xff5030, power: 0.55, wash: 'even' });
      e.in({ at: [-24, 14, 0], tilt: -90 }, (c) => c.cylinder(6, 6, 32, [0, 0, 0], black, 12));
      e.cylinder(2, 3.4, 11, [-18, 19, 0], black, 10);
      e.dome(3, [-6, 19, 0], brass, 4, 8);
      e.box([15, 19, 13], [15, 8, 0], black);
      e.box([10, 7, 13.4], [15, 16, 0], { color: 0xffc870, light: 0xffc870, power: 1.1, wash: 'even' });
      e.box([19, 2, 16], [15, 27, 0], black);
      for (const x of [-18, -9, 0, 10, 19]) e.in({ at: [x, 4, 6], lean: 90 }, (w) => w.cylinder(4, 4, 1.5, [0, 0, 0], brass, 10));
      e.lamps([[-27, 16, 0]], 0xfff0c0, 11);
      for (let i = 0; i < 5; i++) e.ball(4 + i * 1.7, [-16 + i * 9, 36 + i * 6, 0], { color: 0xb8b8c8, light: 0xffd0a0, power: 0.2, wash: 'even' }, 7);
    });
    for (let i = 0; i < 4; i++)
      s.in({ at: [-46 + i * 47, 0, 0] }, (c) => {
        c.box([43, 17, 12], [0, 4, 0], { color: 0xc03428, light: 0xff5038, power: 0.5, wash: 'even' });
        for (let j = 0; j < 6; j++) c.box([5, 6.5, 12.6], [-17 + j * 6.8, 11, 0], { color: 0xffd890, light: 0xffd080, power: 1.1, wash: 'even' });
        c.box([45, 2.4, 14], [0, 21, 0], { color: 0xe8dcc0, light: 0xffe0b0, power: 0.5, wash: 'even' });
        for (const x of [-14, 14]) c.box([9, 4, 10], [x, 0, 0], { color: 0x22242c });
      });
  });
}

/** 神木：阿里山紅檜，樹幹粗壯又微微扭曲，中段光禿，樹冠分成幾團往旁邊攤開，樹梢枯成白枝 */
function sacredTree(g: Pen) {
  const bark: Look = { color: 0x745a48, light: 0xe8b488, power: 0.36 };
  const leaf: Look[] = [{ color: 0x2f5a40, light: 0xa8d078, power: 0.13 }, { color: 0x3c6a48, light: 0xb0d880, power: 0.2 }, { color: 0x274c3a, light: 0xa0c878, power: 0.08 }];
  const bend = (y: number) => 7 * Math.sin(y / 46);
  const ring: [number, number][] = [[30, 0], [19, 10], [15.5, 30], [14, 62], [12, 96], [8.5, 128], [4, 156]];
  for (let i = 1; i < ring.length; i++) {
    const [[r, y], [q, z]] = [ring[i - 1]!, ring[i]!];
    const geo = new THREE.CylinderGeometry(q, r, z - y, 11).translate(0, (z - y) / 2, 0);
    const p = geo.getAttribute('position');
    for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) + bend(y + p.getY(k)));
    g.mesh(geo, { ...bark, power: 0.3 - y * 0.0011, wash: 'even' }, [0, y, 0]);
  }
  for (let i = 0; i < 9; i++) { const a = i * 0.7; g.bar([Math.cos(a) * 32, 0, Math.sin(a) * 32], [Math.cos(a) * 11 + 3, 38, Math.sin(a) * 11], 3.6, bark, 5); }
  // 大枝往左右伸，長短不齊，葉子一團團壓在枝頭
  for (const [y, x, rise, size] of [[70, 44, 14, 15], [84, -56, 12, 18], [100, 58, 16, 19], [112, -36, 20, 17], [122, 34, 24, 18], [134, -44, 18, 16], [142, 18, 22, 16], [148, -14, 26, 14]] as const) {
    const end: Vec3 = [bend(y) + x, y + rise, (g.random() - 0.5) * 24];
    g.bar([bend(y), y - 6, 0], [bend(y) + x * 0.55, y + rise * 0.3, end[2] * 0.5], 2.6, bark, 5);
    g.bar([bend(y) + x * 0.55, y + rise * 0.3, end[2] * 0.5], end, 1.7, bark);
    for (let i = 0; i < 11; i++) {
      const s = size * (0.3 + g.random() * 0.42);
      g.in({ at: [end[0] + (g.random() - 0.5) * size * 2.6, end[1] + (g.random() - 0.4) * size * 1.5, end[2] + (g.random() - 0.5) * size * 1.6], turn: g.random() * 90, tilt: g.random() * 40 - 20, scale: [1.3, 0.72, 1.1] }, (c) => c.mesh(new THREE.IcosahedronGeometry(s, i % 3 ? 0 : 1), leaf[i % 3]!));
    }
  }
  for (const [x, y] of [[16, 192], [-10, 184], [3, 204], [-20, 172]] as const) g.bar([bend(148), 148, 0], [x, y, 0], 1.3, { ...bark, color: 0xb0a090 });
}

export default city({
  sky: { horizon: 0x2c3a68 },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x25332f });
    // 阿里山山脈層層疊疊，越遠越高
    k.hills({ r: 2500, height: 560, seed: 21, color: 0x2a3a68, from: -80, to: 110 });
    k.hills({ r: 1950, ridge: [[-70, 90], [-48, 240], [-34, 330], [-22, 230], [-8, 170], [8, 210], [20, 330], [31, 410], [40, 330], [52, 380], [66, 200], [90, 110]], rough: 0.05, color: 0x22355a, seed: 6 });
    k.hills({ from: 14, to: 66, r: 1240, height: 190, seed: 9, color: 0x1f3a3c, lights: 40 });
    k.hills({ from: 90, to: 270, r: 2300, height: 180, seed: 8, color: 0x22305a });
    k.at({ bearing: -4, r: 995, y: 5, scale: 1.2 }, sunTower);
    k.at({ bearing: 28, r: 1000, y: 5, scale: 1.12 }, railway);
    k.at({ bearing: -30, r: 985, y: 5, scale: 1.05 }, sacredTree);
    // 公園的樹圍著塔腳
    k.trees({ from: -24, to: 13, count: 150, r: [885, 1090], size: [16, 30], clear: [[-10.5, 2.5]], color: 0x23443a, light: 0xa8c070, power: 0.1 });
    k.trees({ from: -11, to: 3, count: 40, r: [1110, 1190], size: [20, 34], color: 0x23443a });
    k.trees({ from: 14, to: 50, count: 90, r: [885, 925], size: [12, 24], kind: 'pine', color: 0x234a3c });
    k.trees({ from: 14, to: 60, count: 120, r: [1060, 1230], size: [24, 46], kind: 'pine', color: 0x1f4238 });
    k.trees({ from: -46, to: -18, count: 90, r: [900, 1130], size: [22, 44], kind: 'pine', color: 0x1f4238, clear: [[-34, -26]] });
    k.blocks({ from: -105, to: -44, count: 66, r: [900, 1250], height: [14, 46], colors: [0x8a7a68, 0x6a5a54, 0x7a6e74, 0x54586a], windows: { color: 0xffcf90 } });
    k.blocks({ from: 54, to: 105, count: 56, r: [900, 1250], height: [14, 46], colors: [0x8a7a68, 0x6a5a54, 0x7a6e74, 0x54586a], windows: { color: 0xffcf90 } });
    k.blocks({ from: -30, to: 16, count: 40, r: [1240, 1480], height: [22, 70], windows: { color: 0xffcf90 } });
    k.blocks({ from: 105, to: 255, count: 64, height: [14, 44], roof: 'hip', roofColor: 0x5a3a34 });
    k.trees({ count: 80, from: 60, to: 310 });
    k.quay();
  },
});
