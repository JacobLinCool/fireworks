import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const mesh = (p: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
const neon = (light: number, power = 1.2): Look => ({ color: 0xffffff, light, power, wash: 'even' });

/** 巴黎鐵塔仿作：四隻彎腳、三層平臺與底部的拱，全部是交叉鋼架 */
function eiffel(g: Pen) {
  const iron: Look = { color: 0xc89a5a, light: 0xffb244, power: 0.55, wash: 'even' };
  const deck: Look = { color: 0xd8b070, light: 0xffc860, power: 0.8, wash: 'even' };
  // 塔腳外緣離中心的距離，與每隻腳的寬度
  const half = (y: number) => 62.5 * Math.exp(-y / 86) + 2.2 * (1 - y / 300);
  const leg = (y: number) => (y < 116 ? 25 - 15.5 * (y / 116) ** 0.8 : half(y));
  const ys = [0, 11, 22, 33, 45, 57, 68, 80, 92, 104, 116];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let i = 1; i < ys.length; i++) {
        const ring = (y: number): Vec3[] => {
          const [o, w] = [half(y), Math.min(leg(y), half(y))];
          return [[sx * o, y, sz * o], [sx * (o - w), y, sz * o], [sx * (o - w), y, sz * (o - w)], [sx * o, y, sz * (o - w)]];
        };
        const [p, q] = [ring(ys[i - 1]!), ring(ys[i]!)];
        for (let k = 0; k < 4; k++) {
          const m = (k + 1) % 4;
          g.bar(p[k]!, q[k]!, 1.15, iron);
          g.bar(p[k]!, q[m]!, 0.6, iron, 3);
          g.bar(p[m]!, q[k]!, 0.6, iron, 3);
          g.bar(q[k]!, q[m]!, 0.6, iron, 3);
        }
      }
  const up = [116, 128, 140, 153, 166, 179, 192, 205, 218, 231, 244, 258, 272];
  for (let i = 1; i < up.length; i++) {
    const ring = (y: number): Vec3[] => [[-half(y), y, half(y)], [half(y), y, half(y)], [half(y), y, -half(y)], [-half(y), y, -half(y)]];
    const [p, q] = [ring(up[i - 1]!), ring(up[i]!)];
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      g.bar(p[k]!, q[k]!, 1.15, iron);
      g.bar(p[k]!, q[m]!, 0.6, iron, 3);
      g.bar(p[m]!, q[k]!, 0.6, iron, 3);
      g.bar(q[k]!, q[m]!, 0.6, iron, 3);
    }
  }
  g.box([half(57) * 2 + 7, 6, half(57) * 2 + 7], [0, 55, 0], deck);
  g.box([half(116) * 2 + 6, 5, half(116) * 2 + 6], [0, 113, 0], deck);
  g.box([13, 6, 13], [0, 272, 0], deck);
  g.cylinder(4, 3, 6, [0, 278, 0], deck, 8);
  g.cylinder(1.3, 0.4, 24, [0, 284, 0], deck, 6);
  // 四面塔腳之間的裝飾拱
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      const arc = (r: number): Vec3[] => Array.from({ length: 15 }, (_, i): Vec3 => {
        const a = (i / 14) * Math.PI;
        const y = 8 + Math.sin(a) * r;
        return [Math.cos(a) * r, y, half(y) - 1.5];
      });
      const [a, b] = [arc(37), arc(41.5)];
      s.tube(a, 0.9, iron);
      s.tube(b, 0.9, iron);
      a.forEach((p, i) => s.bar(p, b[i]!, 0.5, iron, 3));
    });
  const rand = g.random;
  g.lamps(Array.from({ length: 90 }, (): Vec3 => {
    const y = rand() ** 1.5 * 270;
    const [w, side] = [half(y), rand() < 0.5 ? -1 : 1];
    return rand() < 0.5 ? [side * w, y, w * 1.01] : [side * (w - (y < 116 ? rand() * leg(y) : 0)), y, w * 1.01];
  }), 0xffe9b0, 3.4);
  g.lamps([[0, 309, 0]], 0xffffff, 12);
}

