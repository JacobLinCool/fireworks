import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const RAD = Math.PI / 180;
const WHITE: Look = { color: 0xf4f8ff, light: 0xe6f2ff, power: 1.35, wash: 'even' };

/** 一圈圈輪廓往上接成的塔身，每圈的點數要一樣 */
function loft(g: Pen, rings: Vec3[][], look: Look, cap = true) {
  const pos: number[] = [];
  for (let j = 1; j < rings.length; j++)
    rings[j]!.forEach((c, i, top) => {
      const low = rings[j - 1]!;
      const k = (i + 1) % top.length;
      pos.push(...low[i]!, ...low[k]!, ...c, ...c, ...low[k]!, ...top[k]!);
    });
  if (cap) {
    const top = rings.at(-1)!;
    const mid = [0, 1, 2].map((a) => top.reduce((s, p) => s + p[a]!, 0) / top.length);
    top.forEach((p, i) => pos.push(...p, ...top[(i + 1) % top.length]!, ...(mid as [number, number, number])));
  }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), look);
}

/** 切角方形的一圈，半寬 w，切角 c */
const ring = (w: number, y: number, c: number): Vec3[] => [[-w + c, y, w], [w - c, y, w], [w, y, w - c], [w, y, -w + c], [w - c, y, -w], [-w + c, y, -w], [-w, y, -w + c], [-w, y, w - c]];

/** 中銀大廈：正方形沿對角線切成四個三角柱，各在不同高度斜切收頂，邊線與斜撐都亮白燈 */
function bankOfChina(g: Pen) {
  const s = 27;
  const m = 52;
  const corner: Point[] = [[-s, s], [s, s], [s, -s], [-s, -s]];
  const heights = [m, m * 3, m * 5, m * 4]; // 前、右、後、左
  const glass: Look = { color: 0x3b5f86, light: 0x3f78b8, power: 0.11, wash: 'even', windows: { color: 0xcfe6ff, on: 0.2, size: [3.4, 4], power: 0.55 } };
  const line = (a: Vec3, b: Vec3, r = 1) => g.bar([a[0] * 1.012, a[1], a[2] * 1.012], [b[0] * 1.012, b[1], b[2] * 1.012], r, WHITE);
  heights.forEach((h, i) => {
    const [a, b] = [corner[i]!, corner[(i + 1) % 4]!];
    loft(g, [[[a[0], 0, a[1]], [b[0], 0, b[1]], [0, 0, 0]], [[a[0], h, a[1]], [b[0], h, b[1]], [0, h + m, 0]]], glass);
    for (const p of [a, b]) {
      line([p[0], 0, p[1]], [p[0], h, p[1]]);
      line([p[0], h, p[1]], [0, h + m, 0], 1.2);
      // 比鄰居高出來的內側牆面，也有斜撐
      for (let y = m; y < h; y += m) line([p[0] * 1.02, y, p[1] * 1.02], [0, y + m, 0], 0.8);
    }
    line([a[0], h, a[1]], [b[0], h, b[1]]);
    for (let y = 0; y < h; y += m) {
      line([a[0], y, a[1]], [b[0], y + m, b[1]]);
      line([b[0], y, b[1]], [a[0], y + m, a[1]]);
    }
  });
  g.box([66, 12, 66], [0, 0, 0], { color: 0x9aa4b0, light: 0xcfe0ff, power: 0.4, windows: { on: 0.6 } });
  for (const x of [-5, 5]) {
    g.cylinder(1.5, 0.7, 62, [x, m * 6 - 6, 0], WHITE, 6);
    g.lamps([[x, m * 6 + 58, 0]], 0xff3b2a, 6, true);
  }
}

