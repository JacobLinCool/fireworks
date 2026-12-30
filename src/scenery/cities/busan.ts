import * as THREE from 'three';
import { city, shoreline, type Look, type Pen, type Point, type Vec3 } from '../kit';

const HALF = 190;
const SIDE = 120;
const DECK = 50;
const TOP = 196;

/** 沿著橋由左到右換色：藍、紫、粉、白 */
const hue = (x: number) => new THREE.Color().setHSL(0.58 + 0.3 * ((x + HALF + SIDE) / (2 * (HALF + SIDE))), 0.85, 0.68).getHex();

/** 廣安大橋：雙層桁架懸索橋。橋塔的門洞是長拱形，兩端是斜面的錨座 */
function gwangan(g: Pen) {
  const white: Look = { color: 0xf4f2f8, light: 0xffe4e0, power: 0.5 };
  const all = HALF + SIDE;
  const legs = 15;
  for (const x of [-HALF, HALF]) {
    g.box([46, 12, 62], [x, -4, 0], { color: 0xb0aca8, light: 0xffd8b0, power: 0.4 });
    // 塔面垂直於橋身：上下各有一個長拱形開口
    g.in({ at: [x, 8, 0], turn: 90, scale: [1.34, 1, 0.66] }, (s) => {
      const arch = (w: number, lo: number, hi: number): Point[] => [[-w, lo], [w, lo], ...Array.from({ length: 9 }, (_, i): Point => [Math.cos((i / 8) * Math.PI) * w, hi - w + Math.sin((i / 8) * Math.PI) * w])];
      const foot = Array.from({ length: 9 }, (_, i): Point => [Math.cos((i / 8) * Math.PI) * 15.6, 19 + Math.sin((i / 8) * Math.PI) * 15.6]);
      s.extrude([[-24, 0], [-15.6, 0], [-15.6, 18.6], ...foot.slice().reverse(), [15.6, 18.6], [15.6, 0], [24, 0], [20, TOP - 24], [18.5, TOP], [9, TOP], [6.5, TOP - 12], [-6.5, TOP - 12], [-9, TOP], [-18.5, TOP], [-20, TOP - 24]], 12, [0, 0, 0], white, [arch(14.4, 66, TOP - 20)]);
      s.box([46, 7, 14], [0, 39, 0], { ...white, power: 0.45 });
      for (const side of [-1, 1]) s.bar([side * 24.4, 2, 6.6], [side * 19, TOP - 3, 6.6], 0.8, { color: 0xffffff, light: 0xd8b8ff, power: 1, wash: 'even' }, 4);
    });
    g.lamps([[x, TOP + 13, 14], [x, TOP + 13, -14]], 0xff3b2a, 7, true);
  }
  const cable = (x: number) => {
    const u = Math.abs(x);
    return u <= HALF ? DECK + 22 + (TOP - DECK - 22) * (u / HALF) ** 2 : TOP - (TOP - DECK - 14) * ((u - HALF) / SIDE) ** 0.88;
  };
  const n = 62;
  for (const z of [-legs, legs]) {
    // 主纜與吊索：燈光顏色沿著橋漸變
    for (let i = 0; i < n; i++) {
      const [a, b] = [-all + (i / n) * 2 * all, -all + ((i + 1) / n) * 2 * all];
      const lit: Look = { color: 0xf0f0ff, light: hue(a), power: 0.95, wash: 'even' };
      g.bar([a, cable(a), z], [b, cable(b), z], 1.15, lit, 5);
      if (cable(a) > DECK + 20 && Math.abs(Math.abs(a) - HALF) > 4) g.bar([a, DECK + 15, z], [a, cable(a), z], 0.42, { ...lit, power: 0.42 }, 3);
      g.lamps([[a, cable(a) + 1.6, z]], hue(a), 3.6);
    }
    // 雙層橋面之間的桁架
    const m = 56;
    for (let i = 0; i < m; i++) {
      const [a, b] = [-all + (i / m) * 2 * all, -all + ((i + 1) / m) * 2 * all];
      const lit: Look = { color: 0xe8e8f4, light: hue(a), power: 0.62, wash: 'even' };
      const mid = (a + b) / 2;
      g.bar([a, DECK + 1, z], [mid, DECK + 14, z], 0.95, lit, 3);
      g.bar([mid, DECK + 14, z], [b, DECK + 1, z], 0.95, lit, 3);
    }
  }
  const road: Look = { color: 0x6a7080, light: 0xffc890, power: 0.42, wash: 'even' };
  const edge: Look = { color: 0xf0f0ff, light: 0xd8c0ff, power: 0.75, wash: 'even' };
  for (const y of [DECK - 1.5, DECK + 13]) {
    g.box([all * 2, 2.4, 32], [0, y, 0], road);
    g.box([all * 2, 1.6, 1], [0, y + 0.6, 16.4], edge);
  }
  g.string([-all, DECK + 21, 13], [all, DECK + 21, 13], 52, 0xffd8a0, 2.8);
  g.string([-all, DECK + 6, 12], [all, DECK + 6, 12], 44, 0xffb060, 2.4);
  for (const s of [-1, 1]) {
    // 錨座：高大的斜面混凝土，打綠光
    g.extrude([[s * (all - 4), 0], [s * (all + 58), 0], [s * (all + 50), DECK + 14], [s * (all + 24), DECK + 24], [s * (all + 12), DECK + 20]], 44, [0, -2, 0], { color: 0xcfe0d4, light: 0x3dff9a, power: 0.34 });
    for (let i = 1; i < 7; i++) g.box([56 - i * 2.4, 1.2, 1.2], [s * (all + 28 + i * 0.6), i * 9, 22.4], { color: 0xe8fff0, light: 0x6affb4, power: 0.55, wash: 'even' });
    g.box([88, 6, 62], [s * (all + 26), -3, 0], { color: 0xa8a8a8, light: 0x80ffc0, power: 0.2 });
    // 引橋也是雙層桁架，一墩一墩接到岸上
    const len = s < 0 ? 46 : 330;
    const piers = s < 0 ? 0 : 4;
    for (const y of [DECK - 1.5, DECK + 13]) g.box([len, 2.4, 30], [s * (all + 50 + len / 2), y, 0], road);
    g.truss([[s * (all + 50), DECK + 1, 15], [s * (all + 50 + len), DECK + 1, 15]], [[s * (all + 50), DECK + 13, 15], [s * (all + 50 + len), DECK + 13, 15]], Math.ceil(len / 12), 0.9, { color: 0xe8e8f4, light: s < 0 ? 0x5a8cff : 0xff8ad0, power: 0.5, wash: 'even' });
    for (let i = 0; i < piers; i++) {
      const x = s * (all + 122 + i * 80);
      for (const z of [-11, 11]) g.cylinder(4.6, 4.6, DECK - 2, [x, 0, z], { ...white, power: 0.4 }, 8);
      g.box([24, 5, 44], [x, -2, 0], { color: 0xb0aca8, light: 0xffd8b0, power: 0.25 });
    }
    g.string([s * (all + 54), DECK + 21, 13], [s * (all + 50 + len), DECK + 21, 13], Math.ceil(len / 14), 0xffd8a0, 2.8);
  }
}

