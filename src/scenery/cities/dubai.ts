import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const GLASS: Look = { color: 0x7a90a8, light: 0xa8ccf0, power: 0.26, wash: 'even', windows: { color: 0xf4f8ff, on: 0.46, size: [2.6, 4.4], power: 0.5 } };
const FIN: Look = { color: 0xd8e4f0, light: 0xd4e8ff, power: 0.62, wash: 'even' };
const BAND: Look = { color: 0xffffff, light: 0xf0f6ff, power: 1.1, wash: 'even' };
const GOLD: Look = { color: 0xf0c060, light: 0xffc048, power: 0.8, wash: 'even' };
const SAND: Look = { color: 0xd8b888, light: 0xffc888, power: 0.36 };

/** 哈里發塔：三瓣圍著六角核心，依螺旋順序一瓣一瓣退縮，最後只剩細長尖頂 */
function burjKhalifa(g: Pen) {
  const tiers = 9;
  const height = (wing: number, j: number) => 26 + ((j * 3 + wing + 1) / (tiers * 3)) * 262;
  for (let wing = 0; wing < 3; wing++)
    g.in({ turn: wing * 120 + 60 }, (s) => {
      let y = 0;
      for (let j = 0; j < tiers; j++) {
        const top = height(wing, j);
        const l = 33.5 * (1 - j / (tiers + 0.7)) ** 0.92;
        const w = 11.5 - j * 0.45;
        const h = top - y;
        s.box([w, h, l - w / 2], [0, y, (l - w / 2) / 2], GLASS);
        s.cylinder(w / 2, w / 2, h, [0, y, l - w / 2], GLASS, 8);
        // 直向的鋼鰭片，以及每個退縮平台的光環
        for (const a of [-70, -25, 25, 70]) {
          const r = (a * Math.PI) / 180;
          s.box([0.55, h, 0.55], [Math.sin(r) * (w / 2 + 0.2), y, l - w / 2 + Math.cos(r) * (w / 2 + 0.2)], FIN);
        }
        for (const x of [-1, 1]) for (let z = 7; z < l - w / 2; z += 6) s.box([0.5, h, 0.5], [x * (w / 2 + 0.1), y, z], FIN);
        s.cylinder(w / 2 + 0.5, w / 2 + 0.5, 1, [0, top - 0.4, l - w / 2], BAND, 12);
        s.box([w + 0.8, 0.9, 1.2], [0, top - 0.4, l - w / 2], BAND);
        y = top;
      }
      // 設備層的深色橫帶
      for (const t of [64, 128, 192]) {
        const j = Math.max(0, Array.from({ length: tiers }, (_, i) => i).findIndex((i) => height(wing, i) > t));
        const l = 33.5 * (1 - j / (tiers + 0.7)) ** 0.92;
        s.box([12 - j * 0.45, 3, l * 0.9], [0, t, l * 0.45], { color: 0x283444, light: 0x80b0e0, power: 0.12, wash: 'even' });
      }
    });
  g.cylinder(8.4, 7, 306, [0, 0, 0], GLASS, 6);
  for (const [r0, r1, y, h] of [[6.6, 5.8, 306, 18], [4.8, 4.2, 324, 17], [3.4, 2.8, 341, 16]] as const) {
    g.cylinder(r0, r1, h, [0, y, 0], { ...GLASS, windows: undefined, power: 0.42 }, 10);
    g.cylinder(r1 + 0.5, r1 + 0.5, 1, [0, y + h - 0.5, 0], BAND, 10);
    for (let i = 0; i < 6; i++) g.box([0.5, h, 0.5], [Math.sin(i * 1.047) * r0, y, Math.cos(i * 1.047) * r0], FIN);
  }
  g.cylinder(2, 1.3, 28, [0, 357, 0], { ...FIN, power: 0.8 }, 8);
  g.cylinder(1.1, 0.4, 33, [0, 385, 0], { ...FIN, power: 1 }, 6);
  g.lamps([[0, 419, 0]], 0xff3b2a, 5, true);
  g.lamps([[0, 340, 6], [0, 288, 9]], 0xffffff, 5, true);
  // 三瓣形的裙樓與入口
  for (let wing = 0; wing < 3; wing++) g.in({ turn: wing * 120 + 60 }, (s) => {
    s.box([22, 11, 44], [0, 0, 20], { ...SAND, windows: { on: 0.8, size: [4, 5] } });
    s.cylinder(11, 11, 11, [0, 0, 42], { ...SAND, windows: { on: 0.8, size: [4, 5] } }, 14);
    s.cylinder(11.6, 11.6, 0.8, [0, 11, 42], BAND, 14);
  });
}