/** 國際金融中心二期：越往上越往內收，頂端是一圈向內彎的爪狀冠 */
function ifc2(g: Pen) {
  const skin: Look = { color: 0x8096ac, light: 0xa8ccff, power: 0.17, wash: 'down', windows: { color: 0xe8f2ff, on: 0.42, size: [3, 4.4], power: 0.6 } };
  const steps: Point[] = [[29, 0], [29, 110], [28, 112], [28, 200], [26.5, 202], [26.5, 268], [24.5, 270], [24.5, 318], [22, 321], [22, 345]];
  loft(g, steps.map(([w, y]) => ring(w, y, 8)), skin);
  for (const y of [111, 201, 269, 319]) g.box([49, 2.4, 49], [0, y, 0], { ...WHITE, power: 0.75 });
  for (let i = 0; i < 40; i++) {
    const t = ((i % 10) / 9 - 0.5) * 38;
    g.in({ turn: Math.floor(i / 10) * 90 }, (f) => {
      f.bar([t, 340, 22.5], [t * 0.96, 360, 21], 0.8, WHITE, 3);
      f.bar([t * 0.96, 360, 21], [t * 0.84, 374, 15.5], 0.8, WHITE, 3);
    });
  }
  g.box([33, 20, 33], [0, 344, 0], { color: 0xb8c8d8, light: 0xe0f0ff, power: 0.95, wash: 'up' });
}

/** 環球貿易廣場：底部外張，四面玻璃幕牆高出屋頂，整面是變色燈光 */
function icc(g: Pen) {
  const skin: Look = { color: 0x5b7796, light: 0x4a7cff, power: 0.3, wash: 'down', windows: { color: 0xcfe2ff, on: 0.5, size: [3.2, 4.2], power: 0.5 } };
  loft(g, [ring(44, 0, 12), ring(36, 14, 10), ring(32, 38, 9), ring(30, 180, 9), ring(28.5, 352, 9)], skin);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (f) => {
      f.box([38, 26, 1.6], [0, 350, 28], { ...skin, power: 0.75 });
      for (let i = 0; i < 26; i++) f.box([40, 1.5, 0.8], [0, 52 + i * 11.6, 30.6 - i * 0.07], { color: 0xffffff, light: [0x4f8cff, 0x7a5cff, 0xff4fb0, 0x38d0ff][Math.floor(i / 6.5)]!, power: 1, wash: 'even' });
    });
  g.lamps([[-26, 380, 0], [26, 380, 0]], 0xff3b2a, 7, true);
}

/** 會議展覽中心：伸進海裡、像海鳥展翅的弧形屋頂，下面是整面玻璃 */
function convention(g: Pen) {
  const roof: Look = { color: 0xdfe8f2, light: 0xcfe2ff, power: 0.42, wash: 'even' };
  const wing = (w: number, y: number, z: number, d: number, rise: number) => {
    const arc = Array.from({ length: 17 }, (_, i): Point => {
      const t = i / 8 - 1;
      return [t * w, y + rise * Math.cos(t * Math.PI * 0.5) ** 0.8 + rise * 0.42 * Math.abs(t) ** 5];
    });
    g.extrude([...arc, ...arc.map(([x, h]): Point => [x * 0.985, h - 2.6]).reverse()], d, [0, 0, z], roof);
  };
  g.box([150, 26, 60], [0, 0, 0], { color: 0x6a90a8, light: 0xffd8a0, power: 0.35, windows: { color: 0xffe2b0, on: 0.92, size: [6, 13], power: 0.75 } });
  g.box([96, 22, 50], [0, 24, -6], { color: 0x6a90a8, windows: { color: 0xffe2b0, on: 0.92, size: [6, 11], power: 0.75 } });
  wing(98, 24, 14, 44, 13);
  wing(78, 34, 0, 52, 15);
  wing(54, 45, -12, 52, 17);
}

