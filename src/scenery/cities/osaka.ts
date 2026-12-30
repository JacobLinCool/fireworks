import * as THREE from 'three';
import { city, shoreline, type Look, type Pen, type Vec3 } from '../kit';

const PLASTER: Look = { color: 0xf2eee2, light: 0xfff0cc, power: 0.44 };
const COPPER: Look = { color: 0x5fae8e, light: 0x9fe8c4, power: 0.2, wash: 'even' };
const GOLD: Look = { color: 0xffce5a, light: 0xffc040, power: 0.95, wash: 'even' };
const BLACK: Look = { color: 0x1c1a1c, light: 0xffc070, power: 0.1 };
const EAVE: Look = { color: 0xe8dcc0, light: 0xffe6b0, power: 0.55, wash: 'even' };
const INSIDE: Look = { color: 0x7a4a26, light: 0xffb85c, power: 1, wash: 'even' };

/** 一層屋簷：四面斜坡往內凹、四角微翹，簷底另外打亮 */
function skirt(g: Pen, w: number, d: number, run: number, rise: number, at: Vec3, look: Look, under: Look, lift = 2.4) {
  const side = 8;
  const pos: number[] = [];
  const ring = (t: number, drop = 0): Vec3[] => {
    const [x, z] = [w / 2 - run * t, d / 2 - run * t];
    const c = [[-x, z], [x, z], [x, -z], [-x, -z]] as const;
    return c.flatMap((p, i) => Array.from({ length: side }, (_, k): Vec3 => {
      const q = c[(i + 1) % 4]!;
      const s = k / side;
      return [p[0] + (q[0] - p[0]) * s, rise * t ** 1.3 + lift * (1 - t) ** 2 * Math.abs(s * 2 - 1) ** 3 - drop, p[1] + (q[1] - p[1]) * s];
    }));
  };
  const band = (a: Vec3[], b: Vec3[]) => a.forEach((p, i) => {
    const k = (i + 1) % a.length;
    pos.push(...p, ...a[k]!, ...b[i]!, ...b[i]!, ...a[k]!, ...b[k]!);
  });
  const flush = (l: Look) => g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos.splice(0), 3)), l, at);
  band(ring(0), ring(0.5));
  band(ring(0.5), ring(1));
  flush(look);
  band(ring(0, 1.7), ring(0));
  band(ring(0, 1.7), ring(1, rise + 1.7));
  flush(under);
  // 簷角的金飾
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.ball(1.1, [at[0] + (x * w) / 2, at[1] + lift + 0.6, at[2] + (z * d) / 2], GOLD, 5);
}

/** 千鳥破風：屋面上突出的三角形山牆，白牆、綠瓦、金色邊飾 */
function dormer(g: Pen, w: number, h: number, depth: number, at: Vec3) {
  g.in({ at }, (s) => {
    s.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], 0.8, [0, 0, -0.6], PLASTER);
    const t = 1.5;
    // 兩片往內凹的屋面
    const edge = (k: number, up: number) => [0, 0.25, 0.5, 0.75, 1].map((u) => [k * (w / 2 + 2) * u, h + up - (h + up + 0.6) * (u * 0.86 + 0.14 * u ** 0.5)] as const);
    for (const k of [-1, 1]) {
      const [o, i] = [edge(k, t + 1), edge(k, 0.4)];
      s.extrude([...o, ...i.reverse()], depth, [0, 0, 2.4 - depth / 2], COPPER);
      o.slice(1).forEach((p, j) => s.bar([o[j]![0], o[j]![1] - 1.4, 2.7], [p[0], p[1] - 1.4, 2.7], 0.62, { ...GOLD, power: 0.7 }, 4));
    }
    s.ball(1.5, [0, h + 3, 2.4], GOLD, 6);
    s.in({ at: [0, h * 0.62, 0.2], scale: [1.5, 0.8, 0.4] }, (b) => b.ball(h * 0.09, [0, 0, 0], GOLD, 8));
    // 小窗
    const n = Math.max(2, Math.round(w / 12));
    for (let i = 0; i < n; i++) s.box([w * 0.05, h * 0.16, 0.6], [(i - (n - 1) / 2) * w * 0.085, h * 0.16, 0.1], INSIDE);
  });
}