/** 巴黎主題飯店：米色石牆、藍灰色的馬薩爾斜頂 */
function mansard(g: Pen) {
  const wall: Look = { color: 0xd8c8a8, light: 0xffd49a, power: 0.17, windows: { color: 0xffe0a8, on: 0.5, size: [5, 5.4], power: 0.7 } };
  const roof: Look = { color: 0x4a6690, light: 0x6a9cff, power: 0.45 };
  for (const [x, z, turn, w] of [[0, 0, 0, 74], [-62, 14, 24, 62], [62, 14, -24, 62]] as const)
    g.in({ at: [x, 0, z], turn }, (s) => {
      s.box([w, 128, 26], [0, 0, 0], wall);
      s.box([w + 3, 3, 29], [0, 126, 0], { ...wall, windows: undefined, power: 0.6 });
      s.in({ scale: [w / 26, 1, 1] }, (r) => r.cylinder(18.4, 13, 17, [0, 129, 0], roof, 4));
      s.box([w * 0.72, 2, 19], [0, 146, 0], neon(0xffd890, 0.9));
    });
  g.cylinder(26, 18, 26, [0, 129, 4], roof, 4);
}

/** 熱氣球造型的燈飾：藍底金花 */
function balloon(g: Pen) {
  const blue: Look = { color: 0x3a62d8, light: 0x4a78ff, power: 0.75, wash: 'even' };
  const gold: Look = neon(0xffc040, 0.9);
  g.lathe([[4, 0], [10, 7], [20, 20], [25, 33], [24, 45], [17, 55], [7, 60], [0, 61]], [0, 22, 0], blue, 24);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.tube([[10, 29], [20.4, 42], [25.5, 55], [24.4, 67], [17.4, 77]].map(([r, y]): Vec3 => [Math.cos(a) * r!, y!, Math.sin(a) * r!]), 0.7, gold, { sides: 3 });
  }
  g.lathe([[25.4, 0], [25.8, 2], [25.4, 4]], [0, 53, 0], gold, 24);
  g.cylinder(5, 6, 7, [0, 8, 0], { color: 0xb08040, light: 0xffc060, power: 0.8 }, 8);
  for (const x of [-4, 4]) for (const z of [-4, 4]) g.bar([x, 14, z], [x * 1.2, 24, z * 1.2], 0.4, gold, 3);
}

/** 黑色玻璃金字塔、獅身人面像，以及從塔尖射向天空的光束 */
function luxor(g: Pen) {
  const [b, h] = [92, 108];
  g.cylinder(b * Math.SQRT2, 0, h, [0, 0, 0], { color: 0x2a2c3a, light: 0x9a7a58, power: 0.14, wash: 'even' }, 4);
  // 斜面上一層層客房的微光
  for (let i = 1; i < 11; i++) {
    const e = b * (1 - i / 12) + 0.6;
    g.tube([[-e, (h * i) / 12, e], [e, (h * i) / 12, e], [e, (h * i) / 12, -e], [-e, (h * i) / 12, -e]], 0.6, neon(0xc89050, 0.34), { closed: true, sides: 3 });
  }
  for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) {
    g.bar([x * b, 0, z * b], [0, h, 0], 1.1, neon(0xffe8b8, 1));
    g.lamps(Array.from({ length: 16 }, (_, i): Vec3 => [x * b * (1 - i / 16), (h * i) / 16, z * b * (1 - i / 16) + 1]), 0xffffff, 4);
  }
  g.cylinder(12, 0, 11, [0, h - 10.5, 0], neon(0xffffff, 1.8), 4);
  // 天光束：一串往上越來越淡的光點
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const v = Math.round(84 * (1 - t) ** 0.9 + 14);
    g.lamps([[0, h + 4 + i * 11, 0]], (v << 16) | (v << 8) | Math.min(255, Math.round(v * 1.15)), 26 + t * 16);
  }
  const sand: Look = { color: 0xd8b070, light: 0xffc070, power: 0.55 };
  const blue: Look = { color: 0x3a70c0, light: 0x5aa0ff, power: 0.6 };
  g.in({ at: [-34, 0, 104], scale: 1.25 }, (s) => {
    s.box([22, 13, 44], [0, 0, -14], sand);
    for (const x of [-8, 8]) s.box([6, 6, 30], [x, 0, 16], sand);
    s.box([16, 18, 12], [0, 8, 4], sand);
    s.extrude([[-11, 0], [11, 0], [8.5, 14], [5, 19], [-5, 19], [-8.5, 14]], 8, [0, 20, 1], blue);
    s.mesh(new THREE.SphereGeometry(5.4, 12, 9).scale(1, 1.3, 1), sand, [0, 30, 5]);
    s.box([1.6, 6, 1.6], [0, 19, 9.6], blue);
  });
  g.cylinder(4, 2.6, 52, [38, 0, 108], { ...sand, power: 0.6 }, 4);
  g.cylinder(2.6, 0, 6, [38, 52, 108], neon(0xffe0a0, 0.9), 4);
}