/** 帆船飯店：兩片翼牆在背後的桅杆相接，中間繃著白色的帆面 */
function burjAlArab(g: Pen) {
  const h = 200;
  const steel: Look = { color: 0xf0f4fa, light: 0xe0f0ff, power: 0.75, wash: 'even' };
  // 帆的弧線：由頂端的桅杆往外鼓，再收回到底部
  const reach = (t: number) => 74 * Math.max(0.02, 1 - t ** 1.9) ** 0.72 * (0.93 + 0.07 * Math.min(1, t * 5));
  const spread = 0.52;
  const n = 18;
  const at = (side: number, t: number, k = 1): Vec3 => [side * Math.sin(spread) * reach(t) * k, 12 + t * h, Math.cos(spread) * reach(t) * k];
  // 白帆：兩片翼牆前緣之間往外鼓的布面，一條條橫肋分開
  const m = 8;
  const bulge = (u: number, t: number): Vec3 => {
    const a = (u * 2 - 1) * spread;
    const r = reach(t) * (1 + 0.1 * Math.cos((u - 0.5) * Math.PI));
    return [Math.sin(a) * r, 12 + t * h, Math.cos(a) * r];
  };
  const strip = (from: number, to: number, look: Look, t0: number, t1: number) => {
    const pos: number[] = [];
    for (let i = from; i < to; i++) {
      const [a, b, c, d] = [bulge(i / m, t0), bulge((i + 1) / m, t0), bulge(i / m, t1), bulge((i + 1) / m, t1)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  };
  const hues = [0x4a7cff, 0x5a90ff, 0x6fb0ff, 0x86d0ff, 0x9fe8ff, 0xb8f4ff];
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 0.86) / n];
    strip(0, m, { color: 0xf0f4fa, light: hues[Math.floor((i / n) * 6)]!, power: 0.66, wash: 'even' }, t0, t1);
    strip(0, m, { color: 0x6078a0, light: 0x90b8f0, power: 0.35, wash: 'even' }, t1, (i + 1) / n);
  }
  for (const s of [-1, 1]) {
    // 客房翼牆
    const pos: number[] = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(s, i / n), at(s, (i + 1) / n)];
      const [c, d]: [Vec3, Vec3] = [[0, a[1], 0], [0, b[1], 0]];
      pos.push(...c, ...a, ...d, ...d, ...a, ...b);
    }
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0x6a84a8, light: 0x80b8ff, power: 0.3, wash: 'even', windows: { color: 0xfff0d0, on: 0.5, size: [5, 6], power: 0.6 } });
    const edge = Array.from({ length: n + 1 }, (_, i) => at(s, i / n, 1.03));
    g.tube(edge, 1.5, steel);
    // 外露的巨大斜撐
    for (let i = 0; i < 3; i++) {
      const [t0, t1] = [i * 0.27 + 0.02, i * 0.27 + 0.27];
      const o = s * 1.6;
      const p = at(s, t0);
      const q = at(s, t1);
      g.bar([o, 12 + t0 * h, -1], [q[0] + o, q[1], q[2]], 1.3, steel);
      g.bar([p[0] + o, p[1], p[2]], [o, 12 + t1 * h, -1], 1.3, steel);
      g.bar([o, 12 + t1 * h, -1], [q[0] + o, q[1], q[2]], 1.1, steel);
    }
  }
  // 桅杆、頂端的拱弓與停機坪
  g.cylinder(4, 2.6, h + 20, [0, 6, -3], steel, 8);
  g.cylinder(2.2, 0.5, 74, [0, h + 24, -3], { ...steel, power: 1 }, 8);
  g.tube([[0, h + 40, -3], [0, h + 30, 14], [0, h + 6, 32], [0, h - 22, 48]], 1.5, steel, { smooth: true });
  g.lamps([[0, h + 100, -3]], 0xff3b2a, 7, true);
  g.cylinder(11, 13, 2.4, [-26, h - 4, 14], { color: 0x9ac0a8, light: 0xb0ffd8, power: 0.7, wash: 'even' }, 20);
  for (const x of [-16, -24]) g.bar([0, h - 26, 2], [x, h - 4, 14], 1.2, steel);
  g.box([54, 4, 12], [0, h - 22, 32], steel); // 高空餐廳
  // 人工島
  g.in({ scale: [1, 1, 0.86] }, (s) => s.cylinder(92, 84, 9, [0, -4, 38], { color: 0xc8b890, light: 0xffd090, power: 0.4, wash: 'even' }, 28));
  g.box([70, 11, 40], [0, 4, 34], { ...SAND, windows: { on: 0.8, size: [5, 5] } });
  g.lamps(Array.from({ length: 22 }, (_, i): Vec3 => [Math.cos((i / 22) * Math.PI * 2) * 88, 9, 33 + Math.sin((i / 22) * Math.PI * 2) * 74]), 0xffd090, 3.4);
}