/** 尖沙咀鐘樓：紅磚與花崗石，四面鐘，頂上是小圓頂 */
function clockTower(g: Pen) {
  const brick: Look = { color: 0xb0583c, light: 0xffa470, power: 0.36 };
  const stone: Look = { color: 0xe0d2ba, light: 0xffdca8, power: 0.7, wash: 'even' };
  g.box([15, 5, 15], [0, 0, 0], stone);
  g.box([10.5, 34, 10.5], [0, 5, 0], brick);
  for (const x of [-5.3, 5.3]) for (const z of [-5.3, 5.3]) g.box([1.7, 34, 1.7], [x, 5, z], stone);
  for (const y of [15, 25, 37]) g.box([13, 1.4, 13], [0, y, 0], stone);
  g.box([10, 10, 10], [0, 38.4, 0], brick);
  g.box([13.5, 1.6, 13.5], [0, 48, 0], stone);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (f) => {
      f.in({ at: [0, 43, 5.2], lean: 90 }, (c) => c.cylinder(3.7, 3.7, 0.7, [0, 0, 0], { color: 0xffffff, light: 0xfff2d0, power: 1.3, wash: 'even' }, 18));
      f.box([2, 7, 0.5], [0, 28, 5.3], { color: 0x3a2018 });
    });
  g.cylinder(5.2, 4.6, 7, [0, 49.6, 0], stone, 8);
  g.dome(5, [0, 56.6, 0], { color: 0xcfc0a8, light: 0xffd8a0, power: 0.6 }, 5.4, 12);
  g.cylinder(0.6, 0.2, 9, [0, 61.6, 0], stone, 5);
}

/** 紅帆的中式帆船。整艘低於 25 公尺，不會擋到鏡頭 */
function junk(g: Pen) {
  g.extrude([[-19, 3.5], [-15, 0], [13, 0], [19, 5.5], [13, 4], [-10, 3.6], [-12, 6.5], [-19, 7.5]], 8, [0, 0, 0], { color: 0x6b4024, light: 0xffa860, power: 0.5, wash: 'even' });
  const sail = (x: number, w: number, h: number) => {
    // 帆的後緣是一格格的弧，前緣直，頂端斜
    const edge = Array.from({ length: 7 }, (_, i): Point => [x + w * (0.52 + 0.1 * Math.sin((i / 6) * Math.PI)) + (i % 2 ? 0.7 : 0), 5 + (h * i) / 6 - (i === 6 ? h * 0.08 : 0)]);
    g.extrude([[x - w * 0.5, 5.5], ...edge, [x + w * 0.1, 5 + h * 1.08], [x - w * 0.36, 5 + h * 0.8]], 0.5, [0, 0, 0], { color: 0xd8301e, light: 0xff3a20, power: 0.85, wash: 'up' });
    for (let i = 1; i < 6; i++) g.bar([x - w * 0.48, 5 + (h * i) / 6.6, 0.4], [x + w * 0.55, 5 + (h * i) / 6, 0.4], 0.16, { color: 0x3a1410 }, 3);
  };
  sail(-12, 9, 11);
  sail(0, 14, 17.5);
  sail(13, 9, 12);
  g.string([-17, 8, 4.4], [16, 5, 4.4], 9, 0xffc070, 2);
}

/** 天星小輪：綠色船身、白色上層，兩頭一樣 */
function starFerry(g: Pen) {
  g.extrude([[-22, 4.6], [-18, 0], [18, 0], [22, 4.6]], 10, [0, 0, 0], { color: 0x1f7a4a, light: 0x3fc07a, power: 0.45, wash: 'even' });
  const deck: Look = { color: 0xf4f0e4, light: 0xfff0d0, power: 0.4, windows: { color: 0xffe6b0, on: 1, size: [2.4, 3.2], power: 0.8 } };
  g.box([37, 3.8, 9], [0, 4.6, 0], deck);
  g.box([33, 3.8, 8.6], [0, 8.8, 0], deck);
  g.box([36, 0.8, 9.6], [0, 12.6, 0], { color: 0xf4f0e4, light: 0xfff0d0, power: 0.5 });
  g.cylinder(1.6, 1.4, 5.5, [0, 13.4, 0], { color: 0xe8e4d8, light: 0xfff0d0, power: 0.4 }, 10);
}

const NEON = [0x40c8ff, 0xff4f9a, 0x5affb8, 0xffb040, 0xf4f8ff, 0x9a6cff, 0xff4a38];

