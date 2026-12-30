import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;

/** 曲面：u、v 都從 0 到 1，切成 nu × nv 格 */
function sheet(g: Pen, nu: number, nv: number, at: (u: number, v: number) => Vec3, look: Look) {
  const pos: number[] = [];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [at(i / nu, j / nv), at((i + 1) / nu, j / nv), at(i / nu, (j + 1) / nv), at((i + 1) / nu, (j + 1) / nv)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 一塊往上彎曲的板樓。front(t) 是前緣的深度，t 是高度比例 */
function slab(g: Pen, x: number, w: (t: number) => number, h: number, front: (t: number) => number, thick: number, look: Look) {
  const corner = (k: number, t: number): Vec3 => {
    const s = [[-1, 0], [1, 0], [1, -1], [-1, -1], [-1, 0]][k]!;
    return [x + (s[0]! * w(t)) / 2, t * h, front(t) + s[1]! * thick];
  };
  sheet(g, 4, 10, (u, v) => corner(Math.round(u * 4), v), look);
}

/** 濱海灣金沙：三座由兩片板樓斜靠而成的塔，頂著一艘長船，船頭往左懸空伸出去 */
function marinaBaySands(g: Pen) {
  const h = 196;
  const glass: Look = { color: 0x6c7f9c, light: 0x7ea8ff, power: 0.13, wash: 'even', windows: { color: 0xffdfa8, on: 0.62, size: [4.4, 4], power: 0.62 } };
  const edge: Look = { color: 0xf0f4ff, light: 0xe8eeff, power: 0.62, wash: 'even' };
  [-128, 2, 132].forEach((x, i) => {
    const w = (t: number) => 74 + 5 * (1 - t) ** 2 + 3 * t ** 3;
    const lean = [34, 28, 22][i]!; // 前片底部往前撐開的幅度，三座不同
    const front = (t: number) => 22 + lean * (1 - t) ** 2.1;
    slab(g, x, w, h, front, 13, glass);
    slab(g, x, w, h, (t) => -4 - 6 * (1 - t) ** 2, 13, { ...glass, power: 0.08 });
    // 側面的白色收邊，勾出彎曲的輪廓
    for (const s of [-1, 1]) g.tube(Array.from({ length: 11 }, (_, k): Vec3 => [x + (s * w(k / 10)) / 2, (k / 10) * h, front(k / 10) + 0.4]), 1.2, edge);
    for (const t of [0.34, 0.67]) g.box([w(t), 2, 1], [x, t * h, front(t) + 0.2], { ...edge, power: 0.4 });
    g.box([w(1) - 6, 7, 32], [x, h, 6], { color: 0x4a5468, light: 0xffd8a0, power: 0.35, wash: 'even' });
    g.box([w(0) - 4, 22, 40], [x, 0, 22], { color: 0x9098a8, light: 0xffd8a0, power: 0.3, windows: { color: 0xffe2b0, on: 1, size: [5, 9], power: 0.6 } });
  });
  // 空中花園：船形，兩端尖、底部圓弧，左端懸空
  const [from, to] = [-246, 178];
  const plan = (t: number) => 21 * Math.max(0, 1 - Math.abs(t * 2 - 1.04) ** 3.2) ** 0.55;
  const mid = (t: number) => 6 + 10 * (t - 0.5) ** 2 * 4; // 平面微微彎曲
  const hull = (u: number, v: number): Vec3 => {
    const a = Math.PI * u; // 0 是前緣，1 是後緣，底部往下鼓
    const tip = Math.abs(u * 0 + v * 2 - 1.04) ** 6;
    return [from + (to - from) * v, h + 22 - Math.sin(a) * 19 * (1 - 0.75 * Math.min(1, tip)) + 4 * Math.min(1, tip), mid(v) + Math.cos(a) * plan(v)];
  };
  sheet(g, 8, 44, hull, { color: 0xd8def0, light: 0xb8a8ff, power: 0.4, wash: 'even' });
  sheet(g, 1, 44, (u, v) => hull(u, v), { color: 0x3a5048, light: 0xffe0b0, power: 0.2, wash: 'even' });
  const rim = (s: number) => Array.from({ length: 45 }, (_, i): Vec3 => { const t = i / 44; return [from + (to - from) * t, h + 23.4, mid(t) + s * plan(t)]; });
  g.tube(rim(1), 1.3, { color: 0xffffff, light: 0xf4f0ff, power: 0.85, wash: 'even' });
  g.tube(rim(-1), 1.1, { color: 0xffffff, light: 0xf4f0ff, power: 0.7, wash: 'even' });
  // 屋頂的樹、池畔燈與電梯機房
  for (let i = 0; i < 40; i++) {
    const t = 0.1 + (i / 40) * 0.82;
    const x = from + (to - from) * t;
    g.ball(3.6 + g.random() * 2.4, [x, h + 26 + g.random() * 2, mid(t) - 4 + g.random() * 6], { color: 0x2f5a40, light: 0x9ad080, power: 0.3 }, 5);
  }
  for (const x of [-126, 130]) g.box([22, 13, 16], [x, h + 22, 0], { color: 0xc8d0e0, light: 0xffe8c8, power: 0.5 });
  g.lamps(rim(0.7).filter((_, i) => i % 2 === 0), 0xffe2b0, 3.4);
  // 前方的購物中心：三段微拱的長屋頂
  for (const [x, w] of [[-122, 128], [10, 124], [138, 120]] as const) {
    g.box([w, 17, 44], [x, 0, 78], { color: 0x8898a8, light: 0xffd8a0, power: 0.22, windows: { color: 0xffe0a8, on: 1, size: [6.5, 13], power: 0.8 } });
    sheet(g, 12, 1, (u, v) => [x + (u - 0.5) * (w + 8), 17 + 12 * Math.sin(u * Math.PI) ** 0.8, 50 + v * 56], { color: 0xd0d8e4, light: 0xd0dcff, power: 0.45, wash: 'even' });
  }
}

/** 藝術科學博物館：十根長短不一的白色花瓣，像攤開的手掌或蓮花 */
function lotus(g: Pen) {
  const white: Look = { color: 0xf4f4f8, light: 0xe4dcff, power: 0.62, wash: 'up' };
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.25;
    const reach = 62 + 12 * Math.cos(a - 0.4);
    const high = 40 + 20 * Math.cos(a - 0.4);
    const petal = (u: number, v: number, lift: number): Vec3 => {
      const r = 9 + (reach - 9) * v ** 0.9;
      const half = 0.31 * (1 - 0.35 * v ** 2.5);
      const b = a + (u * 2 - 1) * half;
      return [Math.cos(b) * r, 9 + high * v ** 1.55 + lift * (0.25 + v), Math.sin(b) * r];
    };
    sheet(g, 4, 8, (u, v) => petal(u, v, -7 * Math.sin(u * Math.PI)), white);
    sheet(g, 1, 8, (u, v) => petal(u, v, 0), { ...white, power: 0.3 });
    // 花瓣尖端是天窗
    sheet(g, 4, 1, (u, v) => petal(u, 1, v ? 0.4 : -7 * Math.sin(u * Math.PI)), { color: 0x506078, light: 0xfff0d0, power: 1.1, wash: 'even' });
  }
  g.cylinder(14, 11, 12, [0, 0, 0], white, 16);
  g.cylinder(66, 66, 3, [0, 0, 0], { color: 0x506a80, light: 0x80b0ff, power: 0.3, wash: 'even' }, 30);
}

/** 魚尾獅：獅頭與鬃毛、覆滿鱗片的魚身、底座的浪花，朝左噴出弧形水柱 */
function merlion(g: Pen) {
  const white: Look = { color: 0xf4f4f0, light: 0xeef2ff, power: 0.36, wash: 'even' };
  const shade: Look = { ...white, power: 0.13 };
  g.box([44, 13, 34], [4, 0, 0], { color: 0x55504c, light: 0xffd8a0, power: 0.2 });
  // 浪花底座
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.tube([[4 + Math.cos(a) * 9, 13, Math.sin(a) * 9], [4 + Math.cos(a) * 17, 15, Math.sin(a) * 14], [4 + Math.cos(a + 0.3) * 19, 20, Math.sin(a + 0.3) * 15], [4 + Math.cos(a + 0.5) * 15, 22, Math.sin(a + 0.5) * 12]], 2.5, { color: 0xbfe4ec, light: 0x90e8ff, power: 0.55, wash: 'even' }, { smooth: true, sides: 5, segments: 8 });
  }
  // 魚身：略往前挺的 S 形，一圈圈鱗片交錯
  const spine = (t: number): Vec3 => [5 + 5.5 * Math.sin(t * Math.PI * 1.05) - 5 * t, 14 + 46 * t, 0];
  const girth = (t: number) => 12.5 - 2.6 * t + 2.2 * Math.sin(t * Math.PI);
  const skin = (a: number, t: number, k = 1): Vec3 => { const c = spine(t); return [c[0] + Math.cos(a) * girth(t) * k, c[1], Math.sin(a) * girth(t) * 0.86 * k]; };
  sheet(g, 20, 14, (u, v) => skin(u * Math.PI * 2, v), shade);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 16; i++) {
      const [a, da] = [((i + (j % 2) / 2) / 16) * Math.PI * 2, 0.19];
      const t = 0.94 - j * 0.078;
      // 每片鱗是往下翹起的半圓
      const pts = [skin(a - da, t), skin(a + da, t), skin(a + da * 0.75, t - 0.055, 1.09), skin(a, t - 0.085, 1.13), skin(a - da * 0.75, t - 0.055, 1.09)] as const;
      g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[3], ...pts[0], ...pts[3], ...pts[4]], 3)), { ...white, power: 0.42 });
    }
  // 背後捲起的魚尾
  g.tube([[14, 17, 0], [23, 22, 0], [26, 32, 0], [21, 40, 0]], 3, white, { smooth: true, sides: 6 });
  for (const s of [-1, 1]) g.extrude([[21, 37], [24 + s * 5, 50], [21 + s * 8, 47], [18 + s * 2, 41]], 2, [0, 0, 0], white);

  // 獅頭朝左
  g.in({ at: [0, 60, 0], turn: 34, scale: 1.12 }, (l) => {
    l.mesh(new THREE.SphereGeometry(11.5, 14, 10).scale(1, 1.12, 0.92), white, [1, 9, 0]);
    // 鬃毛：從額頭往後往下披的粗捲髮
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * Math.PI * 1.25;
        const [y, z] = [Math.cos(a), Math.sin(a)];
        const back = row * 3.6;
        const r = 11.5 + (row === 0 ? 1.5 : 2.2);
        l.tube([[-3 + back, 10 + y * r, z * r * 0.86], [2 + back * 1.15, 8.5 + y * (r + 2.6) - row, z * (r + 2.2) * 0.9], [4.5 + back, 1 + y * r - row * 2.6, z * (r + 1) * 0.92]], 2.1, i % 2 ? white : { ...white, power: 0.2 }, { smooth: true, sides: 5, segments: 4 });
      }
    // 吻部、鼻子、張開的嘴、下巴與眉骨
    for (const s of [-1, 1]) l.mesh(new THREE.SphereGeometry(4.6, 10, 8).scale(1.25, 0.8, 0.9), white, [-12.4, 7.4, s * 2.9]);
    l.mesh(new THREE.SphereGeometry(4, 10, 8).scale(1.7, 0.85, 0.85), white, [-10.5, 11.4, 0]);
    l.mesh(new THREE.SphereGeometry(1.9, 8, 6).scale(0.8, 0.8, 1.4), { ...white, power: 0.08 }, [-16.9, 10.6, 0]);
    l.mesh(new THREE.SphereGeometry(5, 10, 8).scale(1.2, 0.55, 1), white, [-9.6, -0.4, 0]);
    l.mesh(new THREE.SphereGeometry(4.6, 8, 6).scale(1.15, 0.8, 0.95), { color: 0x4a3834, light: 0xff9070, power: 0.1 }, [-9.6, 3.6, 0]);
    for (const s of [-1, 1]) {
      l.ball(1.15, [-9.2, 13.4, s * 5.1], { color: 0x202020 }, 6);
      l.mesh(new THREE.SphereGeometry(3, 8, 6).scale(0.9, 0.5, 1.1), white, [-8.6, 15.2, s * 5]);
      l.cylinder(3, 1.6, 5, [0.5, 18.4, s * 8], white, 6);
    }
  });
  // 水柱：拋物線落到水面，尾端散開
  const water: Look = { color: 0xe8f8ff, light: 0xc8ecff, power: 0.9, wash: 'even' };
  const arc = (t: number, spread: number): Vec3 => [-21 - 62 * t, 61 + 16 * t - 82 * t * t, 6 + 14 * t + spread * t];
  for (const [s, r] of [[0, 1.7], [-3, 1], [3, 1], [-6, 0.7], [6, 0.7]] as const) g.tube(Array.from({ length: 9 }, (_, i) => arc(i / 8, s)), r, water, { sides: 5 });
  g.lamps(Array.from({ length: 9 }, (_, i) => [-83 + (i - 4) * 2.4, 2, 22 + (i % 3) * 5] as const), 0xd8f4ff, 5);
}