/** 杜拜畫框：鑲著金色圓紋的巨大門框 */
function frame(g: Pen) {
  const [w, h, t] = [93, 150, 15];
  g.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 12, [0, 4, 0], { ...GOLD, power: 0.32 }, [[[-w / 2 + t, 12], [w / 2 - t, 12], [w / 2 - t, h - t], [-w / 2 + t, h - t]]]);
  const line: Look = { ...GOLD, light: 0xffd890, power: 0.8 };
  for (const [a, y0, y1] of [[w / 2, 0, h], [w / 2 - t, 12, h - t]] as const) g.tube([[-a, 4 + y0, 6.4], [a, 4 + y0, 6.4], [a, 4 + y1, 6.4], [-a, 4 + y1, 6.4]], 0.7, line, { closed: true });
  // 交錯的圓環花紋
  const ring = (x: number, y: number) => g.mesh(new THREE.RingGeometry(3.2, 4.1, 12), line, [x, y, 6.3]);
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) for (const o of [-3.4, 3.4]) ring(s * (w / 2 - t / 2) + o, 10 + i * 8.4 + (o > 0 ? 4.2 : 0));
  for (let i = 0; i < 9; i++) ring(-31 + i * 7.8, h - 3.5);
  g.box([w - t * 2, 5, 12.4], [0, h - 7, 0], { color: 0xfff0c8, light: 0xffe8b8, power: 0.9, wash: 'even' });
  g.box([120, 5, 34], [0, 0, 0], { ...SAND, windows: { on: 0.7, size: [6, 4] } });
}

