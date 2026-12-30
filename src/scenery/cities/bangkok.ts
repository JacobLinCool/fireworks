import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
const GOLD: Look = { color: 0xf0b840, light: 0xffb838, power: 0.72, wash: 'even' };
const GILT: Look = { color: 0xffd878, light: 0xffc858, power: 1.1, wash: 'even' };

/** 一圈圈輪廓往上接成的塔身，每圈的點數要一樣 */
function loft(g: Pen, rings: Vec3[][], look: Look, cap = false) {
  const pos: number[] = [];
  for (let j = 1; j < rings.length; j++)
    rings[j]!.forEach((c, i, top) => {
      const low = rings[j - 1]!;
      const k = (i + 1) % top.length;
      pos.push(...low[i]!, ...low[k]!, ...c, ...c, ...low[k]!, ...top[k]!);
    });
  if (cap) rings.at(-1)!.forEach((p, i, top) => pos.push(...p, ...top[(i + 1) % top.length]!, 0, p[1], 0));
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 高棉式塔的平面：四個角往內折成好幾階。半寬 1 */
const FINE: Point[] = [[1, 0.42], [0.86, 0.42], [0.86, 0.66], [0.66, 0.66], [0.66, 0.86], [0.42, 0.86], [0.42, 1]];
const COARSE: Point[] = [[1, 0.5], [0.8, 0.5], [0.8, 0.8], [0.5, 0.8], [0.5, 1]];
const redent = (quarter: Point[], w: number, y: number): Vec3[] =>
  [0, 1, 2, 3].flatMap((q) => quarter.map(([a, b]): Vec3 => (q === 0 ? [a * w, y, b * w] : q === 1 ? [-b * w, y, a * w] : q === 2 ? [-a * w, y, -b * w] : [b * w, y, -a * w])));

/** 鄭王廟的塔身貼滿碎瓷，米白裡帶著綠、粉紅與黃 */
const TILE = [0xf0e6cc, 0xd8dcc0, 0xf4ead4, 0xe8c8b0, 0xf0e2b8, 0xc8d8c8];

/** 高棉式塔：把輪廓分成許多層，每層都有往外凸的線腳 */
function prang(g: Pen, profile: Point[], layers: number, quarter: Point[], power = 0.42) {
  const top = profile.at(-1)![1];
  const width = (y: number) => {
    const i = Math.max(1, profile.findIndex((p) => p[1] >= y - 1e-6));
    const [p, q] = [profile[i - 1]!, profile[i]!];
    return p[0] + (q[0] - p[0]) * ((y - p[1]) / (q[1] - p[1] || 1));
  };
  // 越往上每層越薄
  const at = (i: number) => top * (1 - (1 - i / layers) ** 1.25);
  for (let i = 0; i < layers; i++) {
    const [y, h] = [at(i), at(i + 1) - at(i)];
    const [w, n] = [width(y), width(at(i + 1))];
    const look: Look = { color: TILE[i % TILE.length]!, light: 0xffc474, power: power * (0.86 + 0.28 * ((i * 7) % 5) / 4), wash: 'up' };
    loft(g, [redent(quarter, w * 0.95, y), redent(quarter, w * 0.93, y + h * 0.55)], { ...look, power: look.power! * 0.8, windows: { color: 0xffe2a8, on: 0.5, size: [2, 3], power: 0.2 } }); // 一格格的小亮點是牆上的瓷片與力士像
    loft(g, [redent(quarter, w * 0.93, y + h * 0.55), redent(quarter, w * 0.985, y + h * 0.76), redent(quarter, n * 0.95, y + h)], { ...look, wash: 'even' });
  }
}

/** 鄭王廟：主塔與四角的小塔，四面有很陡的階梯，中段四個壁龕 */
function watArun(g: Pen) {
  const stone: Look = { color: 0xe8dcc0, light: 0xffd490, power: 0.4 };
  // 臺基
  g.box([236, 9, 150], [0, 0, 0], { color: 0xe4dccc, light: 0xffd8a0, power: 0.32 });
  g.in({ at: [0, 9, 0] }, (m) => {
    prang(m, [[60, 0], [55, 16], [48, 19], [44, 38], [38, 41], [34, 60], [29, 63], [26, 84], [21, 88], [19, 108], [17.5, 126]], 23, FINE, 0.56);
    // 塔身中段：四面壁龕，尖頂的龕楣，裡面是騎象的神像
    for (const turn of [0, 90, 180, 270])
      m.in({ turn }, (f) => {
        f.box([13, 21, 5], [0, 108, 15.5], stone);
        f.extrude([[-7.5, 0], [7.5, 0], [4.6, 4], [3.6, 9], [0, 16], [-3.6, 9], [-4.6, 4]], 4, [0, 128, 16.5], { ...GILT, power: 0.7 });
        f.box([7, 13, 1], [0, 111, 18], { color: 0x3a5a48, light: 0x60ffb0, power: 0.35, wash: 'even' });
        f.box([3.4, 7, 2], [0, 111, 18.6], { color: 0xf0e8d8, light: 0xffe8b8, power: 0.9, wash: 'even' });
        // 階梯分三段，越上面越陡
        f.extrude([[43, 0], [70, 0], [43, 26]], 11, [0, 0, 0], stone);
        f.in({ turn: -90 }, (s) => {
          s.extrude([[46, 0], [72, 0], [46, 28]], 13, [0, 0, 0], { ...stone, power: 0.55 });
          s.extrude([[32, 24], [48, 24], [32, 62]], 9, [0, 0, 0], { ...stone, power: 0.5 });
          s.extrude([[22, 58], [35, 58], [22, 104]], 7, [0, 0, 0], { ...stone, power: 0.45 });
        });
      });
    // 正面階梯的踏階與兩側扶手
    for (const [z0, y0, z1, y1, w] of [[72, 0, 46, 28, 13], [48, 24, 32, 62, 9], [35, 58, 22, 104, 7]] as const) {
      const n = Math.round((y1 - y0) / 3.2);
      for (let i = 0; i < n; i++) m.box([w * 0.7, 1, 0.8], [0, y0 + ((y1 - y0) * (i + 0.5)) / n, z0 + ((z1 - z0) * (i + 0.5)) / n + 0.5], { color: 0x8a7c64, light: 0xffc070, power: 0.1, wash: 'even' });
      for (const s of [-1, 1]) m.bar([(s * w) / 2, y0 + 1, z0], [(s * w) / 2, y1 + 1, z1], 0.8, { ...stone, power: 0.75, wash: 'even' });
    }
    // 上段是玉米狀的塔頂，頂端有金色三叉與寶冠
    m.in({ at: [0, 124, 0] }, (u) => {
      prang(u, [[15, 0], [14, 13], [10.8, 16], [11.8, 28], [11.2, 50], [8.8, 66], [4.8, 74], [2, 78]], 13, FINE, 0.62);
      u.cylinder(1.6, 0.5, 20, [0, 77, 0], GILT, 6);
      for (const [y, r] of [[80, 5], [86, 3.6]] as const) for (const turn of [0, 60, 120]) u.in({ turn }, (t) => t.tube([[-r, y + 7, 0], [-r * 0.8, y + 1, 0], [0, y, 0], [r * 0.8, y + 1, 0], [r, y + 7, 0]], 0.5, GILT));
      u.lamps([[0, 98, 0]], 0xffe0a0, 3);
    });
    // 主塔身上的四座小尖塔
    for (const x of [-26, 26]) for (const z of [-26, 26]) m.in({ at: [x, 62, z] }, (s) => prang(s, [[5, 0], [4.4, 14], [3.6, 16], [3.8, 26], [2.4, 36], [0.5, 42]], 5, COARSE, 0.58));
  });
  // 四角的小塔，造型相同、細長許多
  for (const x of [-96, 96])
    for (const z of [-54, 54])
      g.in({ at: [x, 9, z] }, (s) => {
        prang(s, [[16, 0], [13.5, 12], [11.5, 14], [10, 28], [8.4, 31], [7.4, 48], [6.8, 50], [7.6, 56], [7.4, 70], [5.6, 84], [2.6, 92], [0.8, 96]], 11, COARSE, 0.56);
        for (const turn of [0, 90, 180, 270]) s.in({ turn }, (f) => { f.box([5, 10, 2], [0, 34, 8], stone); f.cylinder(3.4, 0.2, 8, [0, 44, 7.4], { ...GILT, power: 0.6 }, 4); });
        s.cylinder(0.8, 0.2, 13, [0, 94, 0], GILT, 5);
      });
  // 塔與塔之間的方形小殿
  for (const [x, z] of [[0, 62], [-98, 0], [98, 0]] as const)
    g.in({ at: [x, 9, z] }, (s) => {
      if (z) return;
      prang(s, [[12, 0], [11, 18], [9, 20], [7, 32], [4, 42], [1, 52]], 6, COARSE, 0.5);
    });
}

/** 泰式佛寺屋頂：好幾截互相套疊、越中間越高，坡面往內凹，橘瓦綠邊，屋脊兩端是金色尖角 */
function thaiRoof(g: Pen, w: number, d: number, h: number, tiers: number, tile = 0xe07020, border = 0x1f7a48, light = 0xff8a30) {
  const slope = (k: number, y: number): Point[] => [[0.5, 0], [0.4, 0.13], [0.385, 0.2], [0.26, 0.42], [0.245, 0.49], [0.11, 0.76], [0, 1]].map(([z, t]) => [z! * d * k, y + t! * h]);
  const both = (s: Point[]): Point[] => [...s, ...s.slice(0, -1).reverse().map(([x, y]): Point => [-x, y])];
  for (let i = 0; i < tiers; i++) {
    const len = w * (1 - (i * 0.42) / tiers);
    const y = i * h * 0.13;
    const k = 1 - i * 0.03;
    g.in({ at: [0, y, 0], turn: 90 }, (s) => {
      s.extrude(both(slope(k, 0)), len, [0, 0, 0], { color: border, light: border === 0x1f7a48 ? 0x50d080 : 0xffa040, power: 0.34, wash: 'even' });
      s.extrude(both(slope(k, 0).map(([z, t]): Point => [z * 1.01, t + 0.5])), len * 0.86, [0, 0, 0], { color: tile, light, power: 0.5, wash: 'even' });
    });
    for (const s of [-1, 1]) {
      const x = (s * len) / 2;
      g.in({ at: [x, y, 0], turn: 90 }, (f) => f.extrude(both(slope(k * 1.02, 1)), 1, [0, 0, 0], GILT)); // 山牆的金色封簷板
      g.tube([[x, y + h, 0], [x + s * 1, y + h + 5, 0], [x + s * 4, y + h + 9, 0]], 0.8, GILT);
      g.in({ at: [x + s * 0.5, y - 1, 0], turn: 90 }, (f) => f.extrude(both(slope(k * 0.86, 1)), 0.5, [0, 0, 0], { color: 0xb83a24, light: 0xffa838, power: 0.6, wash: 'even' }));
    }
  }
}

/** 白牆金柱的大殿 */
function hall(g: Pen, w: number, d: number, wall: number, roof: number, tiers: number, tile?: number, border?: number, light?: number) {
  g.box([w * 1.04, 4, d * 1.1], [0, 0, 0], { color: 0xe8e0d0, light: 0xffe0b0, power: 0.4 });
  g.box([w * 0.88, wall, d * 0.74], [0, 4, 0], { color: 0xf0e6d4, light: 0xffc870, power: 0.5, windows: { color: 0xffc860, on: 1, size: [8, wall], power: 0.5 } });
  const n = Math.round(w / 9);
  for (let i = 0; i <= n; i++) g.box([1.6, wall, 1.6], [(i / n - 0.5) * w * 0.94, 4, d * 0.44], GOLD);
  g.in({ at: [0, 4 + wall, 0] }, (r) => thaiRoof(r, w * 1.08, d * 1.12, roof, tiers, tile, border, light));
}

/** 大皇宮與玉佛寺：白色城牆後面是金塔、藏經閣、碧隆天神殿與多層屋頂的大殿 */
function grandPalace(g: Pen) {
  // 城垛白牆與紅瓦牆簷
  const wall: Look = { color: 0xf0ece0, light: 0xffe4b8, power: 0.42 };
  g.box([330, 15, 5], [0, 0, 66], wall);
  g.gable(334, 5, 11, [0, 15, 66], { color: 0xd86830, light: 0xff8840, power: 0.45, wash: 'even' });
  for (const x of [-165, -84, 0, 84, 165]) {
    g.box([15, 20, 12], [x, 0, 66], wall);
    g.cylinder(12, 6, 6, [x, 20, 66], { color: 0x2a7a50, light: 0x60e090, power: 0.4 }, 4);
    g.cylinder(6, 0.3, 13, [x, 26, 66], GILT, 4);
  }
  // 金色舍利塔：鐘形塔身與一圈圈的尖錐
  g.in({ at: [22, 0, 6] }, (s) => {
    const p: Point[] = [[30, 0], [30, 7], [27, 8], [27, 13], [24, 14], [24, 19], [21.5, 20], [22, 24], [20, 25], [20, 29], [18.5, 30], [18, 38], [16.6, 48], [13.4, 57], [9, 62]];
    s.lathe(p, [0, 0, 0], { ...GOLD, power: 0.62, wash: 'up' }, 28);
    s.box([13, 7, 13], [0, 62, 0], GOLD);
    s.cylinder(5, 5, 6, [0, 69, 0], GOLD, 10);
    for (let i = 0; i < 12; i++) s.cylinder(6 - i * 0.42, 5 - i * 0.42, 2.7, [0, 75 + i * 2.7, 0], i % 2 ? GILT : GOLD, 12);
    s.cylinder(1, 0.2, 22, [0, 107, 0], GILT, 6);
  });
  // 藏經閣：方形柱廊上一層層縮小的尖頂
  g.in({ at: [-18, 0, 4] }, (s) => {
    s.box([42, 9, 42], [0, 0, 0], { color: 0xe8e4d8, light: 0xffe0b0, power: 0.42 });
    s.box([24, 28, 24], [0, 9, 0], { color: 0x2f6a5c, light: 0xffc850, power: 0.45 });
    for (let i = 0; i < 6; i++) for (const turn of [0, 90, 180, 270]) s.in({ turn }, (f) => f.box([1.7, 28, 1.7], [-15 + i * 6, 9, 15], GILT));
    for (let i = 0; i < 8; i++) {
      const w = 26 - i * 2.9;
      s.cylinder(w, w * 0.74, 4.2, [0, 37 + i * 4.6, 0], i % 2 ? GOLD : { color: 0x2a8a60, light: 0x90e060, power: 0.5, wash: 'even' }, 4);
      s.cylinder(w * 1.03, w * 1.03, 0.9, [0, 37 + i * 4.6, 0], GILT, 4);
    }
    s.lathe([[4, 0], [3.4, 6], [1.6, 12], [1.2, 22], [0.4, 42]], [0, 73, 0], GILT, 8);
  });
  // 碧隆天神殿：十字形屋頂上立著高棉式的塔
  g.in({ at: [-66, 0, 0] }, (s) => {
    for (const turn of [0, 90]) s.in({ turn }, (c) => hall(c, 66, 26, 20, 18, 2, 0x2f5a90, 0xd87028, 0x4078c0));
    s.in({ at: [0, 40, 0] }, (p) => prang(p, [[7, 0], [6.6, 12], [7, 18], [6.4, 34], [4.4, 44], [1, 52]], 13, COARSE, 0.55));
    s.cylinder(0.8, 0.2, 12, [0, 91, 0], GILT, 5);
  });
  // 玉佛寺大殿
  g.in({ at: [100, 0, -6], turn: -18 }, (s) => hall(s, 112, 50, 24, 34, 3, 0x2c3f78, 0xe07020, 0x3f62b0));
  g.in({ at: [-132, 0, -4], turn: 24 }, (s) => hall(s, 70, 34, 18, 24, 3));
}

/** 王權大廈：玻璃方塔上有一條盤旋的缺口，像素方塊一格格缺掉 */
function mahanakhon(g: Pen) {
  const [n, rows, s, h] = [7, 58, 6.4, 5.6];
  const solid = (x: number, y: number, z: number) => {
    if (x < 0 || z < 0 || x >= n || z >= n || y < 0 || y >= rows) return false;
    const [cx, cz] = [x - (n - 1) / 2, z - (n - 1) / 2];
    const edge = Math.max(Math.abs(cx), Math.abs(cz));
    if (edge < 1.5) return true;
    const a = (Math.atan2(cz, cx) / (Math.PI * 2) + 1) % 1;
    const noise = Math.abs(Math.sin(x * 12.9898 + z * 78.233 + Math.floor(y / 2) * 37.7) * 43758.5453) % 1;
    // 缺口的中心高度隨角度上升，繞塔一圈半
    for (const turn of [0, 1]) {
      const centre = 21 + (a + turn) * 26;
      const reach = (turn ? 4.6 : 3.4) * (0.45 + noise) * (edge > 2.5 ? 1 : 0.55);
      if (Math.abs(y - centre) < reach && centre < rows + 3) return false;
    }
    return !(y > rows - 7 && (cx + cz) * 0.8 + noise * 3 > rows - y); // 頂端一角缺掉
  };
  const faces: [number[], number[]] = [[], []];
  const quad = (list: number[], o: Vec3, u: Vec3, v: Vec3) => {
    const p = (a: number, b: number) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b];
    list.push(...p(0, 0), ...p(1, 0), ...p(0, 1), ...p(0, 1), ...p(1, 0), ...p(1, 1));
  };
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < n; x++)
      for (let z = 0; z < n; z++) {
        if (!solid(x, y, z)) continue;
        const o: Vec3 = [(x - n / 2) * s, y * h, (z - n / 2) * s];
        // 露在缺口裡的面比較亮，看得出一格格的陽臺
        const put = (dx: number, dy: number, dz: number, at: Vec3, u: Vec3, v: Vec3) => {
          if (solid(x + dx, y + dy, z + dz)) return;
          const outside = x + dx < 0 || z + dz < 0 || x + dx >= n || z + dz >= n;
          quad(faces[outside ? 0 : 1], at, u, v);
        };
        put(0, 0, 1, [o[0], o[1], o[2] + s], [s, 0, 0], [0, h, 0]);
        put(0, 0, -1, o, [s, 0, 0], [0, h, 0]);
        put(1, 0, 0, [o[0] + s, o[1], o[2]], [0, 0, s], [0, h, 0]);
        put(-1, 0, 0, o, [0, 0, s], [0, h, 0]);
        put(0, 1, 0, [o[0], o[1] + h, o[2]], [s, 0, 0], [0, 0, s]);
        put(0, -1, 0, o, [s, 0, 0], [0, 0, s]);
      }
  const looks: Look[] = [
    { color: 0x5a7694, light: 0x80b0ff, power: 0.17, wash: 'even', windows: { color: 0xe4eeff, on: 0.45, size: [3.2, 5.6], power: 0.5 } },
    { color: 0xa8b8cc, light: 0xffd8a0, power: 0.62, wash: 'even' },
  ];
  faces.forEach((f, i) => g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(f, 3)), looks[i]));
  g.lamps([[-10, rows * h + 6, -10]], 0xff3b2a, 7, true);
}