/** 同溫層塔：三隻腳合成一根細長的白柱，頂端是倒圓錐形的觀景艙 */
function strat(g: Pen) {
  const white: Look = { color: 0xe6e4e0, light: 0xd8c8ff, power: 0.42, wash: 'even' };
  for (let k = 0; k < 3; k++) g.in({ turn: k * 120 + 30 }, (s) => s.tube([[0, 0, 26], [0, 40, 14], [0, 90, 7], [0, 160, 5]], 4.2, white, { smooth: true, sides: 6, segments: 16 }));
  g.lathe([[9, 0], [7, 60], [6.4, 190], [9, 224], [12, 238]], [0, 20, 0], white, 12);
  g.lathe([[12, 0], [20, 14], [27, 34], [28, 37]], [0, 256, 0], { color: 0xb8b8c8, light: 0xb07aff, power: 0.6, wash: 'even' }, 32);
  g.cylinder(28, 28, 3, [0, 293, 0], neon(0xff5ac0, 1.1), 32);
  g.cylinder(26, 25, 7, [0, 296, 0], { color: 0x503848, light: 0xffcf90, power: 0.85, wash: 'even' }, 32);
  g.cylinder(27, 20, 5, [0, 303, 0], white, 32);
  g.cylinder(14, 12, 9, [0, 308, 0], { ...white, power: 0.6 }, 16);
  g.cylinder(5, 3, 14, [0, 317, 0], white, 8);
  g.cylinder(1.8, 0.6, 42, [0, 331, 0], neon(0xff6a5a, 0.9), 6);
  g.lamps([[0, 375, 0]], 0xff3b2a, 11, true);
}

/** 球形螢幕：整顆球都在發光，表面是流動的彩色花紋 */
function globe(g: Pen) {
  const [nu, nv, r] = [72, 34, 74];
  const colors = [0x2a3cff, 0x8a3cff, 0xff3ca8, 0xff8a3c, 0x2ad0ff];
  const parts: number[][] = colors.map(() => []);
  const point = (i: number, j: number): Vec3 => {
    const [a, v] = [(i / nu) * Math.PI * 2, -0.62 + (j / nv) * (Math.PI / 2 + 0.62)];
    return [Math.cos(v) * Math.cos(a) * r, 44 + Math.sin(v) * r, Math.cos(v) * Math.sin(a) * r];
  };
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
      const s = Math.sin(i * 0.26 + Math.sin(j * 0.28) * 2.1) + Math.sin(j * 0.32 - i * 0.12);
      parts[Math.min(4, Math.max(0, Math.floor((s + 2) * 1.25)))]!.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  parts.forEach((p, i) => p.length && g.mesh(mesh(p), { color: 0xffffff, light: colors[i]!, power: 0.62, wash: 'even' }));
  g.cylinder(80, 76, 8, [0, 0, 0], { color: 0x2a2c38, light: 0x8a6aff, power: 0.4 }, 32);
}