/** 謝赫扎耶德路上的各式高樓，頂部形狀各不相同 */
function tower(k: Kit, bearing: number, r: number, h: number, w: number, kind: number) {
  const rand = k.random;
  const tint = [0x4c6480, 0x5c7088, 0x6a7a88, 0x807464, 0x3f5670][Math.floor(rand() * 5)]!;
  const warm = rand() < 0.4;
  const look: Look = { color: tint, light: warm ? 0xffd098 : 0x90c0f0, power: 0.14, windows: { color: warm ? 0xffe0b0 : 0xe4f0ff, on: 0.36 + rand() * 0.24, size: [4.4, 4.6], power: 0.62 } };
  const trim: Look = { color: 0xf0f4fa, light: warm ? 0xffd090 : 0xb8dcff, power: 0.95, wash: 'even' };
  k.at({ bearing, r, y: 5, turn: (rand() - 0.5) * 50 }, (g) => {
    if (kind === 0) {
      // 三角斜頂，邊緣亮著光
      const p: Point[] = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.84], [-w / 2, h]];
      g.extrude(p, w * 0.8, [0, 0, 0], look);
      g.bar([-w / 2, h, w * 0.4], [w / 2, h * 0.84, w * 0.4], 0.9, trim);
      g.bar([-w / 2, h, w * 0.4], [-w / 2, h * 1.16, w * 0.4], 0.8, trim);
    } else if (kind === 1) {
      // 層層退縮加尖針
      g.box([w, h * 0.7, w], [0, 0, 0], look);
      g.box([w * 0.76, h * 0.18, w * 0.76], [0, h * 0.7, 0], look);
      g.box([w * 1.02, 1.4, w * 1.02], [0, h * 0.7, 0], trim);
      g.cylinder(w * 0.5, 0.6, h * 0.12, [0, h * 0.88, 0], { ...look, windows: undefined, power: 0.4 }, 4);
      g.cylinder(0.9, 0.3, h * 0.16, [0, h, 0], trim, 5);
    } else if (kind === 2) {
      // 圓弧頂
      const p: Point[] = Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * Math.PI) * (w / 2), h * 0.88 + Math.sin((i / 8) * Math.PI) * h * 0.12]);
      g.extrude([[-w / 2, 0], [w / 2, 0], ...p], w * 0.7, [0, 0, 0], look);
      g.tube(p.map(([x, y]): Vec3 => [x, y + 0.6, w * 0.36]), 0.8, trim, { sides: 3 });
    } else if (kind === 3) {
      // 每層轉一點的扭轉大樓
      for (let i = 0; i < 12; i++) g.in({ turn: i * 7.5, at: [0, (i * h) / 12, 0] }, (s) => {
        s.box([w * 0.86, h / 12, w * 0.86], [0, 0, 0], look);
        s.box([w * 0.89, 0.8, w * 0.89], [0, h / 12 - 0.8, 0], { ...trim, power: 0.4 });
      });
    } else {
      g.cylinder(w * 0.55, w * 0.5, h, [0, 0, 0], look, 8); // 面太圓時窗格會糊掉，所以用八角
      g.cylinder(w * 0.56, w * 0.56, 1.6, [0, h, 0], trim, 8);
      g.lathe([[w * 0.42, 0], [w * 0.3, h * 0.05], [0.6, h * 0.1], [0.4, h * 0.2]], [0, h, 0], { ...trim, power: 0.6 }, 10);
    }
    if (h > 150) g.lamps([[kind === 0 ? -w / 2 : 0, h * [1.17, 1.17, 1.01, 1.01, 1.21][kind]!, 0]], 0xff3b2a, 5, true);
  });
}

/** 老城區的風塔土屋 */
function barjeel(k: Kit, from: number, to: number, count: number) {
  for (let i = 0; i < count; i++) {
    const b = from + ((to - from) * (i + k.random())) / count;
    const w = 22 + k.random() * 16;
    const h = 13 + k.random() * 9;
    const near = 885 + 260 * Math.min(1, Math.max(0, ((1 - Math.cos((b * Math.PI) / 180)) / 2 - 0.4) / 0.35)) + 20;
    k.at({ bearing: b, r: near + k.random() * 110, y: 4, turn: (k.random() - 0.5) * 24 }, (g) => {
      const wall: Look = { color: 0xc8a478, light: 0xffb868, power: 0.26 };
      g.box([w, h, 20], [0, 0, 0], { ...wall, windows: { color: 0xffc070, on: 0.24, size: [6, 7], power: 0.8 } });
      g.box([w + 0.8, 1, 20.8], [0, h, 0], wall);
      if (i % 2) return;
      g.box([8, h + 15, 8], [w * 0.26, 0, 0], wall);
      for (const x of [-2.4, 0, 2.4]) g.box([1.3, 8, 8.4], [w * 0.26 + x, h + 5, 0], { color: 0x4a3424, light: 0xff9a40, power: 0.35 });
      g.box([9, 1, 9], [w * 0.26, h + 15, 0], wall);
    });
  }
}

