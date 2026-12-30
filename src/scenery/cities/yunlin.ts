import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const STEEL: Look = { color: 0xd8262a, light: 0xff3a34, power: 0.75, wash: 'even' };
const DIM: Look = { color: 0xa81c24, light: 0xff2c2c, power: 0.4, wash: 'even' };
const SPAN = 180;

/** 西螺大橋的一孔：兩側各一片桁架，上弦中間高、兩端低，車道從中間穿過去 */
function span(g: Pen) {
  const n = 8;
  // 端柱比中間的格子窄，兩端才會陡
  const x = (i: number) => ((i === 0 ? 0.35 : i === n ? n - 0.35 : i) / n - 0.5) * (SPAN + 11);
  const top = (i: number) => 31 + 11 * Math.sin(((i - 1) / (n - 2)) * Math.PI) ** 0.7;
  for (const z of [-15, 15]) {
    const lo = (i: number): Vec3 => [x(i), 0, z];
    const hi = (i: number): Vec3 => [x(i), top(i), z];
    g.bar(lo(0), lo(n), 2, STEEL);
    g.bar(lo(0), hi(1), 2, STEEL);
    g.bar(hi(n - 1), lo(n), 2, STEEL);
    for (let i = 1; i < n; i++) {
      g.bar(lo(i), hi(i), 1.1, STEEL);
      if (i < n - 1) g.bar(hi(i), hi(i + 1), 2, STEEL);
      // 斜桿一上一下交替，就是華倫式
      if (i < n - 1) g.bar(i % 2 ? hi(i) : lo(i), i % 2 ? lo(i + 1) : hi(i + 1), 1.4, STEEL);
    }
    g.bar([x(0), 8, z], [x(n), 8, z], 0.8, DIM);
  }
  for (let i = 1; i < n; i++) {
    g.bar([x(i), top(i), -15], [x(i), top(i), 15], 1.1, DIM);
    g.bar([x(i), top(i) - 7, -15], [x(i), top(i) - 7, 15], 0.8, DIM);
    if (i < n - 1) {
      g.bar([x(i), top(i), -15], [x(i + 1), top(i + 1), 15], 0.7, DIM, 3);
      g.bar([x(i), top(i), 15], [x(i + 1), top(i + 1), -15], 0.7, DIM, 3);
    }
  }
  g.box([SPAN, 3.5, 28], [0, -3.5, 0], { color: 0x6a5a5c, light: 0xffb070, power: 0.35, wash: 'even' });
  g.string([-SPAN / 2, 9, 12], [SPAN / 2, 9, 12], 7, 0xffd9a0, 3.2);
}

function bridge(g: Pen) {
  for (let i = 0; i < 6; i++) {
    const x = -SPAN * (i + 0.5);
    g.in({ at: [x, 34, 0] }, span);
    const pier: Look = { color: 0x9a9690, light: 0xffc890, power: 0.35 };
    g.box([13, 27, 34], [x + SPAN / 2, 0, 0], pier);
    g.box([17, 5, 42], [x + SPAN / 2, 26, 0], pier);
  }
  // 右岸的引道
  g.extrude([[0, 0], [90, 0], [90, 15], [0, 34]], 30, [0, 0, 0], { color: 0x6d6a66, light: 0xffc890, power: 0.2 });
  g.string([4, 43, 14], [88, 25, 14], 4, 0xffd9a0, 3.2);
}

