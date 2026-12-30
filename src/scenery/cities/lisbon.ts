import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RED: Look = { color: 0xd8402c, light: 0xff5a38, power: 0.62, wash: 'even' };
const REDLIT: Look = { color: 0xe8543a, light: 0xff6a40, power: 0.85, wash: 'even' };
const STONE: Look = { color: 0xd8c6a0, light: 0xffcf88, power: 0.42 };
const EDGE: Look = { color: 0xf0e0bc, light: 0xffdc9c, power: 0.62 };
const GLOW: Look = { color: 0xe0a050, light: 0xffb850, power: 0.85, wash: 'even' };

/** 四二五大橋：紅色鋼塔以交叉撐桿相連，橋面是很深的桁架，兩側還有引橋 */
function bridge(g: Pen) {
  const half = 190;
  const side = 118;
  const deck = 62;
  const top = 186;
  for (const s of [-1, 1]) {
    const x = s * half;
    // 塔腳的白色沉箱
    g.box([40, 12, 54], [x, -4, 0], { color: 0xc8c4b8, light: 0xffd8a8, power: 0.5 });
    g.box([34, 5, 48], [x, 8, 0], { color: 0xd8d4c8, light: 0xffd8a8, power: 0.6 });
    for (const z of [-15, 15]) {
      const lean = z * 0.8;
      for (const a of [-4, 4]) g.bar([x + a, 12, z], [x + a * 0.7, top, lean], 1.9, REDLIT, 4);
      g.truss([[x - 4, 12, z], [x - 2.8, top, lean]], [[x + 4, 12, z], [x + 2.8, top, lean]], 13, 0.7, RED);
    }
    // 兩根塔柱之間的橫梁與大 X
    const levels = [12, 36, 56, 84, 110, 136, 160, top];
    for (let i = 1; i < levels.length; i++) {
      const [a, b] = [levels[i - 1]!, levels[i]!];
      const w = (y: number) => 15 - (3 * (y - 12)) / (top - 12);
      g.box([5, 3, w(b) * 2], [x, b - 1.5, 0], REDLIT);
      if (i === 3) continue; // 橋面從這一格穿過
      for (const f of [-3, 3]) {
        g.bar([x + f, a, -w(a)], [x + f, b, w(b)], 1.1, RED);
        g.bar([x + f, a, w(a)], [x + f, b, -w(b)], 1.1, RED);
      }
    }
    g.box([12, 4, 32], [x, top, 0], REDLIT);
    g.lamps([[x, top + 9, -12], [x, top + 9, 12]], 0xff3b2a, 8, true);
    g.lamps([12, 40, 80, 120, 160].flatMap((y): Vec3[] => [[x - 5, y + 6, 16], [x + 5, y + 6, 16]]), 0xffb070, 3);
  }
  // 橋面桁架：上層車道、下層鐵路
  const end = half + side + 60;
  const n = 74;
  for (const z of [-10.5, 10.5])
    for (let i = 0; i < n; i++) {
      const [a, b] = [-end + (i * end * 2) / n, -end + ((i + 1) * end * 2) / n];
      g.bar([a, i % 2 ? deck : deck - 11, z], [b, i % 2 ? deck - 11 : deck, z], 0.8, RED, 3);
      g.bar([a, deck - 11, z], [a, deck, z], 0.6, RED, 3);
    }
  g.box([end * 2, 2, 24], [0, deck, 0], { color: 0xc84a38, light: 0xff7a50, power: 0.8, wash: 'even' });
  g.box([end * 2, 1.6, 23], [0, deck - 12.6, 0], RED);
  g.string([-end, deck + 8, 11], [end, deck + 8, 11], 62, 0xffe0b0, 3);
  g.string([-end, deck - 7, 11.6], [end, deck - 7, 11.6], 40, 0xffb880, 2);
  // 主纜與吊索
  const sag = (x: number) => {
    const a = Math.abs(x);
    if (a <= half) return deck + 10 + (top - deck - 8) * (a / half) ** 2;
    const t = (a - half) / side;
    return top + 2 - (top - deck - 2) * t - 22 * 4 * t * (1 - t) * 0.5;
  };
  for (const z of [-11.4, 11.4]) {
    const xs = Array.from({ length: 53 }, (_, i) => -(half + side) + ((half + side) * i) / 26);
    // 切點剛好落在塔頂，纜索才不會削掉尖角
    const pts = [...xs, -half, half].sort((a, b) => a - b).map((x): Vec3 => [x, sag(x), z]);
    g.tube(pts, 1.25, REDLIT);
    for (const x of xs) if (Math.abs(Math.abs(x) - half) > 6 && sag(x) > deck + 4) g.bar([x, deck, z], [x, sag(x), z], 0.5, { ...RED, power: 0.75 }, 3);
    if (z > 0) g.lamps(Array.from({ length: 77 }, (_, i): Vec3 => { const x = -(half + side) + ((half + side) * i) / 38; return [x, sag(x) + 2, z]; }), 0xffe8c8, 3.4);
  }
  // 岸上的引橋墩
  for (const s of [-1, 1]) for (const [x, w] of [[half + side, 9], [half + side + 44, 6]] as const) for (const z of [-8, 8]) g.box([w, deck - 12, 6], [s * x, 0, z], { color: 0xc8c0b0, light: 0xffc890, power: 0.36 });
}