/** 濱海藝術中心：兩座長圓形玻璃殼，外面一片片三角遮陽板像榴槤刺 */
function durian(g: Pen, rx: number, h: number, rz: number) {
  const [nu, nv] = [26, 11];
  const p = (u: number, v: number, k = 1): Vec3 => {
    const a = u * Math.PI * 2;
    const t = (v * Math.PI) / 2;
    return [Math.cos(a) * Math.cos(t) * rx * k, 8 + Math.sin(t) ** 0.9 * h * k, Math.sin(a) * Math.cos(t) * rz * k];
  };
  sheet(g, nu, nv, (u, v) => p(u, v), { color: 0x806030, light: 0xffb850, power: 0.5, wash: 'up' });
  const fin: Look = { color: 0xe8dcc0, light: 0xffd890, power: 0.5, wash: 'even' };
  const pos: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const o = (j % 2) / 2;
      const [a, b] = [p((i + o) / nu, j / nv, 1.005), p((i + o + 0.92) / nu, j / nv, 1.005)];
      const top = p((i + o + 0.46) / nu, Math.min(1, (j + 0.95) / nv), 1.005);
      const beak = p((i + o + 0.46) / nu, (j + 0.12) / nv, 1.085);
      pos.push(...a, ...beak, ...top, ...beak, ...b, ...top);
    }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), fin);
  g.cylinder(rx * 1.02, rx * 1.02, 0.1, [0, 0, 0], fin, 24);
}
function esplanade(g: Pen) {
  g.box([250, 10, 84], [0, 0, 0], { color: 0x9098a4, light: 0xffd8a0, power: 0.3, windows: { color: 0xffe0a8, on: 1, size: [6, 9], power: 0.6 } });
  g.in({ at: [-62, 0, 4], turn: 14 }, (s) => durian(s, 62, 44, 40));
  g.in({ at: [64, 0, 0], turn: -16 }, (s) => durian(s, 56, 38, 38));
}