/** 一整排緊貼的高樓。依寬度往前推，彼此不會重疊；樓頂與邊線有各色霓虹 */
function row(k: Kit, o: { from: number; to: number; r: number; height: Point; width?: Point; neon?: number; clear?: Point[]; colors?: number[]; pane?: number }) {
  const { width = [24, 40] } = o;
  const pick = ([a, b]: Point) => a + (b - a) * k.random();
  for (let b = o.from; b < o.to; ) {
    const w = pick(width);
    const step = (w + 5 + k.random() * 7) / o.r / RAD;
    const bearing = b + step / 2;
    b += step;
    const h = pick(o.height);
    const neon = k.random() < (o.neon ?? 0.4) ? NEON[Math.floor(k.random() * NEON.length)]! : 0;
    const kind = k.random();
    const color = (o.colors ?? [0x44506e, 0x556080, 0x3a4664, 0x5e6478])[Math.floor(k.random() * 4)]!;
    if (o.clear?.some(([x, y]) => bearing + step / 2 > x && bearing - step / 2 < y)) continue;
    k.at({ bearing, r: o.r, y: 4 }, (g) => {
      const look: Look = { color, light: neon || undefined, power: 0.1, wash: 'down', windows: { color: o.pane ?? (kind < 0.5 ? 0xffe0b0 : 0xdcecff), on: 0.35 + k.random() * 0.3, size: kind < 0.3 ? [w / 2.02, 4] : [3.6, 4], power: 0.65 } };
      const d = w * 0.8;
      g.box([w, h, d], [0, 0, 0], look);
      if (kind > 0.55) g.box([w * 0.66, h * 0.09, d * 0.7], [0, h, 0], look);
      if (kind > 0.85) g.cylinder(1.2, 0.4, h * 0.2, [0, h * 1.08, 0], { color: 0xc0c8d8, light: 0xffffff, power: 0.6 }, 5);
      if (neon) {
        const strip: Look = { color: 0xffffff, light: neon, power: 1.2, wash: 'even' };
        g.box([w + 1, 2.6, d + 1], [0, h - 2, 0], strip);
        if (kind > 0.35) for (const x of [-w / 2, w / 2]) g.box([1.3, h * 0.92, 1.3], [x, h * 0.06, d / 2], { ...strip, power: 0.8 });
      }
      if (h > 150) g.lamps([[0, h * 1.1 + 4, 0]], 0xff3b2a, 5, true);
    });
  }
}