/** 大耶穌像：四根高柱撐起的門形基座，上面是張開雙臂的耶穌 */
function cristoRei(g: Pen) {
  const wall: Look = { color: 0xd8ccb4, light: 0xffdca8, power: 0.52 };
  const robe: Look = { color: 0xe8dcc4, light: 0xffecc8, power: 0.72, wash: 'even' };
  const fold: Look = { color: 0xb8a888, light: 0xffdca8, power: 0.5, wash: 'even' };
  // 基座：上窄下寬，四面都看得到細長的門洞
  g.box([34, 4, 34], [0, 0, 0], wall);
  for (const turn of [0, 90]) g.in({ turn }, (s) => {
    for (const z of [-9.6, 9.6]) s.extrude([[-13, 0], [-6.4, 0], [-5, 60], [0, 65], [5, 60], [6.4, 0], [13, 0], [9.6, 71], [-9.6, 71]], 4, [0, 4, z], wall);
  });
  g.box([20.6, 1.4, 20.6], [0, 72, 0], EDGE);
  g.box([22, 4.6, 22], [0, 75, 0], wall);
  g.box([23.4, 1.2, 23.4], [0, 79.6, 0], EDGE);
  g.box([8, 3, 8], [0, 80.8, 0], wall);
  g.in({ at: [0, 83.6, 0], scale: 1.2 }, (s) => {
    // 長袍的直褶
    s.in({ scale: [1, 1, 0.74] }, (r) => {
      r.lathe([[3.5, 0], [3.3, 2], [3, 9], [3.1, 14], [3.7, 17.6], [3.6, 20.4], [1.7, 22.4], [1.2, 23.2]], [0, 0, 0], robe, 16);
      for (let i = 0; i < 9; i++) {
        const a = -1.3 + i * 0.325;
        r.bar([Math.sin(a) * 3.4, 0.2, Math.cos(a) * 3.4], [Math.sin(a) * 2.95, 13.4, Math.cos(a) * 2.95], 0.26, i % 2 ? fold : robe, 4);
      }
    });
    // 手臂與垂下的寬袖
    for (const d of [-1, 1]) {
      s.extrude([[0, 21.6], [d * 3.4, 21.5], [d * 11.4, 20.6], [d * 11.2, 17.2], [d * 7, 16.6], [d * 3.2, 14.6], [0, 14.6]], 3.2, [0, 0, 0], robe);
      for (const t of [0.35, 0.6, 0.82]) s.bar([d * 11 * t, 17.2 + t, 1.7], [d * 11 * (t + 0.05), 20.6, 1.7], 0.2, fold, 3);
      s.box([3.6, 1.1, 1.3], [d * 12.7, 18.7, 0], robe);
      s.box([1.6, 0.6, 0.6], [d * 13, 19.7, 0], robe);
    }
    // 頭、頭髮與胸前的心
    s.in({ at: [0, 25, 0.2], scale: [0.84, 1.16, 0.95] }, (h) => h.ball(1.75, [0, 0, 0], robe, 10));
    s.in({ at: [0, 24.6, -0.5], scale: [1.12, 1.2, 0.8] }, (h) => h.ball(1.85, [0, 0, 0], fold, 8));
    for (const d of [-1, 1]) s.bar([d * 1.5, 25.4, 0], [d * 1.6, 21.8, 0.4], 0.62, fold, 5);
    s.cylinder(0.9, 0.2, 2, [0, 22.4, 1.2], fold, 5);
    s.in({ at: [0, 18.4, 2.75], lean: 90 }, (h) => h.cylinder(0.95, 0.95, 0.4, [0, 0, 0], EDGE, 8));
  });
}