/** 拉瑪八世橋：單邊倒 Y 形的金頂橋塔，金色鋼索斜斜拉住橋面 */
function ramaBridge(g: Pen) {
  const tower: Look = { color: 0xe0c890, light: 0xffc460, power: 0.62 };
  for (const z of [-15, 15]) g.bar([0, 0, z], [0, 66, 0], 4.4, tower, 6);
  g.cylinder(5, 3.4, 100, [0, 62, 0], tower, 8);
  g.lathe([[4, 160], [5, 163], [3.4, 168], [1.4, 176], [0, 186]], [0, 0, 0], GILT, 8);
  const deck = (x: number) => 17 + 4 * Math.cos(x / 180);
  for (let i = -5; i < 12; i++) g.extrude([[i * 26, deck(i * 26)], [(i + 1) * 26, deck((i + 1) * 26)], [(i + 1) * 26, deck((i + 1) * 26) - 4], [i * 26, deck(i * 26) - 4]], 24, [0, 0, 0], { color: 0x9a9488, light: 0xffc878, power: 0.5, wash: 'even' });
  const cable: Look = { color: 0xffd060, light: 0xffbc40, power: 0.62, wash: 'even' };
  for (let i = 0; i < 20; i++) {
    const x = 28 + i * 13;
    for (const z of [-9, 9]) g.bar([0, 84 + i * 3.7, 0], [x, deck(x), z], 0.55, cable, 3);
    if (i % 2 === 0) g.bar([0, 84 + i * 3.7, 0], [-26 - i * 5, deck(0), 0], 0.65, cable, 3);
  }
  g.string([-120, 26, 12], [310, 24, 12], 32, 0xffd090, 3.4, -4);
  for (const x of [-120, 310]) g.box([12, 16, 26], [x, 0, 0], tower);
}