export default city({
  sky: { horizon: 0x2b3c70 },
  echo: 'mountains',
  build(k) {
    k.land({ from: -100, to: 25, color: 0x27303f });
    k.land({ from: 32, to: 260, color: 0x27303f });
    // 太平山的稜線，最高點在西側（畫面右邊）
    const peak: Point[] = [[-98, 90], [-84, 220], [-72, 285], [-60, 220], [-47, 330], [-36, 370], [-26, 300], [-14, 340], [-6, 390], [3, 455], [9, 465], [15, 410], [21, 320], [28, 190], [36, 60], [40, 0]];
    k.hills({ r: 1330, depth: 420, ridge: peak, color: 0x34486c, rough: 0.012, seed: 3, lights: 260, lamp: 0xffd8a0 });
    k.hills({ from: 60, to: 230, r: 2100, height: 330, seed: 21, color: 0x22305a, lights: 60 });
    k.at({ bearing: 5.5, r: 1722, y: 418 }, (g) => {
      // 山頂凌霄閣，像一個架高的碗
      g.box([26, 20, 18], [0, 0, 0], { color: 0xb8c0cc, light: 0xffe0b0, power: 0.4, windows: { on: 0.9, size: [4, 5] } });
      g.box([60, 14, 30], [0, -12, 6], { color: 0x8a90a0, light: 0xffd8a0, power: 0.3, windows: { on: 0.8, size: [5, 6] } });
      // 山頂道兩旁零星的住家燈火，讓這棟樓看起來坐在山上
      g.lamps(Array.from({ length: 30 }, (_, i): Vec3 => { const x = (i - 14.5) * 14 + g.random() * 10; return [x, -8 - g.random() ** 2 * 46 - Math.abs(x) * 0.05, 34 + g.random() * 20]; }), 0xffd8a0, 3.6);
      g.extrude([[-34, 26], [-18, 14], [18, 14], [34, 26]], 24, [0, 0, 0], { color: 0xe0e4ec, light: 0xffe8c0, power: 0.55, wash: 'even' });
    });

    k.at({ bearing: -4.5, r: 965, y: 4, turn: -26, scale: 1.06 }, bankOfChina);
    k.at({ bearing: 11, r: 950, y: 4, turn: 12 }, ifc2);
    k.at({ bearing: 42, r: 985, y: 4, turn: -16 }, icc);
    k.at({ bearing: -21, r: 935, y: 4, turn: 6 }, convention);
    k.at({ bearing: 34, r: 895, y: 5, scale: 1.9 }, clockTower);
    k.at({ bearing: 3.6, r: 888, y: 5 }, (g) => g.wheel(25, [0, 0, 0], { color: 0xe8f0ff, light: 0xffffff, power: 0.8, wash: 'even' }, { cabins: 20, lamp: 0xff6ab0 }));

    // 港島：前排低、後排高，密密麻麻疊到山腳
    const clear: Point[] = [[-7.4, -1.6], [8.4, 13.6], [-28, -14.6]];
    row(k, { from: -96, to: 24, r: 912, height: [45, 120], neon: 0.6, clear: [...clear, [1.4, 5.8]] });
    row(k, { from: -96, to: 24, r: 985, height: [90, 210], clear: [[-7.4, -1.6], [8.4, 13.6]] });
    row(k, { from: -92, to: 25, r: 1065, height: [110, 265], width: [26, 42], clear: [[-6.6, -2.4]] });
    row(k, { from: -88, to: 26, r: 1160, height: [100, 235], width: [20, 32], neon: 0.15, pane: 0xffd8a0 });
    // 灣仔的中環廣場：金色尖頂
    k.at({ bearing: -29.5, r: 1115, y: 4 }, (g) => {
      const gold: Look = { color: 0xe8c070, light: 0xffc860, power: 1.1, wash: 'even' };
      g.cylinder(34, 34, 285, [0, 0, 0], { color: 0x8090a0, light: 0xffd890, power: 0.25, wash: 'down', windows: { on: 0.5, size: [3.4, 4], power: 0.6 } }, 6);
      g.cylinder(30, 0, 36, [0, 285, 0], gold, 6);
      g.cylinder(1.5, 0.5, 62, [0, 316, 0], { ...gold, light: 0xff5a90 }, 5);
    });
    // 九龍：連排的住宅塔樓
    const homes = { width: [22, 30] as Point, neon: 0.06, pane: 0xffd9a4, colors: [0x6a6470, 0x7a7078, 0x5c6078, 0x80746c] };
    row(k, { from: 35.8, to: 98, r: 925, height: [40, 110], clear: [[38, 45.6]], ...homes });
    row(k, { from: 33, to: 98, r: 1010, height: [90, 190], clear: [[38.8, 45.2]], ...homes });
    k.blocks({ from: 98, to: 260, count: 80, height: [40, 130], width: [20, 34], bias: 1.2, colors: homes.colors });
    k.trees({ from: 98, to: 260, count: 50 });
    k.quay({ from: -98, to: 24, step: 1.5 });
    k.quay({ from: 33, to: 260 });

    k.at({ bearing: -10, r: 660, turn: 14 }, junk);
    k.at({ bearing: 16, r: 720, turn: -12, scale: 1.25 }, starFerry);
    k.at({ bearing: 47, r: 640, turn: 40, scale: 1.2 }, starFerry);
    k.at({ bearing: -52, r: 700, turn: -28 }, junk);
  },
});