/** 貝倫塔：四層方塔與前方的低矮稜堡，處處是盾牌形雉堞與瓜稜圓頂小崗亭 */
function belem(g: Pen) {
  const post = (s: Pen, x: number, y: number, z: number, k = 1) =>
    s.in({ at: [x, y, z], scale: k }, (p) => {
      p.cylinder(0.2, 1.5, 1.8, [0, -1.8, 0], EDGE, 8);
      p.cylinder(1.5, 1.5, 3.4, [0, 0, 0], STONE, 8);
      p.box([0.6, 1.8, 3.2], [0, 0.9, 0], { color: 0x5a4028, light: 0xffa850, power: 0.5 });
      p.cylinder(1.75, 1.75, 0.4, [0, 3.4, 0], EDGE, 8);
      p.lathe([[1.6, 0], [1.5, 0.9], [0.9, 1.9], [0.3, 2.4], [0.3, 3]], [0, 3.8, 0], EDGE, 8);
      p.ball(0.4, [0, 7, 0], EDGE, 5);
    });
  const crown = (s: Pen, w: number, y: number, z: number) => {
    const n = Math.round(w / 1.7);
    for (let i = 0; i < n; i++) s.extrude([[-0.6, 0], [0.6, 0], [0.6, 1.3], [0.32, 1.9], [0, 2.1], [-0.32, 1.9], [-0.6, 1.3]], 0.4, [-w / 2 + (i + 0.5) * (w / n), y, z], EDGE);
  };
  // 稜堡：伸進水裡的六角平台
  const bastion: Point[] = [[-31, 7], [-26, 13], [-6, 13], [-2, 8], [-2, -8], [-6, -13], [-26, -13], [-31, -7]];
  g.in({ lean: -90 }, (s) => s.extrude(bastion.map(([x, z]): Point => [x, -z]), 9.4, [0, 0, 3.7], { ...STONE, wash: 'even', power: 0.36 }));
  g.box([22, 0.7, 0.6], [-16, 7.6, 13], EDGE);
  for (let i = 0; i < 6; i++) g.box([1.5, 1.7, 0.5], [-24.5 + i * 3.4, 2.8, 12.9], { color: 0x3a2a1c, light: 0xff9a40, power: 0.3 });
  crown(g, 21, 8.4, 12.8);
  g.in({ at: [-28.6, 0, 10], turn: -50 }, (s) => crown(s, 7, 8.4, 0));
  for (const [x, z] of [[-31, 7], [-26, 13], [-6, 13], [-31, -7], [-26, -13]] as const) post(g, x, 8.6, z);
  // 主塔
  g.box([15, 32, 15], [6, -1, 0], STONE);
  for (const y of [9, 16.5, 22.6]) g.box([15.7, 0.6, 15.7], [6, y, 0], EDGE);
  for (const turn of [0, 90, 180, 270])
    g.in({ at: [6, 0, 0], turn }, (s) => {
      for (const x of [-4.4, 0, 4.4]) {
        s.extrude([[-0.85, 0], [0.85, 0], [0.85, 2], [0, 3], [-0.85, 2]], 0.4, [x, 18, 7.5], GLOW);
        if (x) s.box([1.2, 1.8, 0.4], [x, 11.6, 7.5], GLOW);
      }
      // 二樓外挑的拱廊陽台
      s.box([9, 0.8, 2.6], [0, 9.8, 8.4], EDGE);
      s.arcade(9, 4, 0.5, 5, [0, 10.6, 9.4], EDGE, { open: 0.66 });
      s.box([9.6, 0.5, 2.8], [0, 14.6, 8.4], EDGE);
      s.box([8.4, 3.4, 0.4], [0, 10.8, 7.7], { ...GLOW, power: 0.55 });
      // 三樓頂端的走道與雉堞
      s.box([17.4, 1.2, 1.4], [0, 24.4, 8], EDGE);
      crown(s, 16.4, 25.6, 8.4);
      post(s, -8.3, 25, 8.3, 0.95);
      crown(s, 11, 31.4, 5.9);
    });
  g.box([12.6, 7, 12.6], [6, 24.6, 0], STONE);
  g.box([13.2, 0.6, 13.2], [6, 31, 0], EDGE);
  for (const x of [-6, 6]) for (const z of [-6, 6]) post(g, 6 + x, 31.6, z, 0.8);
  // 通往岸邊的棧橋
  g.box([26, 0.8, 3], [26, 1.6, 4], { color: 0x8a7458, light: 0xffc080, power: 0.4 });
}