/** 大阪城天守閣：石垣上五層屋簷，最上層是黑牆金飾與綠瓦歇山頂 */
function castle(g: Pen) {
  // 石垣：往內凹的陡坡
  const stone: Look = { color: 0x968a78, light: 0xffd49a, power: 0.36 };
  g.lathe([[92, 0], [85, 8], [80, 18], [77, 30]], [0, 0, 0], stone, 4);
  for (let i = 0; i < 150; i++) {
    const t = g.random();
    const half = (92 - 12 * t ** 0.75) * 0.7071;
    g.in({ turn: g.random() < 0.6 ? 0 : 90 }, (s) => s.box([5 + g.random() * 7, 3 + g.random() * 2.4, 1.2], [(g.random() * 1.76 - 0.88) * half, t * 24, half - 2.2 * t], { ...stone, power: 0.29 + g.random() * 0.1 }));
  }
  g.in({ at: [0, 30, 0] }, (s) => {
    // 每層：[寬, 深, 牆高, 屋簷伸出]
    const floors = [[98, 98, 15, 8], [88, 88, 15, 8], [74, 74, 15, 8], [58, 58, 13, 7]] as const;
    let y = 0;
    floors.forEach(([w, d, h, out], i) => {
      s.box([w, h, d], [0, y, 0], PLASTER);
      s.box([w + 0.6, 2.2, d + 0.6], [0, y, 0], BLACK);
      // 兩扇一組的窗
      const pairs = [5, 4, 4, 3][i]!;
      for (const turn of [0, 90, 180, 270])
        s.in({ turn }, (f) => {
          for (let j = 0; j < pairs; j++) for (const e of [-1.7, 1.7]) f.box([2.5, 5.6, 0.7], [((j - (pairs - 1) / 2) * w) / (pairs + 0.3) + e, y + 5, d / 2 + 0.2], INSIDE);
        });
      const next = floors[i + 1]?.[0] ?? 44;
      skirt(s, w + out * 2, d + out * 2, (w + out * 2 - next) / 2 + 0.6, 8.5, [0, y + h, 0], COPPER, EAVE);
      y += h + 8;
    });
    // 正面：大小破風交錯。側面是一直連到上層的大山牆
    for (const turn of [0, 180])
      s.in({ turn }, (f) => {
        dormer(f, 25, 11.5, 14, [-29, 15.8, 53]);
        dormer(f, 25, 11.5, 14, [29, 15.8, 53]);
        dormer(f, 47, 23, 22, [0, 39, 46.5]);
        dormer(f, 25, 12, 14, [0, 81.6, 31]);
      });
    for (const turn of [90, 270])
      s.in({ turn }, (f) => {
        dormer(f, 66, 31, 24, [0, 16, 53]);
        dormer(f, 46, 24, 22, [0, 62.5, 39]);
      });
    // 最上層：黑牆、金色的虎，外圍一圈欄杆
    s.box([44, 20, 44], [0, y, 0], BLACK);
    s.box([52, 1.6, 52], [0, y + 10, 0], { color: 0x3a2a20, light: 0xffc070, power: 0.4, wash: 'even' });
    for (const turn of [0, 90, 180, 270])
      s.in({ turn }, (f) => {
        for (const x of [-13, 13])
          f.in({ at: [x, y + 5.4, 22.6], scale: [x > 0 ? -1 : 1, 1, 0.5] }, (b) => {
            b.in({ scale: [1.9, 0.9, 1] }, (q) => q.ball(2.3, [0, 0, 0], GOLD, 8));
            b.ball(1.7, [4.9, 1, 0], GOLD, 7);
            for (const e of [-3, -1.4, 1.8, 3.4]) b.box([0.9, 2.6, 0.9], [e, -3.3, 0], GOLD);
            b.tube([[-4, 0.6, 0], [-6, 2.4, 0], [-5.2, 4.2, 0]], 0.55, GOLD, { sides: 4 });
          });
        for (const h of [2.4, 4.4]) f.box([52, 0.6, 0.6], [0, y + 11 + h, 25.7], { ...GOLD, power: 0.5 });
        for (let j = 0; j <= 8; j++) f.box([0.7, 5, 0.7], [-26 + j * 6.5, y + 11.4, 25.7], { ...GOLD, power: 0.4 });
        for (let j = -1; j <= 1; j++) f.box([10, 7, 0.6], [j * 13, y + 11.8, 22.1], { ...INSIDE, power: 0.8 });
      });
    const top = y + 21;
    skirt(s, 62, 60, 15, 8, [0, top, 0], COPPER, EAVE, 4.5);
    // 正面簷口中央的唐破風
    const wave = (up: number, k: number) => Array.from({ length: 13 }, (_, i) => { const u = -1 + i / 6; return [u * 14 * k, top + up + 7.4 * Math.cos((u * Math.PI) / 2) ** 2] as const; });
    for (const side of [1, -1]) {
      s.extrude([...wave(1.6, 1.05), ...wave(-1, 1).reverse()], 13, [0, 0, side * 26], COPPER);
      s.extrude([...wave(-0.8, 1), ...wave(-2.4, 0.96).reverse()], 1.2, [0, 0, side * 32.8], { ...GOLD, power: 0.7 });
      s.extrude(wave(-2.4, 0.94), 0.8, [0, 0, side * 32], { ...BLACK, power: 0.2 });
    }
    s.gable(40, 19, 37, [0, top + 6, 0], COPPER);
    for (const x of [-19.8, 19.8]) {
      s.in({ at: [x, top + 6.6, 0], turn: 90 }, (f) => {
        f.extrude([[-14, 0], [14, 0], [0, 14.5]], 1.4, [0, 0, 0], PLASTER);
        for (const k of [-1, 1]) f.bar([0, 18, 0], [k * 18, 0, 0], 1.2, { ...GOLD, power: 0.7 }, 4);
      });
      // 屋脊兩端的金鯱：頭朝下、尾巴翹起
      s.tube([[x * 0.86, top + 26, 0], [x * 0.97, top + 28.5, 0], [x * 1.0, top + 32, 0], [x * 0.9, top + 35, 0]], 1.35, { ...GOLD, power: 1.2 }, { smooth: true, sides: 6 });
      s.box([4.4, 2.6, 0.8], [x * 0.88, top + 34.4, 0], { ...GOLD, power: 1.2 });
    }
    s.box([39, 1.6, 2], [0, top + 24.6, 0], COPPER);
  });
}