/** 迎賓招牌的外形：扁菱形燈箱、七個圓盤與頂上的八角星。牌面不寫字 */
function sign(g: Pen) {
  const post: Look = { color: 0x4a90d8, light: 0x6ab8ff, power: 0.7, wash: 'even' };
  for (const x of [-2.6, 2.6]) g.box([1, 23, 0.8], [x, 0, -0.6], post);
  g.box([6.2, 1, 0.8], [0, 22.4, -0.6], post);
  const board = (k: number): Point[] => ([[-11.6, 11.4], [-9, 9], [0, 4.6], [9, 9], [11.6, 11.4], [9, 13.8], [0, 18.2], [-9, 13.8]] as Point[]).map(([x, y]) => [x * k, 11.4 + (y - 11.4) * k]);
  g.extrude(board(1.07), 1, [0, 0, 0], neon(0xffb820, 0.8));
  g.extrude(board(0.98), 1.4, [0, 0, 0], neon(0xfff6e4, 0.3));
  // 牌面用紅藍色塊表示原本的字，不寫出內容
  g.box([13.6, 2.3, 0.4], [0, 10.6, 0.8], neon(0xff1a24, 1));
  g.box([6.4, 0.8, 0.4], [0, 8.2, 0.8], neon(0x2a60ff, 0.9));
  g.box([8, 1, 0.4], [0.6, 13.7, 0.8], neon(0x2a60ff, 0.9));
  const edge = board(1.05);
  edge.forEach((p, i) => {
    const q = edge[(i + 1) % edge.length]!;
    g.string([p[0], p[1], 1], [q[0], q[1], 1], 6, 0xffe08a, 0.8);
  });
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 2.35;
    g.in({ at: [x, 17.4 - Math.abs(i - 3) * 0.42, 1], lean: 90 }, (s) => {
      s.cylinder(1.25, 1.25, 0.6, [0, 0, 0], neon(0xffffff, 0.4), 16);
      s.cylinder(0.8, 0.8, 0.8, [0, 0, 0], neon(0xff3a3a, 0.8), 12);
    });
  }
  const star = Array.from({ length: 16 }, (_, i): Point => {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.9 : i % 4 ? 2 : 3.8;
    return [Math.cos(a) * r, 22 + Math.sin(a) * r];
  });
  g.extrude(star, 0.8, [0, 0, 0.4], neon(0xff4a28, 1.1));
  g.lamps([[0, 22, 1.4]], 0xffd070, 3);
}

/** 城堡造型的飯店：白牆與彩色尖塔 */
function castle(g: Pen) {
  const wall: Look = { color: 0xe8e4dc, light: 0xffe4c4, power: 0.22, windows: { color: 0xffe0a0, on: 0.45, size: [5, 6], power: 0.7 } };
  for (const x of [-52, 52]) g.box([40, 78, 24], [x, 0, -14], wall);
  g.box([70, 26, 20], [0, 0, 8], wall);
  [[-30, 62, 6, 0xff3a48], [-18, 82, 7, 0x3a70ff], [-6, 104, 7, 0xff3a48], [8, 92, 8, 0xffb830], [20, 70, 6, 0x3a70ff], [31, 56, 6, 0xff3a48]].forEach(([x, h, r, c]) => {
    g.cylinder(r!, r!, h!, [x!, 0, 14 - Math.abs(x!) * 0.2], wall, 8);
    g.cylinder(r! * 1.25, r! * 1.25, 3, [x!, h!, 14 - Math.abs(x!) * 0.2], neon(0xfff0d0, 0.7), 8);
    g.cylinder(r! * 1.2, 0, r! * 3, [x!, h! + 3, 14 - Math.abs(x!) * 0.2], { color: c!, light: c!, power: 0.95 }, 8);
  });
}