/** 聖喬治城堡：山頂一圈有雉堞的石牆與方形塔樓 */
function castle(g: Pen) {
  const wall: Look = { color: 0xc8a878, light: 0xffb458, power: 0.55 };
  const towers = [[-86, 27, 0], [-60, 34, 10], [-34, 30, 14], [-8, 38, 10], [20, 33, 14], [46, 40, 8], [74, 29, 0]] as const;
  towers.forEach(([x, h, z], i) => {
    g.box([15, h, 15], [x, 0, z], wall);
    for (const a of [-5.6, -1.9, 1.9, 5.6]) for (const b of [-6.4, 6.4]) g.box([2.4, 3.4, 2], [x + a, h, z + b], wall);
    for (const b of [-3, 3]) for (const a of [-6.6, 6.6]) g.box([2, 3.4, 2.4], [x + a, h, z + b], wall);
    g.box([1.4, 4, 0.4], [x, h * 0.55, z + 7.6], { color: 0x3a2818 });
    const next = towers[i + 1];
    if (!next) return;
    const [w, cx] = [next[0] - x - 13, (next[0] + x) / 2];
    g.box([w + 2, 22, 5], [cx, 0, (z + next[2]) / 2], { ...wall, power: 0.44 });
    for (let k = 0; k < 4; k++) g.box([2.4, 3, 2], [cx - w / 2 + (k + 0.5) * (w / 4), 22, (z + next[2]) / 2 + 1.6], wall);
  });
  g.box([150, 20, 30], [-6, -14, 8], { ...wall, power: 0.24 });
}

