import * as THREE from 'three';
import { city, shoreline, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const DECK = 176;

/** 基隆塔：玻璃電梯塔頂著橘色的天橋，天橋一路伸到後方山坡，遠看像一座橋式起重機 */
function keelungTower(g: Pen) {
  const orange: Look = { color: 0xf0642a, light: 0xff7a30, power: 0.55, wash: 'even' };
  const deep: Look = { color: 0xc8481c, light: 0xff5a1c, power: 0.3, wash: 'even' };
  const steel: Look = { color: 0x9aa0a8, light: 0xffd8b0, power: 0.3, wash: 'even' };
  const glass: Look = { color: 0x7e98a4, light: 0x9fd8e8, power: 0.3, wash: 'even', windows: { color: 0xe4f6ff, on: 0.85, size: [7, 11], power: 0.6 } };
  // 塔腳的橘色格柵建築
  g.box([74, 26, 46], [-4, 0, 0], deep);
  for (let i = 0; i < 12; i++) g.box([1.6, 26, 47.5], [-38 + i * 6.2, 0, 0], orange);
  // 電梯塔：前面玻璃，背側是一面斜斜的橘牆
  g.box([28, DECK, 26], [0, 0, 0], glass);
  g.extrude([[-15, 0], [-36, 0], [-22, DECK], [-15, DECK]], 24, [0, 0, 0], orange);
  for (const x of [-14.5, 14.5]) for (const z of [-13.5, 13.5]) g.bar([x, 0, z], [x, DECK, z], 1.5, steel);
  for (let y = 0; y < DECK - 8; y += 17.6) for (const [a, b] of [[-14.5, 14.5], [14.5, -14.5]] as const) g.bar([a, y, 14], [b, y + 17.6, 14], 0.8, steel, 3);
  // 天橋。尖尖的橋頭往左上挑出，右端接到山坡
  const end = 322;
  const top = DECK + 28;
  g.extrude([[-76, top - 5], [-30, DECK], [end, DECK], [end, top], [-78, top]], 24, [0, 0, 0], deep);
  for (const z of [-12.6, 12.6]) {
    g.box([end + 74, 3.4, 2.4], [end / 2 - 38, top - 2, z], orange);
    g.box([end + 28, 3.4, 2.4], [end / 2 - 15, DECK, z], orange);
    g.bar([-76, top - 3, z], [-30, DECK + 1, z], 2, orange);
    // 斜肋與往外凸的梯形窗交錯
    for (let i = 0; i < 11; i++) {
      const x = -26 + i * 32;
      g.bar([x, DECK + 1, z], [x + 16, top - 1, z], 2.1, orange);
      g.bar([x + 16, top - 1, z], [x + 32, DECK + 1, z], 1.4, orange);
      if (z > 0 && i % 4 !== 2) {
        const lift = i % 2 ? 3 : -1;
        const face: Look = { color: 0xbfe0ea, light: i % 3 ? 0xffe0ac : 0xcfeaff, power: i % 3 ? 0.62 : 0.4, wash: 'even' };
        g.extrude([[x + 7, DECK + 5 + lift], [x + 22, DECK + 7 + lift], [x + 26, DECK + 19 + lift], [x + 11, DECK + 18 + lift]], 5, [0, 0, z], orange);
        g.extrude([[x + 9, DECK + 7 + lift], [x + 20.6, DECK + 8.6 + lift], [x + 23.6, DECK + 17.2 + lift], [x + 12.2, DECK + 16.4 + lift]], 1, [0, 0, z + 2.6], face);
      }
    }
    // 橋下的灰色桁架
    g.truss([[-16, DECK - 1, z * 0.8], [end, DECK - 1, z * 0.8]], [[-16, DECK - 11, z * 0.8], [end, DECK - 11, z * 0.8]], 15, 1.2, steel);
    g.bar([14, DECK - 62, z * 0.8], [74, DECK - 10, z * 0.8], 2.4, steel, 6);
    g.string([-76, top + 6, z], [end, top + 6, z], 26, 0xffe2b4, 1.9);
    for (let i = 0; i <= 34; i++) g.bar([-76 + i * 11.7, top, z], [-76 + i * 11.7, top + 6, z], 0.5, steel, 3);
    g.bar([-76, top + 6, z], [end, top + 6, z], 0.6, steel, 3);
  }
  // 塔頂的玻璃觀景室與桅杆
  g.box([26, 24, 22], [2, top, 0], glass);
  g.box([30, 2, 26], [2, top + 24, 0], steel);
  g.bar([2, top + 26, 0], [2, top + 56, 0], 0.9, steel);
  g.lamps([[2, top + 58, 0]], 0xff3b2a, 7, true);
}

/** 岸邊的貨櫃起重機。up 是把吊臂收起來的樣子；吊臂朝 +x */
function gantry(g: Pen, tint: number, up: boolean) {
  const c: Look = { color: tint, light: tint, power: 0.42, wash: 'even' };
  for (const z of [-14, 14]) {
    for (const x of [-16, 16]) g.bar([x, 0, z], [x, 62, z], 2, c);
    g.bar([-16, 20, z], [16, 20, z], 1.7, c);
    g.bar([-16, 20, z], [16, 58, z], 1.2, c);
    g.bar([16, 60, z], [8, 100, z * 0.35], 1.6, c);
    g.bar([-16, 60, z], [8, 100, z * 0.35], 1.3, c);
  }
  for (const x of [-16, 16]) for (const y of [20, 60]) g.bar([x, y, -14], [x, y, 14], 1.7, c);
  for (const z of [-5, 5]) {
    g.box([64, 4.5, 2.2], [-14, 60, z], c);
    const tip: Vec3 = up ? [40, 124, z] : [92, 62, z];
    g.bar([18, 62, z], tip, 2.1, c);
    const mid: Vec3 = up ? [30, 96, z] : [58, 62, z];
    g.bar([8, 100, z * 0.8], mid, 0.7, c, 3);
    g.bar([8, 100, z * 0.8], tip, 0.7, c, 3);
    g.bar([8, 100, z * 0.8], [-44, 62, z], 0.7, c, 3);
  }
  g.box([18, 11, 14], [-26, 65, 0], { color: 0xdde2e8, light: 0xffffff, power: 0.35, windows: { on: 0.7, size: [4, 4] } });
  const far = up ? [40, 122, 0] as const : [90, 60, 0] as const;
  g.lamps([[-30, 58, 0], [0, 58, 0], [14, 58, 12], [14, 58, -12]], 0xffd090, 5);
  g.lamps([far, [8, 103, 0]], 0xff3b2a, 5, true);
}

/** 郵輪：白色船身、一層層的客艙陽台、橘色救生艇與船尾的煙囪。船頭朝左 */
function cruise(g: Pen) {
  const white: Look = { color: 0xf2f4fa, light: 0xe8f0ff, power: 0.11, wash: 'even' };
  g.extrude([[-168, 27], [-160, 25], [-138, 0], [150, 0], [158, 24], [150, 27]], 34, [0, 0, 0], white);
  g.box([298, 3, 35], [2, 4, 0], { color: 0x203a78, light: 0x3a6aff, power: 0.5, wash: 'even' });
  const cabin: Look = { ...white, windows: { color: 0xffdc9c, on: 0.58, size: [6.5, 8.4], power: 0.6 } };
  const tiers: [number, number, number][] = [[-112, 144, 0], [-108, 142, 1], [-103, 140, 2], [-98, 136, 3], [-94, 130, 4], [-86, 98, 5]];
  for (const [a, b, i] of tiers) {
    g.box([b - a, 7.6, 32 - i * 0.8], [(a + b) / 2, 28.2 + i * 8.4, 0], cabin);
    g.box([b - a + 3, 0.9, 34 - i * 0.8], [(a + b) / 2, 35.4 + i * 8.4, 0], { ...white, power: 0.26 });
  }
  for (let i = 0; i < 13; i++) g.box([13, 4.6, 4], [-84 + i * 17, 28.5, 18.5], { color: 0xff8a30, light: 0xff8a30, power: 0.75, wash: 'even' });
  g.box([26, 9, 27], [-78, 77, 0], { ...white, windows: { color: 0xbfe6ff, on: 1, size: [30, 7], power: 0.6 } }); // 駕駛臺
  g.extrude([[76, 77], [106, 77], [116, 106], [92, 106]], 15, [0, 0, 0], { color: 0x2458a8, light: 0x5a9aff, power: 0.6, wash: 'even' });
  g.extrude([[91, 106], [117, 106], [119, 111], [92, 111]], 17, [0, 0, 0], white);
  g.bar([-64, 86, 0], [-64, 112, 0], 1.2, white);
  // 船頭、桅杆、煙囪、船尾之間的彩燈
  g.string([-164, 30, 0], [-64, 113, 0], 20, 0xfff0d0, 2.2);
  g.string([-64, 113, 0], [104, 113, 0], 28, 0xfff0d0, 2.2, 9);
  g.string([104, 113, 0], [150, 36, 0], 14, 0xfff0d0, 2.2);
}

/** 中正公園的白色觀音立像：披著頭紗，立在蓮花座上，前面有一對金獅 */
function guanyin(g: Pen) {
  const robe: Look = { color: 0xf4f2ec, light: 0xfff0d8, power: 0.26 };
  const veil: Look = { color: 0xe6e2da, light: 0xffe4c0, power: 0.2 };
  const fold: Look = { color: 0xc8c4bc, light: 0xffd8a8, power: 0.12, wash: 'even' };
  g.box([58, 10, 44], [0, -10, 0], { color: 0xa8a298, light: 0xffc890, power: 0.3 });
  g.box([44, 14, 36], [0, 0, 0], { color: 0xb84a34, light: 0xff9a5a, power: 0.32, windows: { on: 0.7, size: [7, 9], power: 0.6 } });
  g.cylinder(21, 19, 6, [0, 14, 0], veil, 16);
  for (let i = 0; i < 14; i++) g.in({ at: [0, 21, 0], turn: (i * 360) / 14 }, (p) => p.in({ at: [0, 2, 14], lean: 34 }, (q) => q.mesh(new THREE.SphereGeometry(1, 8, 5).scale(4.2, 6, 1.8), robe, [0, 2, 0])));
  g.cylinder(15, 14, 5, [0, 22, 0], veil, 16);
  g.in({ at: [0, 26, 0], scale: [1, 1, 0.74] }, (p) => {
    // 頭紗與外衣從肩上一路垂到膝邊，裡面是長裙
    p.lathe([[13.5, 0], [11.6, 5], [10.8, 20], [11, 36], [12, 48], [11.4, 55], [7, 60], [4.4, 62]], [0, 0, 1.6], robe, 20);
    p.lathe([[13.4, 12], [14.4, 22], [14.8, 36], [14.6, 48], [12.8, 56], [9, 62], [8.4, 68], [8.6, 75], [7.6, 81], [4.6, 86], [0, 88]], [0, 0, -4.4], veil, 20);
    for (const x of [-7, -3.4, 0.4, 4, 7.4]) p.tube([[x * 1.1, 1, 13 - Math.abs(x) * 0.5], [x * 0.8, 20, 11.6 - Math.abs(x) * 0.36], [x * 0.5, 33, 12.6]], 0.7, fold, { smooth: true, segments: 6 });
    for (const s of [-1, 1]) {
      p.tube([[s * 12.4, 49, 1], [s * 14, 40, 5], [s * 8, 36, 13], [s * 1.6, 41, 15.6]], 3, robe, { smooth: true, sides: 8, segments: 10 });
      p.tube([[s * 11, 37, 9], [s * 11.6, 26, 9], [s * 10.6, 15, 8]], 2.6, veil, { smooth: true, sides: 7, segments: 6 }); // 垂下的寬袖
    }
    p.mesh(new THREE.SphereGeometry(1, 14, 10).scale(5.4, 7, 6), { ...robe, power: 0.3, wash: 'even' }, [0, 70.5, 2.6]);
    p.mesh(new THREE.SphereGeometry(1, 10, 6).scale(4.4, 3.4, 4), fold, [0, 77.6, 3]); // 露在頭紗前的髮際
  });
  for (const s of [-1, 1]) g.in({ at: [s * 38, -10, 18] }, (p) => {
    const gold: Look = { color: 0xe0b040, light: 0xffc040, power: 0.55 };
    p.box([13, 7, 13], [0, 0, 0], { color: 0xa8a298, light: 0xffc890, power: 0.3 });
    p.in({ at: [0, 12, -2], lean: -24 }, (q) => q.mesh(new THREE.SphereGeometry(1, 9, 6).scale(4.2, 7, 5), gold));
    for (const x of [-2.6, 2.6]) p.bar([x, 7, 5], [x, 16, 2.4], 1.4, gold, 6);
    p.mesh(new THREE.IcosahedronGeometry(5, 1), { ...gold, color: 0xb88a30, power: 0.4 }, [0, 20, 1.6]);
    p.mesh(new THREE.SphereGeometry(1, 9, 6).scale(3.4, 3.2, 3.4), gold, [0, 19.6, 5.4]);
  });
}

const HILL = { r: 962, depth: 215, ridge: [[0, 0], [4, 120], [7, 232], [13, 250], [18, 250], [24, 212], [31, 190], [40, 236], [48, 262], [57, 205], [66, 218], [76, 160], [88, 60], [94, 0]] as Point[] };
const LEFT = { r: 1090, depth: 260, ridge: [[-100, 0], [-92, 120], [-82, 190], [-73, 150], [-64, 195], [-56, 120], [-49, 30], [-46, 0]] as Point[] };
const ground = (o: typeof HILL, b: number, t: number) => {
  const i = Math.max(1, o.ridge.findIndex((p) => p[0] >= b));
  const [p, q] = [o.ridge[i - 1]!, o.ridge[i]!];
  const h = p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
  return t < 0.45 ? -2 + (h * 0.528 + 2) * (t / 0.45) : h * (0.528 + (0.472 * (t - 0.45)) / 0.55);
};

/** 山坡上一道道的擋土牆與山路，房子才像是站在坡上 */
function terraces(k: Kit, edge: (b: number, t: number) => Vec3, from: number, to: number, rows: number[]) {
  for (const t of rows) {
    const pos: number[] = [];
    for (let b = from; b < to; b += 1.5) {
      const [p, q] = [edge(b, t), edge(b + 1.5, t)];
      if (p[1] < 6 && q[1] < 6) continue;
      const [a, c, d, e] = [[p[0], p[1] - 9, p[2]], [q[0], q[1] - 9, q[2]], [p[0], p[1] + 3, p[2]], [q[0], q[1] + 3, q[2]]];
      pos.push(...a, ...c, ...d, ...d, ...c, ...e);
    }
    if (pos.length) k.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0x7a786c, light: 0xffb878, power: 0.075, wash: 'even' });
  }
}