/** 通天閣：大樓上的格子鐵塔，頂端是八角形展望臺，塔身有直立的霓虹燈條 */
function tsutenkaku(g: Pen) {
  const steel: Look = { color: 0xc8d0dc, light: 0xbcd8ff, power: 0.36, wash: 'even' };
  const neon = (light: number, power = 1.1): Look => ({ color: 0xffffff, light, power, wash: 'even' });
  g.cylinder(24, 24, 18, [0, 0, 0], { color: 0x8a94a6, light: 0xffd9a0, power: 0.3, windows: { on: 0.8, size: [5, 6] } }, 8);
  g.arcade(20, 15, 3, 1, [0, 0, 22.6], { color: 0xd8c4a0, light: 0xffc070, power: 0.8, wash: 'even' }, { open: 0.7 });
  g.cylinder(25.6, 25.6, 2, [0, 18, 0], neon(0xffa040, 0.6), 8);
  const half = (y: number) => 11.4 - 5 * ((y - 20) / 58) ** 0.8;
  const levels = [20, 28, 36, 44, 52, 60, 69, 78];
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (let i = 1; i < levels.length; i++) {
        const [lo, hi] = [levels[i - 1]!, levels[i]!];
        const [a, b] = [half(lo), half(hi)];
        s.bar([-a, lo, a], [-b, hi, b], 1, { ...steel, light: 0x4a8cff, power: 0.8 });
        s.bar([-a, lo, a], [b, hi, b], 0.55, steel, 3);
        s.bar([a, lo, a], [-b, hi, b], 0.55, steel, 3);
        s.bar([-b, hi, b], [b, hi, b], 0.55, steel, 3);
      }
      // 塔身中央的燈箱，邊框換色
      s.bar([-3.4, 24, half(24) + 0.6], [-3.4, 76, half(76) + 0.6], 0.55, neon(0x4fa0ff));
      s.bar([3.4, 24, half(24) + 0.6], [3.4, 76, half(76) + 0.6], 0.55, neon(0x4fa0ff));
      s.bar([0, 24, half(24) + 0.4], [0, 76, half(76) + 0.4], 2.3, { ...neon(0xff3048, 0.75), color: 0xff8090 });
      // 展望臺下方往外伸的支架
      for (const x of [-1, 1]) s.bar([x * 4, 68, 7], [x * 5, 80, 10.4], 0.6, steel, 3);
    });
  // 展望臺：八角形，往上微微張開，兩層深色玻璃夾著鋼板
  const pane: Look = { color: 0x2c3a50, light: 0x8fc0ff, power: 0.14, windows: { color: 0xffe8b8, on: 0.95, size: [2.6, 5], power: 1 } };
  const plate: Look = { color: 0xb8c4d4, light: 0x9fc8ff, power: 0.5, wash: 'even' };
  g.cylinder(7, 9.6, 5, [0, 76, 0], { ...plate, power: 0.6 }, 8);
  g.cylinder(9.8, 10.2, 4.4, [0, 81, 0], pane, 8);
  g.cylinder(10.8, 10.8, 1.6, [0, 85.4, 0], neon(0xff7a30, 0.8), 8);
  g.cylinder(10.3, 10.9, 4.4, [0, 87, 0], pane, 8);
  g.cylinder(11.8, 11.8, 1.2, [0, 91.4, 0], plate, 8);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283; g.bar([Math.sin(a) * 11, 92.6, Math.cos(a) * 11], [Math.sin(a) * 11, 96, Math.cos(a) * 11], 0.4, steel); }
  g.cylinder(11.2, 11.2, 0.7, [0, 95.6, 0], steel, 8);
  g.cylinder(5.4, 4.8, 5, [0, 92.6, 0], plate, 8);
  // 頂上的圓形燈，顏色代表隔天的天氣
  g.cylinder(3.4, 3.4, 2, [0, 97.6, 0], neon(0x60c0ff, 1), 12);
  g.cylinder(2.6, 2.6, 2, [0, 99.6, 0], neon(0xffffff, 0.8), 12);
  g.bar([0, 101.6, 0], [0, 110, 0], 0.5, steel);
  g.lamps([[0, 111, 0]], 0xff3b2a, 5, true);
}