/** 用一片片平面圍成的旋轉體。帷幕牆的窗戶只有在平面上才看得清楚 */
function facets(g: Pen, profile: Point[], at: Vec3, look: Look, sides: number) {
  const s = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides).toNonIndexed();
  s.computeVertexNormals();
  g.mesh(s, look, at);
}

/** 三瓣弧形平面的超高層住宅，每一瓣高度不同，頂端有金色燈冠 */
function zenith(g: Pen, h: number) {
  const glass: Look = { color: 0x4a5c74, light: 0x86aee0, power: 0.1, windows: { color: 0xffd894, on: 0.5, size: [4, 4.2], power: 0.75 } };
  const crown: Look = { color: 0xffe0a0, light: 0xffc860, power: 0.9, wash: 'even' };
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283 + 0.5;
    const top = h * [1, 0.94, 0.88][i]!;
    const [x, z] = [Math.sin(a) * 13, Math.cos(a) * 13];
    g.in({ at: [x, 0, z], turn: (a * 180) / Math.PI }, (s) => {
      facets(s, [[17.5, 0], [17.5, top * 0.8], [16, top * 0.93], [13.6, top]], [0, 0, 0], glass, 14);
      s.cylinder(14, 13.4, 5, [0, top, 0], crown, 22);
      s.cylinder(18, 18, 1.4, [0, top * 0.8, 0], { ...crown, power: 0.6 }, 22);
      for (const e of [-1.2, 0, 1.2]) s.bar([Math.sin(e) * 17.8, 4, Math.cos(e) * 17.8], [Math.sin(e) * 17.8, top * 0.8, Math.cos(e) * 17.8], 0.5, { ...crown, light: 0xfff0d0, power: 0.35 }, 3);
    });
  }
  g.lamps([[0, h + 12, 0]], 0xff3b2a, 7, true);
}