/** 沿著山坡往上疊的公寓與透天厝 */
function hillside(k: Kit, o: typeof HILL, from: number, to: number, rows: number, clear: Point[], bare = 0) {
  k.hills({ ...o, rough: 0, color: 0x3a584c });
  const edge = (b: number, t: number): Vec3 => { const [a, r] = [(b * Math.PI) / 180, o.r + o.depth * t]; return [Math.sin(a) * r, ground(o, b, t), -Math.cos(a) * r]; };
  terraces(k, edge, from, to, Array.from({ length: rows }, (_, i) => 0.03 + i * 0.115));
  // 房子之間與山頂的樹
  for (let i = 0; i < (to - from) * 1.9; i++) {
    const b = from + k.random() * (to - from);
    const t = clear.some(([a, c]) => b > a && b < c) ? 0.42 + k.random() * 0.56 : 0.2 + k.random() * 0.8;
    const [x, y, z] = edge(b, t);
    if (y < 14 || (b > 14 && b < 18.6 && t > 0.8)) continue;
    const s = 7 + k.random() * 7;
    k.mesh(new THREE.IcosahedronGeometry(s, 0), { color: [0x3c6450, 0x2f5648, 0x476c50][i % 3]!, light: 0xffd0a0, power: 0.05 }, [x, y + s * 0.4, z]);
  }
  const wall = [0x7c7a78, 0x8c8478, 0x6a7078, 0x94887c, 0x64706c];
  const pane = [0xffd9a0, 0xe6f2ff, 0xffc27a, 0xd8ffe8];
  for (let row = 0; row < rows; row++)
    for (let b = from + row * 0.4; b < to; b += 1.55 + k.random() * 0.8) {
      const t = 0.04 + row * 0.115 + k.random() * 0.03;
      if (k.random() < 0.1 + row * 0.07 || (row >= bare && clear.some(([a, c]) => b > a && b < c))) continue;
      const [w, h] = [17 + k.random() * 13, 17 + k.random() ** 2 * (34 - row * 4)];
      k.at({ bearing: b, r: o.r + o.depth * t, y: ground(o, b, t) - 34, turn: (k.random() - 0.5) * 34 }, (g) => {
        g.box([w, h + 34, 16], [0, 0, 0], { color: wall[Math.floor(k.random() * 5)]!, light: 0xffb070, power: 0.1, windows: { color: pane[Math.floor(k.random() ** 1.6 * 4)]!, on: 0.3 + k.random() * 0.35, size: [4.4, 4.6], power: 0.85 } });
        g.box([w * 0.42, 5, 8], [w * 0.16, h + 34, 0], { color: 0x5a6a80 }); // 頂樓的水塔與加蓋
      });
    }
}