/** 擎天樹：樹幹是爬滿植物的鋼架，樹冠像倒過來的傘 */
function supertree(g: Pen, x: number, z: number, h: number, light: number) {
  const r = h * 0.36;
  const n = 22;
  const profile: Point[] = [[0.11, 0], [0.075, 0.3], [0.062, 0.62], [0.085, 0.76], [0.17, 0.88], [0.27, 0.95], [0.36, 0.985]];
  const twig: Look = { color: 0xc8a0c8, light, power: 0.9, wash: 'even' };
  g.in({ at: [x, 0, z] }, (t) => {
    t.lathe([[h * 0.1, 0], [h * 0.07, h * 0.3], [h * 0.055, h * 0.72]], [0, 0, 0], { color: 0x2f6a48, light, power: 0.42 }, 10);
    // 樹冠中央發亮的喇叭形燈罩
    t.lathe([[h * 0.055, h * 0.68], [h * 0.09, h * 0.8], [h * 0.17, h * 0.9]], [0, 0, 0], { color: 0xffffff, light, power: 0.95, wash: 'even' }, 16);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const at = ([k, y]: Point, turn = 0): Vec3 => [Math.cos(a + turn) * k * h, y * h, Math.sin(a + turn) * k * h];
      for (let j = 3; j < profile.length; j++) t.bar(at(profile[j - 1]!, (j - 3) * 0.05), at(profile[j]!, (j - 2) * 0.05), h * 0.006, twig, 3);
      t.bar(at(profile[4]!, 0.05), at(profile[6]!, 0.34), h * 0.005, twig, 3);
      if (i % 2) t.bar(at(profile[0]!), at(profile[2]!, 0.4), h * 0.005, { ...twig, power: 0.6 }, 3);
    }
    t.lamps(Array.from({ length: 16 }, (_, i): Vec3 => [Math.cos((i / 16) * 2 * Math.PI) * r, h * 0.99, Math.sin((i / 16) * 2 * Math.PI) * r]), light, h * 0.034);
    t.lamps(Array.from({ length: 9 }, (_, i): Vec3 => [Math.cos(i * 2.4) * h * 0.09, h * (0.08 + i * 0.07), Math.sin(i * 2.4) * h * 0.09]), 0xffffff, 2.2);
  });
}