/** 閩南式屋頂：屋脊與屋簷都往下彎，兩端往上翹成燕尾 */
function swallow(g: Pen, w: number, h: number, d: number, at: Vec3, tile: Look, ridge: Look, up = h * 0.5) {
  const pos: number[] = [];
  const n = 12;
  const m = 4;
  const ridgeLine: Look = { ...tile, power: 0.62 };
  const p = (s: number, t: number, side: number): Vec3 => [s * (w / 2) * (1 - 0.06 * t), h * t ** 1.35 + up * (0.35 + 0.65 * t) * Math.abs(s) ** 3, side * (d / 2) * (1 - t)];
  for (const side of [-1, 1])
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [a, b] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
        const q = [p(a, j / m, side), p(b, j / m, side), p(a, (j + 1) / m, side), p(b, (j + 1) / m, side)] as const;
        for (const v of side > 0 ? [q[0], q[1], q[2], q[2], q[1], q[3]] : [q[1], q[0], q[2], q[1], q[2], q[3]]) pos.push(...v);
      }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), tile, at);
  g.in({ at }, (s) => {
    s.tube(Array.from({ length: 13 }, (_, i): Vec3 => { const t = (i / 12) * 2 - 1; return [t * w * 0.52, h + 0.8 + up * 1.15 * Math.abs(t) ** 3, 0]; }), h * 0.09, ridge);
    // 簷口的一道金邊
    s.tube(Array.from({ length: 13 }, (_, i): Vec3 => p((i / 12) * 2 - 1, 0, 1)), h * 0.05, ridge);
    // 一條條的瓦壟
    for (let i = 1; i < 22; i++) { const x = i / 11 - 1; const [a, b, c] = [p(x, 0.97, 1), p(x, 0.45, 1), p(x, 0.02, 1)]; s.bar(a, b, h * 0.035, ridgeLine, 3); s.bar(b, c, h * 0.035, ridgeLine, 3); }
    for (const x of [-0.36, 0.36]) s.tube([p(x * 2, 0.98, 1), p(x * 2, 0.5, 1), p(x * 2, 0.08, 1)], h * 0.06, ridge);
  });
}

/** 北港朝天宮正面：三川殿居中較高，兩側是龍虎門，屋脊滿是五彩剪黏 */
function temple(g: Pen) {
  const wall: Look = { color: 0x8c2a22, light: 0xff8a48, power: 0.55 };
  const glow: Look = { color: 0x7a3a20, light: 0xffb050, power: 1, wash: 'even' };
  const tile: Look = { color: 0xd99a30, light: 0xffae38, power: 0.42, wash: 'even' };
  const ridge: Look = { color: 0xe8b860, light: 0xffc870, power: 0.8, wash: 'even' };
  const stone: Look = { color: 0xb0a698, light: 0xffcf98, power: 0.4 };
  const bits = [0x35b8a0, 0xff5a5a, 0x4a86ff, 0xffd050, 0xf0f0ff, 0xff8ac0, 0x58d060];
  // 剪黏：屋脊上密密麻麻的人物與花草，用一叢叢彩色小碎塊堆出高低起伏，中間最高
  const figures = (s: Pen, w: number, y: number, up: number, tall: number) => {
    const n = Math.round(w / 1.5);
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1;
      const h = tall * (0.34 + 0.6 * Math.exp(-t * t * 50) + 0.4 * Math.exp(-((Math.abs(t) - 0.6) ** 2) * 70) + 0.2 * s.random());
      for (let q = 0; q < h; q += 2.1) {
        const c = bits[Math.floor(s.random() * bits.length)]!;
        const k = 1.5 - (q / h) * 0.9;
        s.in({ at: [t * w * 0.47 + (s.random() - 0.5) * 1.2, y + up * Math.abs(t) ** 3 + q, (s.random() - 0.5) * 1.6], tilt: s.random() * 60 - 30, turn: s.random() * 60 }, (p) => p.cylinder(k, k * 0.5, 2.5, [0, 0, 0], { color: c, light: c, power: 0.36, wash: 'even' }, 4));
      }
    }
  };
  g.box([172, 4, 70], [0, 0, 0], stone);
  for (const [x, w, h, z] of [[0, 62, 21, 4], [-58, 42, 17, 0], [58, 42, 17, 0]] as const)
    g.in({ at: [x, 4, z] }, (s) => {
      s.box([w * 0.9, h, 20], [0, 0, -6], wall);
      s.box([w * 0.2, h * 0.8, 1], [0, 0, 4.6], glow);
      for (const k of [-0.3, 0.3]) s.box([w * 0.13, h * 0.72, 1], [k * w, 0, 4.6], glow);
      for (let i = 0; i < 6; i++) s.cylinder(1.3, 1.3, h, [(i / 5 - 0.5) * w * 0.92, 0, 13], { color: 0xc4ac90, light: 0xff9a58, power: 0.6 }, 8);
      s.box([w * 0.95, 3.4, 3], [0, h - 3.4, 13], { color: 0x2f7a70, light: 0xffc060, power: 0.6, wash: 'even' });
      for (const k of [-0.27, 0.27]) s.lamps([[k * w, h * 0.7, 15]], 0xff4a28, 5);
      swallow(s, w * 1.22, 9, 40, [0, h, 0], tile, ridge, 4.5);
      if (x === 0) {
        s.box([w * 0.7, 6, 16], [0, h + 6, 0], wall);
        swallow(s, w * 0.94, 9, 28, [0, h + 12, 0], tile, ridge, 5.5);
        figures(s, w * 0.92, h + 21, 6, 11);
      } else figures(s, w * 1.2, h + 9.5, 5, 8);
    });
  // 後方的正殿，露出上面的重簷
  g.in({ at: [0, 4, -46] }, (s) => {
    s.box([64, 34, 26], [0, 0, 0], wall);
    swallow(s, 84, 9, 42, [0, 34, 0], tile, ridge, 6);
    s.box([42, 8, 12], [0, 42, 0], wall);
    swallow(s, 68, 11, 32, [0, 49, 0], tile, ridge, 8);
    figures(s, 66, 60.5, 8, 11);
  });
  g.string([-84, 17, 34], [84, 17, 34], 22, 0xff6a38, 3.4, 2);
}