export default city({
  sky: { horizon: 0x2b3f6c },
  echo: 'mountains',
  build(k) {
    // 郵輪停靠的碼頭往內縮，船身下緣才露得出來
    const pier = (b: number) => (b > 19 && b < 45 ? 948 : shoreline(b));
    k.land({ from: -46, to: 300, r: pier, color: 0x2a3040, light: 0xffb060, power: 0.1 });
    k.land({ from: -100, to: -53, color: 0x2a3040 });
    k.hills({ r: 2300, height: 300, seed: 21, color: 0x24355f, lights: 240 });
    hillside(k, HILL, 3, 90, 8, [[0, 21]], 4);
    hillside(k, LEFT, -96, -57, 5, []);
    k.at({ bearing: -5.5, r: 938, y: 4, turn: 30 }, keelungTower);
    k.at({ bearing: 16.2, r: 1160, y: 236, turn: 4, scale: 1.05 }, guanyin);
    k.at({ bearing: 32, r: 912, y: -3, turn: -4 }, cruise);
    // 貨櫃碼頭：起重機的吊臂朝向港內
    const paint = [0xe8703a, 0x5a90d8, 0xe8703a, 0xdce4f0, 0x5a90d8, 0xe8703a];
    for (let i = 0; i < 6; i++) k.at({ bearing: -43 + i * 5.2, r: 958, y: 5, turn: -58 + i * 3, scale: 1.12 }, (g) => gantry(g, paint[i]!, i === 1 || i === 4));
    const boxes = [0xb8482e, 0x2f6ea8, 0x3a8a5a, 0xc88a2a, 0x8a9098, 0x7a3a5a];
    for (let i = 0; i < 75; i++) {
      const tall = 1 + Math.floor(k.random() * 4);
      k.at({ bearing: -45.5 + k.random() * 34, r: 1010 + k.random() * 90, y: 5 }, (g) => {
        for (let n = 0; n < tall; n++) g.box([25, 7.4, 7.5], [0, n * 7.6, 0], { color: boxes[Math.floor(k.random() * 6)]!, light: 0xffc890, power: 0.3, wash: 'even' });
      });
    }
    for (let i = 0; i < 6; i++) k.at({ bearing: -45 + i * 6.4, r: 1030, y: 5 }, (g) => { g.bar([0, 0, 0], [0, 62, 0], 1, { color: 0x8a9098 }); g.lamps([[-3, 63, 0], [3, 63, 0]], 0xffb860, 9); });
    // 遠處電廠的三支大煙囪
    for (const x of [-22, -19.4, -16.8]) k.at({ bearing: x, r: 1850 }, (g) => {
      for (let i = 0; i < 5; i++) g.cylinder(15 - i * 1.4, 13.6 - i * 1.4, 62, [0, i * 62, 0], { color: i % 2 ? 0xd04a3a : 0xe8e6e2, light: i % 2 ? 0xff5a40 : 0xffffff, power: 0.3, wash: 'even' }, 10);
      g.lamps([[0, 314, 0], [0, 190, 13]], 0xff3b2a, 9, true);
    });
    // 港口市區
    k.blocks({ from: -11, to: 19, count: 22, r: [905, 950], height: [16, 40], width: [18, 28], colors: [0x7c7a78, 0x6a7078, 0x8c8478], windows: { color: 0xffe0b0, on: 0.55, size: [4.4, 4.6] }, clear: [[-9, -2], [18.5, 24]] });
    k.blocks({ from: -98, to: -60, count: 30, r: [900, 1060], height: [24, 100], width: [20, 34], colors: [0x7c7a78, 0x64707c, 0x8c8478], windows: { color: 0xffe0b0, on: 0.5, size: [4.6, 4.6] }, beacon: true });
    k.blocks({ from: 45, to: 100, count: 40, r: [890, 950], height: [20, 80], width: [20, 34], colors: [0x7c7a78, 0x64707c, 0x8c8478], windows: { on: 0.5, size: [4.6, 4.6] } });
    k.blocks({ from: 100, to: 300, count: 90, height: [18, 80], width: [20, 34], colors: [0x6c6a68, 0x586470, 0x7c7468] });
    k.hills({ from: 95, to: 290, r: 1500, height: 260, seed: 6, color: 0x20343c, lights: 120 });
    // 港內的小漁船與巡邏艇
    for (let i = 0; i < 9; i++) k.at({ bearing: -34 + i * 8.5, r: 690 + (i % 3) * 60, turn: k.random() * 60 - 30 }, (g) => {
      const look: Look = { color: i % 2 ? 0xe8ecf4 : 0x3a78b0, light: 0xffe0c0, power: 0.35, wash: 'even' };
      g.extrude([[-17, 0], [13, 0], [19, 5], [-17, 4]], 8, [0, 0, 0], look);
      g.box([11, 6, 6], [-4, 4, 0], { color: 0xe8ecf4, light: 0xfff0d8, power: 0.4 });
      g.lamps([[-4, 15, 0], [12, 7, 0]], 0xffe0b0, 3);
    });
    k.quay({ from: -45, to: 18, color: 0xffb860 });
    k.quay({ from: 46, to: 300, color: 0xffb860 });
    k.quay({ from: -99, to: -54, color: 0xffb860 });
    k.at({ bearing: -49, r: 990 }, (g) => { g.lathe([[7, 0], [5, 26], [7, 27], [4, 31], [4, 38], [0, 43]], [0, 0, 0], { color: 0xd8402c, light: 0xff5a40, power: 0.6 }, 10); g.lamps([[0, 36, 0]], 0xff5040, 11, true); });
  },
});