/** 長尾船：細長翹首的木船，船篷上有燈 */
function longtail(g: Pen, hue: number) {
  g.extrude([[-26, 4], [-20, 0.6], [16, 0.4], [24, 4], [33, 11], [31.5, 11.4], [22, 6], [14, 3.6], [-24, 3.8]], 5, [0, 0, 0], { color: 0x8a5a30, light: 0xffb060, power: 0.6, wash: 'even' });
  g.box([27, 0.8, 6], [-5, 9, 0], { color: hue, light: hue, power: 0.7, wash: 'even' });
  for (const x of [-18, -9, 0, 8]) for (const z of [-2.6, 2.6]) g.box([0.4, 6, 0.4], [x, 3.4, z], { color: 0xe0d0b0, light: 0xffd090, power: 0.6 });
  g.bar([-25, 5, 0], [-40, 0, 0], 0.4, { color: 0x606060 }, 3);
  g.string([-18, 8.6, 3.2], [8, 8.6, 3.2], 7, 0xffd890, 2);
  g.ball(1.1, [32, 10.4, 0], { color: hue, light: 0xff60a0, power: 0.9 }, 6);
}

/** 御用金船：船頭是昂首的金色神鳥，整排划槳手 */
function royalBarge(g: Pen) {
  const hull: Look = { color: 0xd89a30, light: 0xffb030, power: 0.8, wash: 'even' };
  g.extrude([[-46, 13], [-40, 5], [-26, 0.6], [28, 0.6], [40, 4], [47, 11], [42, 8.4], [28, 4.4], [-26, 4.4], [-38, 9]], 5.4, [0, 0, 0], hull);
  g.tube([[42, 7, 0], [49, 12, 0], [50, 17, 0], [47.5, 20, 0], [50, 22, 0], [54, 21, 0]], 1.3, GILT, { smooth: true, sides: 6 });
  g.cylinder(1.2, 0.1, 3, [49.4, 22, 0], GILT, 5);
  g.tube([[-44, 11, 0], [-50, 16, 0], [-51, 22, 0]], 1, GILT, { smooth: true });
  for (const x of [-7, 7]) for (const z of [-2, 2]) g.box([0.6, 8, 0.6], [x, 4, z], GILT);
  g.in({ at: [0, 12, 0] }, (s) => s.cylinder(9, 1, 6, [0, 0, 0], { color: 0xb82a20, light: 0xff7040, power: 0.8, wash: 'even' }, 4));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const e of [-1, 1]) {
    const x = s * (13 + i * 2.4);
    g.bar([x, 5.4, e * 2.4], [x + 1.4, 0.4, e * 8], 0.24, GILT, 3);
  }
  g.string([-36, 7, 3], [36, 7, 3], 18, 0xffd070, 2);
}