/** 三翼弧形的大飯店，屋頂與樓角是霓虹燈條 */
function resort(g: Pen, w: number, h: number, wall: Look, glow: number, bend: number, step = 0) {
  const n = 7;
  const r = w / (2 * Math.sin(bend / 2));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * bend;
    g.in({ at: [Math.sin(a) * r, 0, (1 - Math.cos(a)) * r], turn: (-a * 180) / Math.PI }, (s) => {
      const seg = (2 * r * Math.sin(bend / n / 2)) * 1.03;
      // step 讓樓從中央往兩側一段段變矮
      const top = h * (1 - (step * Math.abs(i - 3)) / 3);
      s.box([seg, top, 24], [0, 0, 0], wall);
      s.box([seg, 2.6, 25], [0, top, 0], neon(glow, 0.8));
      s.box([seg, 1.4, 25], [0, top * 0.94, 0], neon(glow, 0.5));
      if (i === 3) s.box([seg * 0.5, 9, 22], [0, h + 2, 0], neon(glow, 0.55));
    });
  }
  for (const e of [-1, 1]) {
    const a = (e * bend) / 2;
    g.box([2.4, h * (1 - step) + 2, 26], [Math.sin(a) * r, 0, (1 - Math.cos(a)) * r], neon(glow, 0.9));
  }
}

/** 水舞：一排往上噴的水柱，中間高兩邊低，水霧用淡淡的光點表示 */
function waterShow(k: Kit) {
  k.at({ bearing: -3, r: 884 }, (g) => {
    const water: Look = { color: 0xf0f8ff, light: 0xd8ecff, power: 0.4 };
    const jet = (x: number, z: number, h: number, sway = 0) => {
      g.tube([[x, -1, z], [x + sway * 0.4, h * 0.55, z], [x + sway, h, z]], 0.7, water, { sides: 4 });
      g.lamps([[x + sway, h, z], [x, 3, z]], 0x4a5a6c, 7);
    };
    for (let i = -13; i <= 13; i++) jet(i * 8.4, Math.abs(i) * -0.6, 14 + 20 * Math.cos((i / 13) * 1.4) + (i % 2 ? 0 : 9), 0);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      for (const c of [-74, 74]) jet(c + Math.cos(a) * 22, Math.sin(a) * 9 - 2, 20, Math.cos(a) * -13);
    }
    jet(0, 2, 66);
    for (const x of [-9, 9]) jet(x, 2, 50, x * 0.5);
  });
}