/** 阿倍野海闊天空大樓：三段往後退的玻璃帷幕，段與段之間留出縫 */
function harukas(g: Pen) {
  const glass: Look = { color: 0x5a7896, light: 0x7fb8ec, power: 0.2, windows: { color: 0xf4ecdc, on: 0.42, size: [4, 4.4], power: 0.45 } };
  const fin: Look = { color: 0xd8e8ff, light: 0xcfe4ff, power: 0.5, wash: 'even' };
  g.box([76, 84, 60], [0, 0, 0], glass);
  g.box([72, 5, 56], [0, 84, 0], { color: 0x2a3444, light: 0xfff0d0, power: 0.4 });
  g.box([62, 122, 52], [-7, 89, -2], glass);
  g.box([58, 5, 48], [-7, 211, -2], { color: 0x2a3444, light: 0xfff0d0, power: 0.5 });
  g.box([44, 84, 42], [-16, 216, -4], glass);
  for (const [x, y, h, z] of [[-38, 0, 84, 30], [38, 0, 84, 30], [-38, 89, 122, 24], [24, 89, 122, 24], [-38, 216, 84, 17], [6, 216, 84, 17]] as const) g.box([1.4, h, 1.4], [x, y, z], fin);
  g.box([45, 2, 43], [-16, 300, -4], fin);
  g.lamps([[-36, 304, 14], [4, 304, 14]], 0xff3b2a, 6, true);
}

/** 梅田藍天大廈：兩棟樓在頂端由空中庭園連起來，中間是圓形的洞 */
function umedaSky(g: Pen) {
  const wall: Look = { color: 0x6f8aa8, light: 0x8ac0f0, power: 0.17, windows: { color: 0xffe9c4, on: 0.45, size: [5, 4.6], power: 0.55 } };
  for (const x of [-34, 34]) g.box([32, 150, 34], [x, 0, 0], wall);
  const n = 24;
  const hole = (r: number): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r]);
  g.in({ at: [0, 150, 0], lean: -90 }, (s) => s.extrude([[-50, -20], [50, -20], [50, 20], [-50, 20]], 13, [0, 0, 6.5], { color: 0x8aa0ba, light: 0xbfe0ff, power: 0.5, wash: 'even' }, [hole(15)]));
  g.tube(hole(15).map(([x, z]): Vec3 => [x, 164, z]), 1, { color: 0xffffff, light: 0x9fe0ff, power: 1.2, wash: 'even' }, { closed: true });
  // 兩樓之間斜跨的電扶梯
  g.bar([-19, 118, 4], [17, 150, 4], 1.6, { color: 0xc8d8e8, light: 0xfff0d0, power: 0.7, wash: 'even' });
  g.bar([19, 118, -4], [-17, 150, -4], 1.6, { color: 0xc8d8e8, light: 0xfff0d0, power: 0.7, wash: 'even' });
}

const port = (b: number) => (b > 45 && b < 92 ? 1500 : shoreline(b));