/** 沿河的老街屋與小寺廟 */
function riverside(k: Kit, from: number, to: number, r: number, clear: Point[]) {
  for (let b = from; b < to; ) {
    const w = 26 + k.random() * 24;
    const step = (w + 5) / r / RAD;
    const bearing = b + step / 2;
    b += step;
    if (clear.some(([x, y]) => bearing + step / 2 > x && bearing - step / 2 < y)) continue;
    const temple = r < 930 && k.random() < 0.08;
    k.at({ bearing, r, y: 5, turn: k.random() * 8 - 4 }, (g) => {
      if (temple) return hall(g, 44, 24, 13, 19, 2);
      const h = 12 + k.random() * 14;
      const c = [0xd8c8a0, 0xb8ccc0, 0xd0a890, 0xc8c4bc, 0x9a7858][Math.floor(k.random() * 5)]!;
      g.box([w, h, 18], [0, 0, 0], { color: c, light: 0xffc080, power: 0.2, windows: { color: 0xffd8a0, on: 0.6, size: [4.6, 5.4], power: 0.8 } });
      if (k.random() < 0.6) g.gable(w + 3, 8, 22, [0, h, 0], { color: [0x9a4a30, 0x6a5a50, 0x3f6a58][Math.floor(k.random() * 3)]!, light: 0xffa060, power: 0.1, wash: 'even' });
    });
  }
}