/** 商業廣場：黃色拱廊長樓夾著白色凱旋門，中央是騎馬銅像 */
function praca(g: Pen) {
  const yellow: Look = { color: 0xf0c050, light: 0xffc040, power: 0.5 };
  for (const s of [-1, 1]) {
    g.box([90, 26, 22], [s * 66, 0, -4], { ...yellow, windows: { color: 0xffe0a0, on: 0.4, size: [5.4, 8], power: 0.7 } });
    g.arcade(90, 11, 2, 12, [s * 66, 0, 8.4], { ...yellow, color: 0xf4e4c0 }, { open: 0.62 });
    g.box([88, 9, 0.5], [s * 66, 0.4, 7.2], { ...GLOW, power: 0.6 });
    g.cylinder(66, 58, 6, [s * 66, 26, -4], { color: 0xa85a3c, light: 0xff9a60, power: 0.12, wash: 'even' }, 4);
    // 兩端臨水的方塔
    g.box([26, 40, 26], [s * 118, 0, 4], { ...yellow, windows: { color: 0xffe0a0, on: 0.4, size: [6.4, 9], power: 0.7 } });
    g.box([28, 1.6, 28], [s * 118, 40, 4], EDGE);
    g.cylinder(18, 12, 6, [s * 118, 41, 4], EDGE, 4);
  }
  g.arcade(34, 34, 14, 1, [0, 0, -4], STONE, { open: 0.46, rise: 0.76 });
  for (const x of [-15, -10, 10, 15]) g.cylinder(1.4, 1.2, 25, [x, 1, 5], EDGE, 8);
  g.box([37, 2.4, 18], [0, 34, -4], EDGE);
  g.box([26, 9, 11], [0, 36, -4], STONE);
  for (const [x, h] of [[-5, 7], [0, 11], [5, 7]] as const) g.cylinder(1.8, 0.7, h, [x, 45, -3], EDGE, 6);
  g.box([7, 9, 9], [0, 0, 38], EDGE);
  g.box([2.4, 4, 8], [0, 10, 38], { color: 0x5a8a78, light: 0x90e0c0, power: 0.55 });
  g.cylinder(1, 0.6, 5, [0, 14, 38], { color: 0x5a8a78, light: 0x90e0c0, power: 0.6 }, 6);
}

