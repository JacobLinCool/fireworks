import * as THREE from 'three';
import { city, shoreline, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** 依高度內插輪廓 [高度, 半寬] */
const taper = (profile: Point[], y: number) => {
  const i = Math.max(1, profile.findIndex((p) => p[0] >= y));
  const [p, q] = [profile[i - 1]!, profile[i] ?? profile.at(-1)!];
  return p[1] + ((q[1] - p[1]) * (y - p[0])) / (q[0] - p[0] || 1);
};

/** 東京鐵塔：四隻往外張開的腳、橘紅與白色相間的鐵架、兩層展望臺 */
function tokyoTower(g: Pen) {
  const body: Look = { color: 0xff6a2a, light: 0xff7a26, power: 0.95, wash: 'even' };
  const pale: Look = { color: 0xffe2c0, light: 0xffc890, power: 0.85, wash: 'even' };
  const outline: Point[] = [[0, 47], [14, 41], [28, 35.5], [44, 29.6], [60, 24.6], [78, 20], [96, 16.4], [118, 13], [150, 9.6], [185, 7.4], [225, 5.2], [250, 3.6]];
  const levels = [0, 14, 28, 44, 58, 70, 81, 91, 100, 109, 118, 136, 146, 156, 166, 176, 186, 196, 206, 216, 225, 235, 243, 250];
  // 四隻腳各是一座小鐵架，往上收攏成一座塔
  const leg = (y: number) => Math.max(0, 8.6 - y * 0.075);
  for (let i = 1; i < levels.length; i++) {
    const [lo, hi] = [levels[i - 1]!, levels[i]!];
    if (lo === 118) continue;
    const [a, b] = [taper(outline, lo), taper(outline, hi)];
    const look = (lo >= 146 && lo < 176) || (lo >= 206 && lo < 225) || lo >= 235 ? pale : body;
    const thick = lo < 118 ? 1.15 - lo * 0.003 : 0.72;
    for (const turn of [0, 90, 180, 270])
      g.in({ turn }, (s) => {
        s.bar([-a, lo, a], [-b, hi, b], thick * 1.5, look);
        if (lo < 44) {
          // 底部拱門以下只有腳，沒有橫向支撐
          const [p, q] = [leg(lo) * 1.4, leg(hi) * 1.4];
          for (const m of [-1, 1]) {
            s.bar([m * (a - p), lo, a], [m * (b - q), hi, b], thick, look);
            s.bar([m * a, lo, a], [m * (b - q), hi, b], thick * 0.7, look, 3);
            s.bar([m * (a - p), lo, a], [m * b, hi, b], thick * 0.7, look, 3);
            s.bar([m * b, hi, b], [m * (b - q), hi, b], thick * 0.7, look, 3);
          }
          return;
        }
        const wide = lo < 118 ? 2 : 1;
        for (let k = 0; k < wide; k++) {
          const [x, u] = [-1 + (k * 2) / wide, -1 + ((k + 1) * 2) / wide];
          s.bar([x * a, lo, a], [u * b, hi, b], thick * 0.72, look, 3);
          s.bar([u * a, lo, a], [x * b, hi, b], thick * 0.72, look, 3);
        }
        s.bar([-b, hi, b], [b, hi, b], thick * 0.8, look, 3);
        if (wide === 2) s.bar([0, lo, a], [0, hi, b], thick * 0.7, look, 3);
      });
  }
  // 腳與腳之間的拱
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => s.tube(Array.from({ length: 9 }, (_, i): Vec3 => {
      const x = -1 + i / 4;
      const y = 44 - 27 * Math.abs(x) ** 2.2;
      return [x * (taper(outline, y) - 9), y, taper(outline, y)];
    }), 1.1, body, { sides: 4 }));
  // 中央的電梯井與腳下的大樓
  g.box([9, 118, 9], [0, 0, 0], { color: 0xd85a28, light: 0xff8a3a, power: 0.35 });
  g.box([5, 112, 5], [0, 136, 0], { color: 0xd85a28, light: 0xff8a3a, power: 0.4, wash: 'even' });
  g.box([66, 19, 50], [0, 0, 0], { color: 0x9a8f88, light: 0xffb070, power: 0.3, windows: { on: 0.8, size: [6, 5] } });
  // 大展望臺（兩層）與頂端展望臺
  const deck: Look = { color: 0xfff0e0, light: 0xffe0b8, power: 0.42, wash: 'even' };
  const glass: Look = { color: 0x2c3548, light: 0xffc890, power: 0.12, wash: 'even', windows: { color: 0xffe4b0, on: 0.98, size: [3, 6], power: 1.2 } };
  g.box([32, 3, 32], [0, 118, 0], deck);
  g.box([34, 4.6, 34], [0, 121, 0], glass);
  g.box([35, 2.2, 35], [0, 125.6, 0], deck);
  g.box([33, 4.6, 33], [0, 127.8, 0], glass);
  g.box([34, 3, 34], [0, 132.4, 0], deck);
  g.box([22, 3, 22], [0, 135.4, 0], deck);
  g.cylinder(7, 10, 3, [0, 220, 0], deck, 8);
  g.cylinder(10, 10, 4, [0, 223, 0], glass, 8);
  g.cylinder(10, 7, 3, [0, 227, 0], deck, 8);
  // 天線
  g.cylinder(3, 2.6, 26, [0, 250, 0], body, 8);
  g.cylinder(2.6, 2.2, 20, [0, 276, 0], pale, 8);
  g.cylinder(2, 1.6, 18, [0, 296, 0], body, 8);
  g.cylinder(1.3, 0.8, 19, [0, 314, 0], pale, 8);
  g.lamps([[0, 334, 0]], 0xff3b2a, 8, true);
  g.lamps([[-17, 137, 17], [17, 137, 17], [-6, 252, 4], [6, 252, 4]], 0xff3b2a, 4, true);
}