/** 船帆形的大樓：平面是兩段圓弧，頂端由一側往另一側斜斜彎上去 */
function sail(g: Pen, w: number, h: number, flip: number) {
  const n = 14;
  const glass: Look = { color: 0x7e94ac, light: 0x9cc4f0, power: 0.17, windows: { color: 0xffe8c0, on: 0.42, size: [4, 4.2], power: 0.6 } };
  const p = (u: number, side: number): readonly [number, number] => [u * w * 0.5 * flip, side * (1 - u * u) * w * 0.3 - u * u * 6];
  const top = (u: number) => h * (0.66 + 0.34 * Math.sin(((u + 1) / 2) * Math.PI * 0.5) ** 0.7);
  const pos: number[] = [];
  const lid: number[] = [];
  for (let i = 0; i < n; i++) {
    const [u, v] = [-1 + (i * 2) / n, -1 + ((i + 1) * 2) / n];
    for (const side of [1, -0.55]) {
      const [a, b] = [p(u, side), p(v, side)];
      pos.push(a[0], 0, a[1], b[0], 0, b[1], a[0], top(u), a[1], a[0], top(u), a[1], b[0], 0, b[1], b[0], top(v), b[1]);
    }
    const [a, b, c, d] = [p(u, 1), p(v, 1), p(u, -0.55), p(v, -0.55)];
    lid.push(a[0], top(u), a[1], b[0], top(v), b[1], c[0], top(u), c[1], c[0], top(u), c[1], b[0], top(v), b[1], d[0], top(v), d[1]);
  }
  const make = (a: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  g.mesh(make(pos), glass);
  g.mesh(make(lid), { color: 0xd8e6f4, light: 0xbfe0ff, power: 0.4, wash: 'even' });
  const rim: Look = { color: 0xffffff, light: 0xbfe4ff, power: 0.85, wash: 'even' };
  g.tube(Array.from({ length: n + 1 }, (_, i): Vec3 => { const u = -1 + (i * 2) / n; return [p(u, 1)[0], top(u) + 0.6, p(u, 1)[1]]; }), 0.9, rim, { sides: 4 });
  g.bar([p(1, 1)[0], 0, p(1, 1)[1]], [p(1, 1)[0], h, p(1, 1)[1]], 0.7, { ...rim, power: 0.6 }, 4);
  g.lamps([[p(1, 1)[0], h + 4, -6]], 0xff3b2a, 6, true);
}

const village: Point[] = [[-76, 0], [-71, 70], [-65, 128], [-58, 168], [-53, 222], [-47, 244], [-42, 206], [-38, 172], [-33, 84], [-29, 0]];
const crest = (b: number) => {
  const i = Math.max(1, village.findIndex((p) => p[0] >= b));
  const [p, q] = [village[i - 1]!, village[i]!];
  return p[1] + ((q[1] - p[1]) * (b - p[0])) / (q[0] - p[0]);
};
const slope = (b: number, t: number) => crest(b) * (t < 0.45 ? (0.528 * t) / 0.45 : 0.528 + (0.472 * (t - 0.45)) / 0.55);
/** 正面是海灣，對岸在橋的後方 */
const coast = (b: number) => {
  if (b > -28 && b < 27) return 1560;
  return b >= 27 && b < 66 ? 960 : shoreline(b);
};

/** 五六島：海面上一字排開的陡峭岩島，最外側那座有白色燈塔 */
function islets(g: Pen) {
  const rock: Look = { color: 0x56605e, light: 0xffd8a0, power: 0.07 };
  for (const [x, w, h] of [[-190, 46, 44], [-112, 34, 62], [-34, 40, 88], [42, 30, 70], [112, 38, 52]] as const) {
    // 每座島由幾塊高低不一的岩峰擠在一起，崖壁直切入海
    for (const [dx, dz, k, up] of [[0, 0, 0.62, 1], [-0.5, 6, 0.44, 0.7], [0.46, -4, 0.48, 0.8], [0.8, 8, 0.26, 0.42], [-0.86, 2, 0.24, 0.3]] as const) {
      const [r, top] = [w * k, h * up];
      g.in({ at: [x + dx * w, -4, dz], turn: dx * 90 + x }, (s) => s.lathe([[r, 0], [r * 0.86, top * 0.4], [r * 0.7, top * 0.66], [r * 0.4, top * 0.88], [r * 0.14, top]], [0, 0, 0], rock, 6));
    }
  }
  const white: Look = { color: 0xf6f6f2, light: 0xfff4e0, power: 0.55 };
  g.cylinder(5.4, 4, 34, [-190, 38, 0], white, 12);
  g.cylinder(6, 6, 1.6, [-190, 72, 0], white, 12);
  g.cylinder(3.4, 3.4, 5, [-190, 73.6, 0], { color: 0xfff4d0, light: 0xfff0c0, power: 1.2, wash: 'even' }, 10);
  g.dome(4, [-190, 78.6, 0], white, 3, 10);
  g.lamps([[-190, 76, 4]], 0xfff4c8, 14);
}

export default city({
  sky: { horizon: 0x2a3a70 },
  echo: 'open',
  build(k) {
    const rand = k.random;
    k.land({ from: -80, to: 66, r: coast, color: 0x2b3040 });
    k.land({ from: 96, to: 262, color: 0x2b3040 });
    k.hills({ from: -66, to: 70, r: 2150, height: 330, seed: 27, color: 0x24336a, lights: 40 });
    k.hills({ from: 14, to: 64, r: 1500, height: 250, seed: 51, color: 0x21305a, lights: 60 }); // 冬柏島與萇山方向
    k.hills({ from: 100, to: 262, r: 1600, height: 260, seed: 5, color: 0x22315c, lights: 120 });
    k.hills({ from: 70, to: 100, r: 2300, height: 110, seed: 14, color: 0x20305c, lights: 12 });
    // 橋斜斜地往右後方延伸，才看得到橋塔的門洞
    k.at({ bearing: 1.8, r: 1090, turn: 38, scale: 1.24 }, gwangan);
    // 對岸的廣安里海邊
    k.blocks({ from: -27, to: 26, count: 84, r: [1580, 1800], height: [26, 120], bias: 1.8, windows: { color: 0xffe0b0, on: 0.5, power: 0.8 }, beacon: true });
    k.quay({ from: -27, to: 26, r: 1560, step: 0.9, size: 4, color: 0xffb468 });
    // 海雲臺的超高層住宅
    k.at({ bearing: 33, r: 1060, y: 5 }, (g) => zenith(g, 300));
    k.at({ bearing: 38, r: 1100, y: 5, turn: 40 }, (g) => zenith(g, 272));
    k.at({ bearing: 42.6, r: 1060, y: 5, turn: 80 }, (g) => zenith(g, 238));
    k.at({ bearing: 47.6, r: 1010, y: 5, turn: -10 }, (g) => sail(g, 62, 290, 1));
    k.at({ bearing: 52, r: 1040, y: 5, turn: 14 }, (g) => sail(g, 58, 246, -1));
    k.at({ bearing: 55.6, r: 1000, y: 5 }, (g) => sail(g, 50, 198, 1));
    k.blocks({ from: 28, to: 66, count: 40, r: [985, 1240], height: [26, 90], bias: 1.6, clear: [[30.4, 57.6]], beacon: true });
    k.blocks({ from: 28, to: 66, count: 30, r: [1180, 1350], height: [60, 190], windows: { color: 0xffe2b4, on: 0.45 }, beacon: true });
    k.at({ bearing: 44, r: 975, y: 5 }, (g) => {
      // 遊艇碼頭旁的低樓
      for (let i = 0; i < 9; i++) g.box([34, 12 + (i % 3) * 4, 16], [-200 + i * 50, 0, 0], { color: 0x9aa4b4, light: 0xffd0a0, power: 0.3, windows: { on: 0.85, size: [6, 5], power: 0.7 } });
    });
    for (let i = 0; i < 16; i++)
      k.at({ bearing: 31 + i * 1.9, r: 915 + (i % 2) * 16, turn: rand() * 60 }, (g) => {
        const hull: Look = { color: 0xf0f0f0, light: 0xfff0dc, power: 0.45, wash: 'even' };
        g.box([14, 2.4, 4], [0, 0, 0], hull);
        g.box([6, 2.4, 3], [-1, 2.4, 0], hull);
        g.bar([1, 2, 0], [1, 21, 0], 0.4, hull, 3);
      });
    k.at({ bearing: -87, r: 1190, scale: 0.98 }, islets);
    // 甘川洞：彩色小屋一排排疊上山坡，中間留出上山的巷子
    const alleys = [(row: number) => -60 + row * 1.5, (row: number) => -44 - row * 0.8 + Math.sin(row) * 0.8];
    k.hills({ r: 872, depth: 330, ridge: village, rough: 0, color: 0x26382f });
    const paint = [0x58b8c8, 0xf0a868, 0xe88a94, 0xf4d878, 0x7ac890, 0xf2ece0, 0x6a9ee0, 0xe0785a, 0xb8a0dc];
    for (let row = 0; row < 11; row++) {
      const t = 0.05 + row * 0.062;
      const from = -70 + row * 1.05 + Math.sin(row * 2.3) * 2;
      const to = -33.5 - row * 0.5 + Math.sin(row * 1.7) * 1.6;
      for (let b = from; b < to; ) {
        const w = 11 + rand() ** 1.6 * 17;
        const step = ((w + 1.6) / (872 + 330 * t)) * 57.3;
        const r = 872 + 330 * t + rand() * 7;
        const c = b + step / 2;
        b += step;
        if (rand() < 0.07 || alleys.some((a) => Math.abs(a(row) - c) < step * 0.5)) {
          k.at({ bearing: c, r: r - 10, y: slope(c, t) + 6 }, (g) => g.lamps([[0, 3, 0]], 0xffc070, 4));
          continue;
        }
        const color = paint[Math.floor(rand() * paint.length)]!;
        const h = 11 + rand() ** 1.5 * 13;
        k.at({ bearing: c, r, y: slope(c, t) - 4, turn: (rand() - 0.5) * 14 }, (g) => {
          g.box([w, h, 13], [0, 0, 0], { color, light: 0xffecd4, power: 0.13 + rand() * 0.19 });
          g.box([w * 1.05, 1, 14], [0, h, 0], { color: rand() < 0.4 ? 0x4a90d0 : 0xb8b0a4, light: 0xffe0c0, power: 0.16, wash: 'even' });
          const lit: Look = { color: 0x806040, light: 0xffcf80, power: 1.1, wash: 'even' };
          for (const x of [-0.26, 0.24]) if (rand() < 0.62) g.mesh(new THREE.PlaneGeometry(w * 0.2, 4), lit, [x * w, h - 5, 6.7]);
          if (rand() < 0.24) g.cylinder(1.7, 1.7, 3, [w * 0.25, h + 1, 0], { color: 0x3a86d8, light: 0x80c0ff, power: 0.3 }, 6);
        });
      }
    }
    for (let i = 0; i < 120; i++) {
      const b = -72 + rand() * 40;
      const t = 0.76 + rand() * 0.24;
      k.trees({ from: b, to: b, count: 1, r: [872 + 330 * t, 872 + 330 * t], y: slope(b, t) - 3, size: [14, 24], color: 0x2a4638 });
    }
    k.blocks({ from: 100, to: 260, count: 80, height: [18, 80], beacon: true });
    k.trees({ from: 100, to: 260, count: 70 });
    k.quay({ from: 28, to: 65, r: 960, step: 1.2 });
    k.quay({ from: -78, to: -30, step: 1.7 });
    k.quay({ from: 98, to: 260, step: 3 });
    // 海上的漁船燈火
    k.lamps(Array.from({ length: 12 }, (_, i): Vec3 => { const b = (68 + i * 2.4) * 0.0174533; const r = 1500 + rand() * 600; return [Math.sin(b) * r, 6, -Math.cos(b) * r]; }), 0xf0fff0, 7);
  },
});