/** 金融區高樓，依寬度往前排，彼此不重疊。形狀有切角、圓柱與斜頂 */
function towers(k: Kit, o: { from: number; to: number; r: number; height: Point; width: Point; clear?: Point[] }) {
  const pick = ([a, b]: Point) => a + (b - a) * k.random();
  for (let b = o.from; b < o.to; ) {
    const w = pick(o.width);
    const step = (w + 6 + k.random() * 10) / o.r / RAD;
    const bearing = b + step / 2;
    b += step;
    const h = pick(o.height);
    const kind = k.random();
    const cool = k.random() < 0.55;
    if (o.clear?.some(([x, y]) => bearing + step / 2 > x && bearing - step / 2 < y)) continue;
    k.at({ bearing, r: o.r, y: 4, turn: k.random() * 30 - 15 }, (g) => {
      const look: Look = { color: cool ? 0x4c5f80 : 0x706a70, light: cool ? 0x80b0ff : 0xffc890, power: 0.09, wash: 'down', windows: { color: cool ? 0xe4f0ff : 0xffe2b4, on: 0.42 + k.random() * 0.3, size: [kind < 0.3 ? 8 : 3.4, 4], power: 0.62 } };
      const crown: Look = { color: 0xffffff, light: cool ? 0xb8d8ff : 0xffd898, power: 1, wash: 'even' };
      const c = kind < 0.35 ? w * 0.3 : kind < 0.6 ? w * 0.12 : 0.1;
      const slant = kind > 0.84 ? h * 0.07 : 0;
      const s = w / 2;
      const ring: Point[] = [[-s + c, s], [s - c, s], [s, s - c], [s, -s + c], [s - c, -s], [-s + c, -s], [-s, -s + c], [-s, s - c]];
      const wall = (y: (x: number) => number, k0: number, lk: Look) => sheet(g, 8, 1, (u, v) => { const p = ring[Math.round(u * 8) % 8]!; return [p[0] * k0, v ? y(p[0]) : lk === crown ? y(p[0]) - 2.6 : 0, p[1] * k0]; }, lk);
      const top = (x: number) => h + (x / s) * slant;
      wall(top, 1, look);
      wall(top, 1.02, crown);
      g.extrude([[-s, h - slant], [s, h + slant], [s, h + slant - 1], [-s, h - slant - 1]], w * 0.94, [0, 0, 0], { color: look.color });
      if (kind > 0.45 && kind < 0.84) g.box([w * 0.55, h * 0.09, w * 0.55], [0, h, 0], look);
      if (h > 170) g.lamps([[0, h + slant + 16, 0]], 0xff3b2a, 5, true);
    });
  }
}