export default city({
  sky: { horizon: 0x2b3a6a },
  echo: 'skyline',
  build(k) {
    k.land({ from: -100, to: 260, r: port, color: 0x2a3040 });
    k.hills({ from: -100, to: 60, r: 2250, height: 170, seed: 17, color: 0x23305a, lights: 60 });
    k.at({ bearing: -2, r: 1035, y: 26, turn: -20, scale: 2.05 }, castle);
    // 外圈的石牆與護城河邊
    k.at({ bearing: -2, r: 925, y: 0 }, (g) => {
      const wall: Look = { color: 0x82786a, light: 0xffcc90, power: 0.3 };
      for (let i = 0; i < 9; i++) g.in({ at: [-172 + i * 43, 0, Math.abs(i - 4) * -5 + (i % 2) * 5] }, (s) => s.cylinder(34, 30.5, 24, [0, 0, 0], { ...wall, power: 0.22 + (i % 3) * 0.05 }, 4));
      for (const x of [-130, 134]) {
        // 角落的櫓
        g.box([30, 13, 20], [x, 24, -8], PLASTER);
        g.eaves(40, 11, 29, [x, 37, -8], { color: 0x4a545a, light: 0xc8d8e0, power: 0.16, wash: 'even' }, { ridge: 0.6 });
        for (const e of [-7, 7]) g.box([3, 4.5, 0.8], [x + e, 29, 2.2], INSIDE);
      }
    });
    k.at({ bearing: 25.5, r: 960, y: 5, scale: 2.4 }, tsutenkaku);
    k.at({ bearing: -29, r: 1090, y: 5, turn: 24, scale: 1.08 }, harukas);
    k.at({ bearing: -46, r: 1040, y: 5, scale: 1.1 }, umedaSky);
    k.at({ bearing: 40, r: 950, y: 5 }, (g) => {
      g.box([110, 18, 40], [0, 0, 0], { color: 0x8a94a8, light: 0x9fd0ff, power: 0.3, windows: { on: 0.8, size: [7, 6] } });
      g.wheel(78, [0, 14, 4], { color: 0xc8d4e4, light: 0x6fc8ff, power: 0.7, wash: 'even' }, { cabins: 40, lamp: 0x66d0ff, spokes: 32 });
    });
    // 天守閣後方的商業園區：幾座方正的高樓
    const tower: Look = { color: 0x46607c, light: 0x7fb0e0, power: 0.12, windows: { color: 0xffe9c8, on: 0.5, size: [4.6, 4.6], power: 0.7 } };
    for (const [b, w, h] of [[-19, 60, 178], [-14.5, 44, 160], [12, 46, 170], [16.5, 64, 142]] as const)
      k.at({ bearing: b, r: 1260, y: 5, turn: -12 }, (g) => {
        g.box([w, h, 44], [0, 0, 0], tower);
        g.box([w * 0.86, 9, 38], [0, h, 0], tower);
        g.lamps([[0, h + 14, 0]], 0xff3b2a, 6, true);
      });
    const clear: [number, number][] = [[-12, 8], [21.5, 30.5], [-34, -24], [-51, -41]];
    k.blocks({ from: -100, to: 45, count: 84, r: [900, 1120], height: [22, 72], clear: [...clear, [34, 45]] });
    k.blocks({ from: -100, to: 45, count: 56, r: [1130, 1380], height: [50, 170], bias: 1.7, clear: [[-22, 20], [-33, -25], [-50, -42], [34.5, 45]], windows: { color: 0xffe2b8, on: 0.45 }, beacon: true });
    k.blocks({ from: 50, to: 92, count: 40, r: [1530, 1750], height: [30, 130], bias: 1.6, beacon: true });
    k.blocks({ from: 92, to: 260, count: 88, height: [18, 80], beacon: true });
    // 公園裡夜櫻，由下往上打粉色的光
    k.trees({ from: -13, to: 9, count: 60, r: [888, 902], size: [12, 20], color: 0xffc8bc, light: 0xffb4a0, power: 0.42 });
    k.trees({ from: -13, to: 9, count: 60, r: [945, 965], y: 24, size: [15, 25], color: 0xffc8bc, light: 0xffb09c, power: 0.36, clear: [[-10.5, -8], [5.2, 7.6]] });
    k.trees({ from: -100, to: 260, count: 90, clear: [[-14, 10], [45, 92]] });
    // 港邊的吊橋式起重機
    for (const b of [54, 60, 67])
      k.at({ bearing: b, r: 1520, y: 5 }, (g) => {
        const red: Look = { color: 0xc04a30, light: 0xff9a60, power: 0.4, wash: 'even' };
        for (const x of [-16, 16]) for (const z of [-10, 10]) g.bar([x, 0, z], [x, 72, z], 2, red);
        g.bar([-60, 74, 0], [54, 74, 0], 2.6, red);
        g.bar([0, 104, 0], [-54, 76, 0], 1, red);
        g.bar([0, 104, 0], [0, 72, 0], 2, red);
      });
    k.quay({ from: -100, to: 45 });
    k.quay({ from: 92, to: 260, step: 3 });
    k.quay({ from: 46, to: 91, r: 1500, step: 1.6, size: 4 });
  },
});