export default city({
  sky: { horizon: 0x36365e, zenith: 0x080a22 },
  echo: 'open',
  build(k) {
    k.land({ color: 0x4a3a34 });
    // 沙漠裡的光禿岩山，西邊是紅岩
    k.hills({ r: 2350, height: 330, seed: 21, color: 0x4e3448, rough: 0.08 });
    k.hills({ r: 2000, color: 0x643c40, rough: 0.09, ridge: [[-88, 60], [-76, 190], [-66, 150], [-55, 235], [-44, 170], [-34, 215], [-24, 130], [-12, 90], [0, 60]] });
    k.at({ bearing: -4, r: 1005, y: 5, scale: 1.24 }, eiffel);
    k.at({ bearing: -5, r: 1190, y: 5 }, mansard);
    k.at({ bearing: 7, r: 940, y: 5, scale: 0.95 }, balloon);
    waterShow(k);
    k.at({ bearing: 14.8, r: 900, y: 4, scale: 3.5 }, sign);
    k.at({ bearing: -46, r: 1060, y: 5, turn: 34 }, luxor);
    k.at({ bearing: -30.5, r: 1010, y: 5 }, castle);
    k.at({ bearing: 25, r: 1000, y: 5 }, (g) => {
      g.wheel(84, [0, 4, 0], { color: 0xf0ecff, light: 0xb060ff, power: 0.75, wash: 'even' }, { cabins: 28, lamp: 0xd060ff, spokes: 28 });
      g.box([90, 16, 36], [0, 0, 0], { color: 0x4a4054, light: 0xb060ff, power: 0.4, windows: { color: 0xffd0a0, on: 0.8, size: [7, 8] } });
    });
    k.at({ bearing: 37, r: 1060, y: 5 }, globe);
    k.at({ bearing: 51, r: 1080, y: 5, scale: 1.02 }, strat);
    const wall = (color: number, light: number, pane = 0xffd9a0): Look => ({ color, light, power: 0.15, windows: { color: pane, on: 0.45, size: [5, 5], power: 0.75 } });
    // 各家飯店：弧形高樓，霓虹顏色都不同
    k.at({ bearing: -18.5, r: 1120, y: 5 }, (g) => resort(g, 170, 150, wall(0xe0d0b0, 0xffd090), 0xffc050, 1.1));
    k.at({ bearing: 9.5, r: 1170, y: 5 }, (g) => resort(g, 130, 172, { ...wall(0x1c2436, 0x4a80ff), windows: { color: 0x6aa0ff, on: 0.34, size: [15, 5], power: 0.95 } }, 0x4a90ff, 0.8));
    k.at({ bearing: 17.5, r: 1180, y: 5 }, (g) => resort(g, 110, 146, wall(0xe8c0b0, 0xff8070), 0xff3a6a, 0.7, 0.36));
    k.at({ bearing: 44.5, r: 1230, y: 5 }, (g) => resort(g, 150, 165, { ...wall(0x5a3418, 0xff9040), windows: { color: 0xffb050, on: 1, size: [22, 6.4], power: 0.6 } }, 0xffa030, 1));
    k.at({ bearing: -38, r: 1210, y: 5 }, (g) => resort(g, 120, 134, wall(0x4a7a5a, 0x50ff90), 0x30f080, 0.6, 0.18));
    k.at({ bearing: -60, r: 1100, y: 5 }, (g) => resort(g, 180, 140, wall(0xd8a850, 0xffc050), 0xffb020, 1.2));
    k.at({ bearing: 63, r: 1090, y: 5 }, (g) => resort(g, 150, 124, wall(0xb0a0c0, 0xc080ff), 0xb040ff, 0.9, 0.5));
    k.at({ bearing: 75, r: 1080, y: 5 }, (g) => resort(g, 130, 84, wall(0xd8b0a0, 0xff9080), 0xff5030, 0.6));
    k.at({ bearing: -76, r: 1080, y: 5 }, (g) => resort(g, 130, 90, wall(0xb0c0d0, 0x80d0ff), 0x30c0ff, 0.6));
    k.blocks({ from: -100, to: 100, count: 60, r: [1290, 1500], height: [24, 110], colors: [0x6a5a58, 0x7a6458, 0x5a5468], beacon: true, clear: [[-7, -1]] });
    k.blocks({ from: -95, to: 95, count: 70, r: [905, 960], height: [10, 22], width: [22, 44], colors: [0x7a5a50, 0x6a5060], light: 0xff70a0, power: 0.25, windows: { color: 0xffc880, on: 0.7, size: [6, 6] }, clear: [[-54, -37], [-36, -25], [-15, 20], [20, 30], [32, 42], [48, 54]] });
    k.blocks({ from: 100, to: 260, count: 70, height: [8, 22], width: [18, 36], roof: 'hip', roofColor: 0x6a4436, colors: [0xb09078, 0xa08470] });
    // 棕櫚樹下的投射燈
    k.trees({ kind: 'palm', from: -92, to: 92, count: 90, r: [880, 900], size: [17, 26], color: 0x4a8a4a, light: 0x90ff90, power: 0.28, clear: [[-12, 6], [11, 18]] });
    k.trees({ kind: 'palm', from: 95, to: 265, count: 40, size: [12, 20], color: 0x2a4a34 });
    k.quay({ from: -100, to: 100, color: 0xffb0d8, step: 1.5 });
    k.quay({ from: 102, to: 258, step: 3 });
  },
});