export default city({
  sky: { horizon: 0x33406c },
  echo: 'skyline',
  build(k) {
    const ground = { color: 0x5a4a3a };
    k.land({ from: 61, to: 383, ...ground });
    k.land({ from: 20, to: 64, r: (b) => 1330 + Math.abs(b - 40) * -9, ...ground }); // 朱美拉海灘在外海飯店的後方
    // 沙丘：一層層低矮的沙脊
    k.hills({ from: 60, to: 178, r: 1240, height: 80, seed: 6, color: 0xf0bc80 });
    k.hills({ from: 58, to: 190, r: 1500, height: 130, seed: 13, color: 0xc89868 });
    k.hills({ from: 182, to: 304, r: 1260, height: 70, seed: 8, color: 0xf0bc80 });
    k.hills({ from: 178, to: 306, r: 1560, height: 120, seed: 23, color: 0xc89868 });

    k.at({ bearing: 0, r: 1030, y: 5, turn: 0, scale: 1.17 }, (g) => g.in({ scale: [0.98, 1, 0.98] }, burjKhalifa));
    k.at({ bearing: 36, r: 985, y: 0, turn: -40, scale: 1.08 }, burjAlArab);
    k.at({ bearing: -27.5, r: 985, y: 5, turn: 14, scale: 1.2 }, frame);

    // 塔前湖面的水舞，每道水柱都壓在 25 公尺以下
    k.at({ bearing: 0, r: 815 }, (g) => {
      const jet = (x: number, z: number, h: number, light: number) => {
        g.cylinder(0.7, 1.5, h, [x, 0, z], { color: 0xffffff, light, power: 0.8, wash: 'up' }, 5);
        g.lamps([[x, 1.6, z + 2]], light, 3);
      };
      for (let i = 0; i < 44; i++) {
        const t = (i / 43) * 2 - 1;
        jet(t * 128, -Math.cos(t * 1.5) * 26, 9 + 13 * Math.abs(Math.sin(t * 7.5)), 0xfff0d0);
      }
      for (const [x, r] of [[-78, 20], [0, 27], [78, 20]] as const) for (let i = 0; i < 16; i++) jet(x + Math.cos(i * 0.393) * r, 12 + Math.sin(i * 0.393) * r * 0.5, x ? 11 : 17, x ? 0xffd090 : 0xd8ecff);
      jet(0, 12, 24, 0xffffff);
    });

    // 謝赫扎耶德路：左側是最密的一段，右側較疏
    const rows: [number, number, number, number, Point, Point][] = [
      [-70, -38, 24, 960, [80, 180], [24, 34]],
      [-72, -34, 22, 1090, [110, 235], [28, 40]],
      [-22, -7, 9, 1130, [80, 160], [24, 34]],
      [7, 21, 8, 1110, [90, 180], [24, 34]],
      [-19, 21, 15, 1290, [80, 160], [28, 40]],
      [24, 60, 13, 1400, [70, 210], [28, 42]],
      [62, 84, 11, 1040, [80, 210], [26, 36]],
    ];
    for (const [from, to, n, r, [low, high], [w0, w1]] of rows)
      for (let i = 0; i < n; i++) {
        const h = low + (high - low) * k.random() ** 1.3;
        tower(k, from + ((to - from) * (i + 0.5 + (k.random() - 0.5) * 0.4)) / n, r + k.random() * 50, h, w0 + (w1 - w0) * k.random(), Math.floor(k.random() * 5));
      }
    // 一高一低的三角雙塔
    for (const [b, h] of [[-15.6, 192], [-11.8, 166]] as const)
      k.at({ bearing: b, r: 1010, y: 5, turn: 18 }, (g) => {
        g.cylinder(27, 27, h * 0.86, [0, 0, 0], { color: 0x8a9cb0, light: 0xb0d0f4, power: 0.3, wash: 'even', windows: { color: 0xeaf4ff, on: 0.42, size: [4.4, 4.6], power: 0.5 } }, 3);
        g.cylinder(27, 0.4, h * 0.16, [0, h * 0.86, 0], { color: 0xc8d8e8, light: 0xd8ecff, power: 0.7, wash: 'even' }, 3);
        g.cylinder(1, 0.3, h * 0.14, [0, h * 0.98, 0], BAND, 5);
        g.cylinder(27.6, 27.6, 1.6, [0, h * 0.86, 0], BAND, 3);
      });
    // 高樓腳下的低矮商場與住宅
    k.blocks({ from: -74, to: 21, count: 54, r: [885, 930], height: [14, 32], width: [30, 54], colors: [0xc8ac84, 0xb89a74, 0xd8c09c], light: 0xffc078, power: 0.2, windows: { color: 0xffe0a8, on: 0.5, size: [6, 6] }, clear: [[-33, -22], [-4.5, 4.5]] });
    k.blocks({ from: 20, to: 62, count: 30, r: [1345, 1390], height: [14, 34], width: [30, 54], colors: [0xc8ac84, 0xb89a74], light: 0xffc078, power: 0.2, windows: { color: 0xffe0a8, on: 0.5, size: [6, 6] } });
    barjeel(k, -112, -72, 26);
    barjeel(k, 80, 112, 20);
    barjeel(k, 112, 248, 56);
    // 通往人工島的橋
    k.at({ bearing: 41.6, r: 1110, turn: 68 }, (g) => {
      g.box([210, 3, 12], [0, 7, 0], { color: 0xc8b890, light: 0xffd090, power: 0.6, wash: 'even' });
      g.string([-100, 14, 6], [100, 14, 6], 16, 0xffd890, 3);
    });
    const palm = { kind: 'palm' as const, color: 0x4a8a50, light: 0xffc070, power: 0.4 };
    k.trees({ from: -72, to: 20, count: 26, r: [876, 886], size: [14, 21], ...palm });
    k.trees({ from: 62, to: 110, count: 11, size: [14, 21], ...palm });
    k.trees({ from: -110, to: -72, count: 8, size: [14, 21], ...palm });
    k.trees({ from: 112, to: 248, count: 12, size: [14, 21], ...palm });
    k.quay({ from: 62, to: 382, color: 0xffd8a0 });
    // 單桅三角帆船
    for (const [b, r, t] of [[18, 740, 20], [-20, 760, -24], [50, 780, 40], [-48, 750, 10]] as const)
      k.at({ bearing: b, r, turn: t }, (g) => {
        g.extrude([[-15, 6], [-12, 0], [10, 0], [19, 7], [9, 3.4], [-9, 3.4]], 6, [0, 0, 0], { color: 0x8a5a34, light: 0xffb060, power: 0.5 });
        g.bar([0, 3, 0], [0, 20, 0], 0.5, { color: 0xc89a68, light: 0xffc080, power: 0.5 });
        g.extrude([[-10, 6], [8, 5], [3, 23]], 0.4, [0, 0, 1], { color: 0xf4ead4, light: 0xffe0b0, power: 0.55 });
        g.string([-12, 7, 3.4], [16, 7, 3.4], 6, 0xffc870, 2.4);
      });
  },
});