/** 組屋：長條板樓，每層都有走廊燈 */
function flats(k: Kit, from: number, to: number, r: Point, count: number) {
  k.blocks({ from, to, count, r, height: [34, 62], width: [40, 72], bias: 1, colors: [0xb8a890, 0xa8b0b8, 0xc09a80], light: 0xffd0a0, power: 0.08, windows: { color: 0xffe0b0, on: 0.5, size: [5, 4], power: 0.6 } });
}

export default city({
  sky: { horizon: 0x2e3c70 },
  echo: 'skyline',
  build(k) {
    k.land({ from: -100, to: 100, color: 0x263340 });
    k.land({ from: 116, to: 246, color: 0x263340 });
    k.at({ bearing: -1, r: 1035, y: 4, scale: 1.12 }, marinaBaySands);
    k.at({ bearing: -19.5, r: 940, y: 4, scale: 0.95 }, lotus);
    k.at({ bearing: 21, r: 905, y: 4, scale: 1.3, turn: -8 }, merlion);
    k.at({ bearing: -29.5, r: 1010, y: 4 }, (g) => {
      g.wheel(84, [0, 6, 0], { color: 0xd8e0f4, light: 0xb0a0ff, power: 0.6, wash: 'even' }, { cabins: 28, lamp: 0x9a80ff });
      g.box([90, 14, 40], [0, 0, 0], { color: 0x808898, light: 0xc0b0ff, power: 0.3, windows: { on: 0.9, size: [6, 7] } });
    });
    k.at({ bearing: -44, r: 940, y: 4, scale: 1.12 }, esplanade);
    k.at({ bearing: -64, r: 950, y: 4 }, (g) => {
      const c = [0xb060ff, 0x40b8ff, 0xff60c0, 0x50ffb0];
      ([[-84, 20, 84, 0], [-44, -20, 108, 1], [0, 0, 132, 2], [46, -26, 112, 0], [80, 18, 92, 3], [-120, -16, 76, 3], [114, -10, 78, 1]] as const).forEach(([x, z, h, i]) => supertree(g, x, z, h, c[i]!));
      // 樹與樹之間的空中步道
      g.tube([[-44, 54, -8], [-24, 56, 24], [22, 57, 26], [46, 55, -14]], 2, { color: 0xffd060, light: 0xffc050, power: 1, wash: 'even' }, { smooth: true });
    });
    // 金融區：右側一整群高樓
    towers(k, { from: 28, to: 82, r: 915, height: [70, 150], width: [32, 46] });
    towers(k, { from: 18, to: 84, r: 1000, height: [130, 250], width: [34, 50], clear: [[10, 27.5]] });
    towers(k, { from: 28, to: 82, r: 1095, height: [180, 290], width: [34, 48] });
    // 魚尾獅後方是低矮的浮爾頓酒店，讓獅頭襯著夜空
    k.at({ bearing: 21, r: 1010, y: 4 }, (g) => {
      const stone: Look = { color: 0xd8ccb0, light: 0xffd090, power: 0.42, windows: { color: 0xffe0a0, on: 0.8, size: [5.5, 8], power: 0.5 } };
      g.box([112, 42, 50], [0, 0, 0], stone);
      for (let i = 0; i < 12; i++) g.cylinder(2, 1.8, 28, [-47 + i * 8.6, 8, 26], { ...stone, windows: undefined, power: 0.65 }, 8);
      g.box([118, 4, 56], [0, 40, 0], { ...stone, windows: undefined, power: 0.7 });
    });
    towers(k, { from: -98, to: -76, r: 1010, height: [60, 130], width: [32, 46] });
    k.blocks({ from: -58, to: -23, count: 22, r: [1090, 1240], height: [50, 130], width: [30, 48], bias: 1.2, clear: [[-35, -24]] });
    flats(k, 84, 100, [910, 1000], 8);
    flats(k, 116, 244, [1150, 1300], 46);
    k.trees({ from: -99, to: -52, count: 90, size: [12, 24], r: [884, 930], kind: 'round', color: 0x24503c, light: 0x70c090, power: 0.12 });
    k.trees({ from: -99, to: 99, count: 120, size: [11, 19], kind: 'palm', color: 0x2f5c40, light: 0xffd090, power: 0.22, r: [880, 890], clear: [[-50, -38], [-24, -15], [14, 27]] });
    k.trees({ from: 117, to: 244, count: 70 });
    k.quay({ from: -99, to: 99, step: 1.3 });
    k.quay({ from: 117, to: 245 });
  },
});