/** 稻田：一格格的田埂與水面，田邊有路燈 */
function paddies(g: Pen, cols: number, rows: number) {
  const tones = [0x35502e, 0x4a5c30, 0x2d4a3a, 0x5c6234];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const c = tones[Math.floor(g.random() * tones.length)]!;
      const x = (i - (cols - 1) / 2) * 62;
      g.box([57, 2, 30], [x, 0, -j * 35], { color: c, light: 0x9ab04a, power: 0.1, wash: 'even' });
      if (g.random() < 0.35) g.lamps([[x + 29, 9, -j * 35]], 0xffc070, 3);
    }
}

export default city({
  sky: { horizon: 0x2a3e6c },
  echo: 'open',
  build(k) {
    const land = { color: 0x2c3a34 };
    k.land({ from: 17, to: 326, ...land });
    k.land({ from: 326, to: 377, r: 2700, ...land }); // 橋下是濁水溪寬闊的河面
    k.hills({ from: 30, to: 150, r: 2300, height: 260, seed: 12, color: 0x26355c });
    k.hills({ from: -40, to: 30, r: 2860, height: 120, seed: 3, color: 0x223054 });
    // 從右岸斜斜跨到遠處的對岸，一孔比一孔小，站在河邊看就是這個樣子
    k.at({ bearing: 19.5, r: 1018, turn: -42, scale: 2.1 }, bridge);
    // 河床上的沙洲與水草
    for (const [b, r, w] of [[-27, 930, 130], [-17, 1180, 220], [-24, 1620, 320], [2, 1050, 130], [6, 1750, 300]] as const) k.at({ bearing: b, r }, (g) => g.lathe([[w / 2, -1], [w / 2.6, 2], [0, 3]], [0, 0, 0], { color: 0x5a5a48, light: 0xc8b080, power: 0.06, wash: 'even' }, 14));
    k.at({ bearing: 40, r: 985, y: 5, turn: -4, scale: 1.45 }, temple);
    k.at({ bearing: 67, r: 905, y: 5 }, (g) => paddies(g, 8, 7));
    k.at({ bearing: -60, r: 905, y: 5 }, (g) => paddies(g, 9, 8));
    const town = { height: [11, 30] as const, width: [18, 34] as const, colors: [0x7a5244, 0x8a8078, 0x5c5660, 0x6a4038], roof: 'gable' as const, roofColor: 0x6a3830, windows: { color: 0xffc070, on: 0.5 } };
    k.blocks({ from: 18, to: 54, count: 46, r: [1070, 1330], ...town, clear: [[14, 50]] });
    k.blocks({ from: 26, to: 52, count: 34, r: [1160, 1340], ...town });
    k.blocks({ from: 54, to: 100, count: 34, r: [1180, 1350], ...town });
    k.blocks({ from: -105, to: -40, count: 44, r: [1200, 1400], ...town });
    k.blocks({ from: 100, to: 255, count: 80, ...town });
    k.trees({ from: -34, to: 17, count: 60, r: [2710, 2780], size: [18, 32] });
    k.trees({ from: 28, to: 32, count: 8, size: [10, 15] });
    k.trees({ from: 48, to: 52, count: 8, size: [10, 16] });
    k.trees({ from: -110, to: -44, count: 40, r: [1160, 1200] });
    k.trees({ from: 90, to: 260, count: 70, kind: 'palm', size: [14, 22] });
    k.quay({ from: 18, to: 325, step: 2.4 });
    k.quay({ from: -33, to: 16, r: 2705, step: 1.6 });
  },
});