export default city({
  sky: { horizon: 0x2c3c6c },
  echo: 'open',
  build(k) {
    const ground = { color: 0x3a3634 };
    // 太加斯河由正前方流過橋下，左岸是里斯本，右岸是阿爾馬達
    k.land({ from: 17.2, to: 118, color: 0x343a34 });
    k.land({ from: 118, to: 327, ...ground });
    k.land({ from: 339.5, to: 343.2, ...ground });
    k.land({ from: 326, to: 341, r: 965, ...ground }); // 岸線往後退，讓貝倫塔立在水中
    k.land({ from: -24, to: 24, r: 2150, color: 0x2c3038 });
    k.hills({ from: -28, to: 30, r: 2160, height: 130, seed: 7, color: 0x28325a, lights: 110 });
    k.at({ bearing: 0, r: 1040, turn: 9 }, bridge);

    // 南岸陡峭的河崖，耶穌像立在崖頂
    k.hills({ r: 885, depth: 190, ridge: [[17.4, 6], [19, 46], [22, 70], [28, 78], [36, 66], [48, 58], [60, 70], [74, 48], [90, 56], [104, 36], [116, 10]], rough: 0.02, color: 0x4a5c48, lights: 50 });
    k.at({ bearing: 25.5, r: 1050, y: 66, turn: -10, scale: 1.75 }, cristoRei);
    k.trees({ from: 19, to: 58, count: 40, r: [925, 1000], y: 26, size: [12, 20], color: 0x36543c, light: 0xffc070, power: 0.08, clear: [[23.4, 27.6]] });

    // 北岸：聖喬治城堡下的彩色山坡
    const north: Point[] = [[-84, 8], [-76, 40], [-66, 66], [-57, 92], [-48, 100], [-41, 84], [-35, 52], [-30, 30], [-22, 14], [-18, 6]];
    k.hills({ r: 885, depth: 230, ridge: north, rough: 0.01, color: 0x4a4238 });
    k.at({ bearing: -50, r: 1100, y: 96, scale: 1.35 }, castle);
    k.trees({ from: -58, to: -42, count: 26, r: [1040, 1065], y: 74, size: [14, 22], color: 0x3a5a40, light: 0xffc070, power: 0.14 });
    const colors = [0xf0d090, 0xe8a888, 0xf0e4d0, 0xa8c4d8, 0xe89870, 0xf0c0b8, 0xd8dcc0, 0xf0b860];
    const slope = (from: number, to: number, rows: number, count: number, ridge: Point[], depth: number, power: number, skip?: Point, inset = 0) => {
      const top = (b: number) => {
        const i = Math.max(1, ridge.findIndex((p) => p[0] >= b));
        const [p, q] = [ridge[i - 1]!, ridge[i] ?? ridge.at(-1)!];
        return p[1] + ((q[1] - p[1]) * (b - p[0])) / Math.max(0.1, q[0] - p[0]);
      };
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < count; i++) {
          const b = from + ((to - from) * (i + 0.5 + (j % 2) * 0.5 + (k.random() - 0.5) * 0.4)) / count;
          if (b < from + inset * j) continue; // 邊緣一階一階往內收，不會突然變高
          const t = j / rows;
          if (skip && j < 2 && b > skip[0] && b < skip[1]) continue;
          const w = 17 + k.random() * 10;
          const h = 16 + k.random() * 11;
          k.at({ bearing: b, r: 896 + depth * t + k.random() * 12, y: 4 + top(b) * t ** 0.85, turn: (k.random() - 0.5) * 20 }, (g) => {
            g.box([w, h + 14, 16], [0, -14, 0], { color: colors[Math.floor(k.random() * colors.length)]!, light: 0xffc890, power, windows: { color: 0xffcf88, on: 0.38, size: [5, 6.4], power: 0.75 } });
            g.gable(w * 1.06, 6.6, 18, [0, h, 0], { color: 0xb0533a, light: 0xff8a5c, power: 0.14, wash: 'even' });
          });
        }
    };
    slope(-83, -31, 5, 34, north, 165, 0.2, [-80.5, -61.5]);
    slope(58, 104, 3, 24, [[58, 66], [60, 70], [74, 48], [90, 56], [104, 36]], 140, 0.24, undefined, 4.5);
    slope(29, 58, 1, 18, [[28, 10], [60, 10]], 40, 0.22);

    // 貝倫塔立在水裡
    k.at({ bearing: -26.5, r: 912, y: 1, turn: 8, scale: 2.7 }, belem);
    k.at({ bearing: -71, r: 905, y: 5, turn: -4 }, praca);
    const houses = { colors, light: 0xffc890, power: 0.13, roof: 'gable' as const, roofColor: 0x9a4a36, windows: { color: 0xffcf88, on: 0.38, size: [5, 6.4] as const, power: 0.75 } };
    k.blocks({ from: -112, to: -82, count: 28, r: [900, 1060], height: [20, 40], width: [20, 34], ...houses });
    k.blocks({ from: -36, to: -19, count: 26, r: [990, 1160], height: [26, 52], width: [22, 36], ...houses });
    k.blocks({ from: 100, to: 250, count: 76, height: [16, 38], width: [20, 36], ...houses });
    // 後方零星的現代高樓
    k.blocks({ from: -100, to: -76, count: 9, r: [1350, 1550], height: [90, 170], width: [30, 46], windows: { on: 0.42 }, beacon: true });
    k.trees({ from: -110, to: 250, count: 34, clear: [[-84, 118]] });
    k.trees({ from: -60, to: -20, count: 10, r: [878, 888], kind: 'palm', size: [13, 18], color: 0x3f7a4c, light: 0xffc070, power: 0.25, clear: [[-36, -17]] });
    k.quay({ from: 18, to: 326 });
    k.quay({ from: 327, to: 340, r: 966 });
    // 渡輪與帆船
    for (const [b, r, t] of [[9, 730, 12], [-34, 760, -14], [40, 770, 24]] as const)
      k.at({ bearing: b, r, turn: t }, (g) => {
        g.extrude([[-24, 4], [-21, 0], [21, 0], [26, 5]], 9, [0, 0, 0], { color: 0xf0a030, light: 0xffb040, power: 0.5 });
        g.box([38, 5, 8], [-1, 4, 0], { color: 0xf4f0e8, light: 0xffe8c0, power: 0.35, windows: { color: 0xffe8b8, on: 0.95, size: [3.4, 5], power: 0.8 } });
        g.box([10, 3.4, 6], [8, 9, 0], { color: 0xf4f0e8, light: 0xffe8c0, power: 0.5 });
      });
  },
});