export default city({
  sky: { horizon: 0x33396a },
  echo: 'open',
  build(k) {
    k.land({ from: -36, to: 252, color: 0x2a3038 });
    k.land({ from: -108, to: -58, color: 0x2a3038 });
    k.at({ bearing: -3, r: 1040, y: 5, scale: 1.52 }, watArun);
    k.at({ bearing: 28.5, r: 1000, y: 5, scale: 1.4 }, grandPalace);
    k.at({ bearing: -29, r: 1130, y: 5, scale: 0.98, turn: 24 }, mahanakhon);
    k.at({ bearing: -50, r: 960, turn: 4 }, ramaBridge);

    // 塔前的白色河岸亭子與寺院山門
    for (const [b, s] of [[-9.5, 0.9], [3.5, 0.9]] as const) k.at({ bearing: b, r: 898, y: 5, scale: s, turn: 90 }, (g) => hall(g, 40, 26, 11, 18, 2, 0x2a7a50, 0xe07028, 0x58d088));
    k.at({ bearing: -3, r: 893, y: 5, scale: 0.8 }, (g) => hall(g, 52, 22, 10, 17, 3));

    const clear: Point[] = [[-13.5, 7.5], [13.2, 43.8]];
    riverside(k, -35, 100, 902, clear);
    riverside(k, -35, 100, 950, clear);
    riverside(k, -107, -59, 902, []);
    // 遠處的現代高樓，主要在畫面左後方與右側
    const glass = { colors: [0x4c5870, 0x5c6078, 0x6a6668], windows: { color: 0xfff0d0, on: 0.45, size: [3.6, 4] as Point }, beacon: true };
    k.blocks({ from: -36, to: -14, count: 17, r: [1070, 1300], height: [60, 200], width: [26, 42], bias: 1.2, clear: [[-32, -26]], ...glass });
    k.blocks({ from: 44, to: 100, count: 44, r: [1010, 1300], height: [50, 220], width: [26, 44], bias: 1.5, ...glass });
    k.blocks({ from: -107, to: -58, count: 28, r: [1000, 1250], height: [40, 170], width: [26, 42], bias: 1.6, ...glass });
    k.blocks({ from: 100, to: 250, count: 56, height: [16, 80], roof: 'hip', roofColor: 0x8a4a34, windows: { color: 0xffd8a0 } });

    const lit = { light: 0xa0d080, power: 0.14 };
    k.trees({ from: -14, to: 8, count: 34, r: [884, 905], size: [12, 20], color: 0x2a5a3c, clear: [[-5, -1]], ...lit });
    k.trees({ from: 15, to: 42, count: 38, r: [884, 905], size: [11, 18], color: 0x2a5a3c, ...lit });
    k.trees({ from: -35, to: 250, count: 18, kind: 'palm', size: [14, 24], color: 0x2f5c40, light: 0xffd090, power: 0.14, clear: [[-14, 8], [15, 42]] });
    k.trees({ from: -107, to: -59, count: 9, kind: 'palm', size: [14, 24], color: 0x2f5c40, light: 0xffd090, power: 0.14 });
    k.quay({ from: -35, to: 250, step: 1.4, color: 0xffc070 });
    k.quay({ from: -107, to: -59, step: 1.4, color: 0xffc070 });

    k.at({ bearing: 8, r: 700, turn: 10, scale: 1 }, royalBarge);
    for (const [b, r, turn, hue] of [[-14, 690, -12, 0x2f8ae0], [20, 740, 168, 0xe04a3a], [44, 680, -30, 0xf0b030], [-24, 790, 170, 0xe060a0]] as const) k.at({ bearing: b, r, turn }, (g) => longtail(g, hue));
  },
});