/** 用一片片平面圍成的旋轉體。帷幕牆的窗戶只有在平面上才看得清楚 */
function facets(g: Pen, profile: Point[], at: Vec3, look: Look, sides: number) {
  const s = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides).toNonIndexed();
  s.computeVertexNormals();
  g.mesh(s, look, at);
}

/** 晴空塔：三角形底座往上轉為圓形，淡藍色格子塔身、兩座圓形展望臺與長天線 */
function skytree(g: Pen) {
  const steel: Look = { color: 0xcfe0ff, light: 0x5fa8ff, power: 0.75, wash: 'even' };
  const core: Look = { color: 0x9ab8e8, light: 0x3f7fe8, power: 0.42 };
  const ring: Look = { color: 0xe8ecff, light: 0xa486ff, power: 1.2, wash: 'even' };
  const outline: Point[] = [[0, 26], [60, 20.5], [130, 16], [225, 12.5], [330, 8]];
  const n = 12;
  const at = (i: number, y: number): Vec3 => {
    const a = (i / n) * Math.PI * 2;
    const round = Math.min(1, y / 190);
    const r = taper(outline, y) * (1 + (1 - round) * 0.2 * Math.cos(a * 3));
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  g.cylinder(17, 9.5, 226, [0, 0, 0], core, 12);
  g.cylinder(8.5, 6.5, 44, [0, 246, 0], core, 12);
  const step = 12;
  for (let y = 0; y < 222; y += step)
    for (let i = 0; i < n; i++) {
      g.bar(at(i, y), at(i + 1, y + step), 0.72, steel, 3);
      g.bar(at(i + 1, y), at(i, y + step), 0.72, steel, 3);
      if (y % 24 === 0) g.bar(at(i, y + step), at(i + 1, y + step), 0.6, steel, 3);
      if (i % 2 === 0) g.bar(at(i, y), at(i, y + step), 1.05, steel, 3);
    }
  facets(g, [[12, 222], [19, 232], [21.5, 238], [21.5, 243], [17, 247], [17, 250], [10, 252]], [0, 0, 0], { color: 0xd8e4ff, light: 0x8fb4ff, power: 0.34, wash: 'even', windows: { color: 0xf4f0ff, on: 0.9, size: [3, 4], power: 0.7 } }, 20);
  g.cylinder(21.9, 21.9, 1.6, [0, 238, 0], ring, 28);
  for (let y = 252; y < 286; y += 11) for (let i = 0; i < 8; i++) {
    const p = (k: number, h: number): Vec3 => [Math.sin((k / 8) * 6.283) * (11 - (h - 252) * 0.06), h, Math.cos((k / 8) * 6.283) * (11 - (h - 252) * 0.06)];
    g.bar(p(i, y), p(i + 1, y + 11), 0.6, steel, 3);
    g.bar(p(i + 1, y), p(i, y + 11), 0.6, steel, 3);
  }
  facets(g, [[8, 284], [13.5, 291], [14.5, 296], [12, 300], [8, 302]], [0, 0, 0], { color: 0xd8e4ff, light: 0x8fb4ff, power: 0.36, wash: 'even', windows: { color: 0xf4f0ff, on: 0.9, size: [3, 4], power: 0.7 } }, 18);
  g.cylinder(14.9, 14.9, 1.3, [0, 295, 0], ring, 24);
  g.cylinder(6.6, 6, 18, [0, 302, 0], core, 12);
  // 天線一節一節
  for (let i = 0; i < 11; i++) {
    g.cylinder(4.2 - i * 0.14, 4.1 - i * 0.14, 6, [0, 320 + i * 8, 0], { color: 0xdfe8ff, light: 0x86b0ff, power: 0.75, wash: 'even' }, 10);
    g.cylinder(2.8, 2.8, 2, [0, 326 + i * 8, 0], core, 8);
  }
  for (const y of [246, 300, 409]) g.lamps([[0, y, 13]], 0xffffff, 5, true);
}

/** 彩虹大橋：兩座白色 H 形橋塔、雙層橋面，主纜上是白綠紅的燈 */
function rainbowBridge(g: Pen) {
  const white: Look = { color: 0xf0f2f6, light: 0xeaf2ff, power: 0.62 };
  const deck: Look = { color: 0xb8c0cc, light: 0xd8e6ff, power: 0.3, wash: 'even' };
  const [half, side, y] = [150, 105, 46];
  for (const x of [-half, half]) {
    for (const z of [-13, 13]) {
      g.box([15, 14, 15], [x, -4, z], { ...white, power: 0.4 });
      g.cylinder(7.4, 5.4, 128, [x, 8, z], white, 4);
    }
    // 塔柱之間的橫梁，上緣帶圓角
    g.box([8, 9, 24], [x, 34, 0], white);
    g.in({ at: [x, 0, 0], turn: 90 }, (s) => s.extrude([[-10, 92], [-9.4, 100], [-7.4, 106], [-4, 110], [0, 111.4], [4, 110], [7.4, 106], [9.4, 100], [10, 92], [10, 128], [-10, 128]], 8, [0, 0, 0], white));
    g.lamps([[x, 139, 13], [x, 139, -13]], 0xff3b2a, 5, true);
  }
  const all = half + side;
  for (const z of [-15, 15]) {
    g.truss([[-all, y, z], [all, y, z]], [[-all, y + 9, z], [all, y + 9, z]], 46, 0.9, deck);
    const cable = (x: number) => {
      const u = Math.abs(x);
      return u <= half ? y + 14 + 74 * (u / half) ** 2 : 134 - 76 * ((u - half) / side) ** 0.86;
    };
    const line = Array.from({ length: 53 }, (_, i): Vec3 => [-all + (i * all) / 26, cable(-all + (i * all) / 26), z]);
    g.tube(line, 0.85, white);
    for (let i = 1; i < 52; i++) if (Math.abs(line[i]![1] - y) > 13) g.bar([line[i]![0], y + 9, z], line[i]!, 0.35, deck, 3);
    [0xf4fff8, 0x86ffb0, 0xff8ab4].forEach((color, c) => g.lamps(line.filter((_, i) => i % 3 === c).map((p) => [p[0], p[1] + 1.5, p[2]] as const), color, 3.6));
  }
  g.box([all * 2, 1.6, 30], [0, y + 9, 0], { color: 0x4a5160, light: 0xffc88a, power: 0.4, wash: 'even' });
  g.box([all * 2, 1.6, 26], [0, y - 0.5, 0], { color: 0x4a5160, light: 0xffd6a0, power: 0.45, wash: 'even' });
  g.string([-all, y + 15, 14], [all, y + 15, 14], 42, 0xffd29a, 2.4);
  // 錨座：斜面的大塊混凝土，打上淡綠色的光
  for (const s of [-1, 1]) {
    g.extrude([[s * all, 0], [s * (all + 54), 0], [s * (all + 54), 55], [s * (all + 34), 57], [s * all, 34]], 34, [0, -2, 0], { color: 0xc8d4dc, light: 0xc0e8f4, power: 0.3 });
    // 左邊的引道較短，才不會擋到晴空塔
    const n = s < 0 ? 1 : 4;
    g.box([n * 55, 6, 28], [s * (all + 54 + n * 27.5), y + 2, 0], deck);
    for (let i = 0; i < n; i++) g.box([7, y + 4, 20], [s * (all + 90 + i * 52), -2, 0], { ...white, power: 0.35 });
    g.string([s * (all + 56), y + 14, 14], [s * (all + 54 + n * 55), y + 14, 14], n * 4, 0xffd29a, 2.4);
  }
}

/** 東京都廳：下半合在一起，上半分成兩座轉了角度的塔 */
function metropolitan(g: Pen) {
  const wall: Look = { color: 0x8f97a8, light: 0x9cc4ff, power: 0.14, windows: { on: 0.45, size: [4.5, 4.5], color: 0xffe6c0, power: 0.6 } };
  g.box([104, 130, 40], [0, 0, 0], wall);
  for (const x of [-34, 34]) {
    g.box([34, 62, 40], [x, 130, 0], wall);
    g.in({ at: [x, 192, 0], turn: 45 }, (s) => s.box([27, 42, 27], [0, 0, 0], { ...wall, light: 0x86a8ff, power: 0.3 }));
    g.box([12, 14, 12], [x, 234, 0], { ...wall, power: 0.6 });
    g.lamps([[x, 252, 0]], 0xff3b2a, 6, true);
  }
}

/** 新宿的繭形大樓：橢圓塔身外交錯著白色弧線 */
function cocoon(g: Pen) {
  const p = (a: number, t: number): Vec3 => {
    const r = 27 * Math.sin(Math.PI * (0.16 + t * 0.8)) ** 0.62;
    return [Math.sin(a) * r, t * 200, Math.cos(a) * r];
  };
  facets(g, Array.from({ length: 13 }, (_, i): Point => [Math.hypot(p(0, i / 12)[0], p(0, i / 12)[2]) - 0.8, (i / 12) * 200]), [0, 0, 0], { color: 0x3a5078, light: 0x5f8fe0, power: 0.2, windows: { color: 0xe8f0ff, on: 0.6, size: [4, 4.2] } }, 20);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.tube(Array.from({ length: 11 }, (_, k) => p((i / 9) * 6.283 + s * k * 0.15, k / 10)), 0.75, { color: 0xffffff, light: 0xe0ecff, power: 0.6, wash: 'even' }, { sides: 3 });
}

/** 富士山：往內凹的山坡、平頂的火山口，上半部積雪 */
function fuji(g: Pen) {
  const n = 60;
  const rows = 16;
  const make = (from: number, to: number, look: Look, jag: number) => {
    const pos: number[] = [];
    const p = (i: number, t: number): Vec3 => {
      const a = (i / n) * Math.PI * 2;
      const r = 46 + 900 * (1 - t) ** 1.6;
      const y = 470 * t + Math.sin(a * 11) * 6 * t * (1 - t) * 4 + (t > 0.98 ? Math.sin(a * 5) * 7 : 0);
      return [Math.sin(a) * r, y, Math.cos(a) * r];
    };
    // 雪線參差不齊
    const low = (i: number) => from + jag * (Math.sin(i * 2.1) + Math.sin(i * 0.9 + 1)) * 0.5;
    for (let i = n / 2; i < n * 1.5; i++)
      for (let j = 0; j < rows; j++) {
        const h = (k: number, m: number) => low(k) + ((to - low(k)) * m) / rows;
        const [a, b, c, d] = [p(i, h(i, j)), p(i + 1, h(i + 1, j)), p(i, h(i, j + 1)), p(i + 1, h(i + 1, j + 1))];
        pos.push(...a, ...b, ...c, ...c, ...b, ...d);
      }
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
  };
  make(0, 0.72, { color: 0x2c3a68 }, 0);
  g.in({ scale: [1.004, 1.004, 1.004] }, () => make(0.66, 1, { color: 0xd8e2ff, light: 0x7f9ce0, power: 0.17, wash: 'even' }, 0.07));
}

/** 灣岸：彩虹大橋那一側是海，後面隔著水才是對岸 */
const bay = (b: number) => (b > 18 && b < 62 ? 1300 : shoreline(b));

export default city({
  sky: { horizon: 0x2c3a6c },
  echo: 'skyline',
  build(k) {
    k.land({ from: -100, to: 260, r: bay, color: 0x2a2f42 });
    k.at({ bearing: -36, r: 2650, y: -10 }, fuji);
    k.hills({ from: -100, to: 0, r: 2300, height: 95, seed: 31, color: 0x222e58 });
    k.at({ bearing: -3, r: 990, y: 5, scale: 1.15 }, tokyoTower);
    k.at({ bearing: 14.5, r: 985, y: 5, scale: 1.02 }, skytree);
    k.at({ bearing: 40, r: 1105, turn: 32, scale: 1.2 }, rainbowBridge);
    k.at({ bearing: -60, r: 1040, y: 5, scale: 0.98 }, metropolitan);
    k.at({ bearing: -69, r: 1060, y: 5 }, cocoon);
    const glass = [0x3f4e6c, 0x4c5a78, 0x56607a, 0x38445f];
    const cool = { color: 0xe6eeff, on: 0.5, size: [4.6, 4.4] as const, power: 0.5 };
    const clear: Point[] = [[-7, 1.5], [-65, -56], [-72, -66], [11.4, 17.6], [-15.6, -9.4]];
    k.blocks({ from: -100, to: 16, count: 74, r: [900, 1080], height: [22, 74], width: [22, 44], clear, colors: glass });
    // 富士山前面不放高樓
    k.blocks({ from: -100, to: 14, count: 62, r: [1080, 1300], height: [60, 190], bias: 1.6, width: [28, 48], clear: [...clear, [-49, -26]], colors: glass, windows: cool, beacon: true });
    k.blocks({ from: 18, to: 62, count: 44, r: [1330, 1560], height: [60, 210], bias: 1.4, width: [32, 52], colors: glass, windows: cool, beacon: true });
    k.blocks({ from: 62, to: 100, count: 34, r: [900, 1200], height: [36, 150], width: [28, 46], colors: glass, beacon: true });
    k.blocks({ from: 100, to: 260, count: 84, height: [18, 78], colors: glass, beacon: true });
    // 六本木的圓弧高樓：四面微彎、頂端內縮
    k.at({ bearing: -12.5, r: 1180, y: 5, scale: 0.92 }, (g) => {
      const wall: Look = { color: 0x5c6c88, light: 0x9cc0ff, power: 0.08, windows: { color: 0xffe2b4, on: 0.42, size: [4.4, 4.4], power: 0.5 } };
      facets(g, [[44, 0], [46, 60], [46, 150], [43, 196]], [0, 0, 0], wall, 14);
      facets(g, [[36, 196], [35, 226]], [0, 0, 0], { ...wall, power: 0.24 }, 14);
      g.cylinder(37, 37, 2.4, [0, 226, 0], { color: 0xffffff, light: 0xd8e8ff, power: 0.7, wash: 'even' }, 20);
      g.lamps([[-20, 234, 20], [20, 234, 20]], 0xff3b2a, 6, true);
    });
    // 塔腳下的公園樹林與水上的砲臺小島
    k.trees({ from: -8, to: 2, count: 70, r: [890, 945], size: [13, 22], light: 0xffa860, power: 0.07 });
    for (const [b, w] of [[26, 46], [33, 30]] as const) {
      k.at({ bearing: b, r: 800, y: -2 }, (g) => g.cylinder(w, w * 0.9, 6, [0, 0, 0], { color: 0x3a3f48, light: 0xffc890, power: 0.08 }, 6));
      const arc = (w / 800) * 50;
      k.trees({ from: b - arc, to: b + arc, count: 26, r: [800 - w * 0.55, 800 + w * 0.55], y: 3, size: [9, 15] });
    }
    k.trees({ from: -100, to: 17, count: 50, clear: [[-8, 2]] });
    k.trees({ from: 100, to: 260, count: 60 });
    k.quay({ from: -100, to: 17 });
    k.quay({ from: 62, to: 260, step: 3 });
    // 屋形船：船身低，掛著紅燈籠
    for (const [b, r] of [[-17, 700], [9, 640], [44, 690]] as const)
      k.at({ bearing: b, r, turn: 30 }, (g) => {
        g.box([26, 2.6, 6], [0, 0, 0], { color: 0x4a2a20, light: 0xff9a5a, power: 0.3 });
        g.box([20, 3, 5], [0, 2.6, 0], { color: 0x6a4020, light: 0xffc070, power: 0.8, wash: 'even' });
        g.box([22, 0.8, 6.4], [0, 5.6, 0], { color: 0x3a2420 });
        g.string([-10, 5, 3.6], [10, 5, 3.6], 7, 0xff5030, 1.5);
      });
  },
});
