import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const GLASS: Look = { color: 0x3a7670, light: 0x3a948c, power: 0.2, windows: { color: 0xe8f4d8, on: 0.42, size: [4.6, 4.4], power: 0.6 } };
const FRAME: Look = { color: 0xc4a88c, light: 0xffc890, power: 0.42 };
const GOLD: Look = { color: 0xe8c890, light: 0xffd070, power: 0.95, wash: 'even' };

/** 高雄 85 大樓：左右兩座塔腳架起中央高塔，正面看像「高」字。塔腳約佔全高六成，中間的洞窄而高 */
function sky85(g: Pen) {
  const LEG = 200;
  const stone: Look = { color: 0xb08c7c, light: 0xffb888, power: 0.4 };
  const lit: Look = { color: 0xe8c890, light: 0xffd070, power: 0.72, wash: 'even' };
  g.box([174, 20, 94], [0, 0, 0], { ...stone, windows: { on: 0.6, size: [7, 6] } });
  g.box([158, 9, 84], [0, 20, 0], stone);
  for (const s of [-1, 1]) {
    g.box([53, LEG - 29, 66], [s * 46.5, 29, 0], GLASS);
    // 深色的直柱把玻璃分成兩大片
    for (const x of [20.5, 29, 64, 72.5]) for (const z of [-34, 34]) g.box([x === 20.5 || x === 72.5 ? 5 : 3, LEG - 29, 4], [s * x, 29, z], FRAME);
    for (const y of [74, 119, 164]) for (const z of [-33.6, 33.6]) g.box([53, 2.2, 1.4], [s * 46.5, y, z], FRAME);
    // 肩膀的外角高高翹起，像城垛，中間是往下凹的弧
    const crown: [number, number][] = [[20, 0], [73, 0], [75, 22], [67, 20], [61, 10], [52, 6], [36, 6], [29, 11], [20, 12]];
    g.extrude(crown.map(([x, y]) => [s * x, y]), 68, [0, LEG, 0], { ...GLASS, power: 0.22, windows: undefined });
    for (const z of [-34.5, 34.5]) g.tube(crown.slice(2).map(([x, y]): Vec3 => [s * x, LEG + y, z]), 1.3, lit);
    g.lamps([[s * 73, LEG + 26, 34]], 0xff3b2a, 6, true);
    g.box([1.4, 90, 60], [s * 19.6, 29, 0], { color: 0x5a7a78, light: 0x9fe0d0, power: 0.4 });
  }
  // 洞的上緣，以及洞裡連接左右的低層
  g.box([40, 4, 66], [0, 119, 0], lit);
  g.box([39, 14, 40], [0, 29, -8], { ...stone, windows: { on: 0.7, size: [6, 6] } });
  // 中央塔身比塔腳往前突出，一路往上
  g.box([54, 206, 60], [0, 123, 9], GLASS);
  for (const x of [-27, -17, 17, 27]) for (const z of [-21.5, 39.5]) g.box([Math.abs(x) > 20 ? 5 : 2.6, 206, 3], [x, 123, z], FRAME);
  for (const y of [196, 262]) g.box([55, 2.4, 1.4], [0, y, 39.8], FRAME);
  // 塔頂：四角立柱、退縮的亭閣、尖頂
  g.box([59, 3, 64], [0, 329, 9], lit);
  g.box([44, 14, 46], [0, 332, 9], { ...GLASS, power: 0.5 });
  for (const x of [-26, 26]) for (const z of [-19, 37]) g.cylinder(5.5, 2.5, 21, [x, 332, z], lit, 4);
  g.box([47, 3, 49], [0, 346, 9], lit);
  g.cylinder(26, 7, 17, [0, 349, 9], { color: 0x5ac0a0, light: 0x5fe8c0, power: 0.55, wash: 'even' }, 4);
  g.cylinder(5, 3, 9, [0, 366, 9], lit, 8);
  g.cylinder(1.8, 0.5, 30, [0, 375, 9], { color: 0xf0f0f0, light: 0xfff0d0, power: 1.2, wash: 'even' }, 6);
  g.lamps([[0, 407, 9]], 0xff3b2a, 10, true);
}

/** 高雄流行音樂中心的一座塔：不規則的多面體外包六角形鋼架，像捲起的浪花 */
function wave(g: Pen, rings: [number, number, number, number][], sides: number, holes: Vec3[]) {
  const skin: Look = { color: 0x8a3a78, light: 0xe050b8, power: 0.3, wash: 'even' };
  const rib: Look = { color: 0xffa0e0, light: 0xff6ad0, power: 0.95, wash: 'even' };
  const p = (i: number, j: number): Vec3 => {
    const [cx, y, rx, rz] = rings[j]!;
    const a = ((i + (j % 2) * 0.5) / sides) * Math.PI * 2;
    return [cx + Math.sin(a) * rx, y, Math.cos(a) * rz];
  };
  const pos: number[] = [];
  const inner: number[] = [];
  for (let j = 0; j < rings.length; j++)
    for (let i = 0; i < sides; i++) {
      g.bar(p(i, j), p(i + 1, j), 0.9, rib, 3);
      if (!j) continue;
      // 浪花內凹的那一側（右前方）打藍白光，其餘打粉紫光
      const turn = ((i + 0.5) / sides) * 360;
      const blue = turn > 25 && turn < 125 && j > rings.length * 0.4;
      const face = blue ? inner : pos;
      const o = j % 2 ? 0 : -1;
      const [a, b, c, d] = [p(i, j - 1), p(i + 1, j - 1), p(i + o, j), p(i + 1 + o, j)];
      // 一上一下的三角面，邊線組成蜂巢狀的鋼架
      if (j % 2) { face.push(...a, ...b, ...c, ...c, ...b, ...d); g.bar(a, c, 0.9, rib, 3); g.bar(b, c, 0.9, rib, 3); }
      else { face.push(...a, ...d, ...c, ...a, ...b, ...d); g.bar(a, c, 0.9, rib, 3); g.bar(a, d, 0.9, rib, 3); }
    }
  const top = rings.at(-1)!;
  for (let i = 0; i < sides; i++) pos.push(...p(i, rings.length - 1), ...p(i + 1, rings.length - 1), top[0], top[1] + 4, 0);
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), skin);
  if (inner.length) g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(inner, 3)), { color: 0x7890c0, light: 0x80b8ff, power: 0.5, wash: 'even' });
  for (const [x, y, z] of holes) hexagon(g, [x, y, z], 7.5, 90);
}

/** 六角形的發光框，lean 90 時直立 */
function hexagon(g: Pen, at: Vec3, r: number, lean: number, color = 0x48c8ff) {
  g.in({ at, lean }, (s) => {
    s.cylinder(r, r, 0.8, [0, 0, 0], { color: 0x3a80c0, light: color, power: 0.55, wash: 'even' }, 6);
    s.tube(Array.from({ length: 6 }, (_, i): Vec3 => [Math.sin((i / 3) * Math.PI) * r, 1, Math.cos((i / 3) * Math.PI) * r]), 1, { color: 0xffffff, light: color, power: 1.4, wash: 'even' }, { closed: true });
  });
}

function musicCenter(g: Pen) {
  g.box([270, 5, 90], [10, 0, -5], { color: 0x5a6070, light: 0xffc890, power: 0.3, wash: 'even' });
  // 高塔往右捲，低塔在左前方
  wave(g, [[-30, 4, 44, 32], [-26, 22, 36, 29], [-24, 42, 28, 26], [-20, 62, 27, 25], [-13, 82, 31, 26], [-5, 102, 35, 27], [-2, 122, 33, 25], [-7, 138, 24, 19], [-10, 149, 13, 11]], 11, [[-2, 86, 28], [10, 100, 29], [-4, 112, 30], [9, 124, 27], [-17, 124, 27], [6, 74, 26]]);
  g.in({ at: [0, 0, 18] }, (s) => wave(s, [[-96, 4, 34, 26], [-94, 20, 28, 24], [-93, 38, 23, 21], [-90, 54, 24, 21], [-85, 70, 25, 20], [-84, 84, 17, 14], [-85, 92, 9, 8]], 9, [[-88, 62, 22], [-78, 74, 20], [-94, 76, 20]]));
  // 右側的展演廳：多角形的大盤子，下窄上寬，斜的玻璃帷幕，屋頂排滿亮著的六角形
  g.in({ at: [82, 5, 0], scale: [1.35, 1, 0.85] }, (s) => {
    s.cylinder(46, 60, 40, [0, 0, 0], { color: 0x8a5a90, light: 0xff80d0, power: 0.45, windows: { color: 0xffc0e8, on: 0.7, size: [5, 13], power: 0.6 } }, 14);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; s.bar([Math.cos(a) * 46, 0, Math.sin(a) * 46], [Math.cos(a + 0.11) * 61, 40, Math.sin(a + 0.11) * 61], 0.8, { color: 0xffd0f0, light: 0xff9ae0, power: 0.9, wash: 'even' }, 3); }
    s.cylinder(62, 58, 4, [0, 40, 0], { color: 0xc8c8dc, light: 0xc8b8ff, power: 0.5, wash: 'even' }, 14);
    s.cylinder(58, 30, 9, [0, 44, 0], { color: 0x7a7a98, light: 0x8a90ff, power: 0.3, wash: 'even' }, 14);
    for (const [x, z] of [[0, 42], [-20, 36], [20, 36], [-38, 22], [38, 22], [-10, 24], [11, 24]] as const) hexagon(s, [x, 49 - Math.hypot(x, z) * 0.02, z], 7.5, 18, 0xd8d8ff);
  });
  g.string([-125, 7, 42], [150, 7, 42], 34, 0xffc070, 3);
}

/** 龍虎塔：兩座七層黃塔，前面是張嘴的龍與虎 */
function pagodas(g: Pen) {
  const wall: Look = { color: 0xe8b838, light: 0xffb838, power: 0.4 };
  const roof: Look = { color: 0xc86428, light: 0xff8038, power: 0.4, wash: 'even' };
  const white: Look = { color: 0xf0ece0, light: 0xffe0b0, power: 0.36, wash: 'even' };
  const red: Look = { color: 0xd02c24, light: 0xff4a30, power: 0.7 };
  for (const x of [-40, 40])
    g.in({ at: [x, 0, 0] }, (s) => {
      s.box([48, 4, 48], [0, 0, 0], { color: 0xa8a098, light: 0xffd0a0, power: 0.4 });
      s.cylinder(15, 15, 22, [0, 4, 0], wall, 8);
      for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; s.cylinder(1.4, 1.4, 21, [Math.sin(a) * 21, 4, Math.cos(a) * 21], red, 6); }
      s.cylinder(22.5, 22.5, 2.4, [0, 13, 0], white, 8);
      s.cylinder(27, 15, 7, [0, 25, 0], roof, 8);
      let y = 30;
      for (let f = 0; f < 6; f++) {
        const r = 14.5 - f * 1.35;
        s.cylinder(r, r, 14, [0, y, 0], wall, 8);
        s.cylinder(r + 3, r + 3, 2.4, [0, y + 1.4, 0], white, 8);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; s.in({ at: [Math.sin(a) * r * 0.93, y + 5, Math.cos(a) * r * 0.93], turn: (a * 180) / Math.PI }, (d) => d.box([3.6, 5.6, 0.8], [0, 0, 0], { color: 0x6a3a20, light: 0xffd880, power: 0.75, wash: 'even' })); }
        s.cylinder(r + 6.4, r - 0.8, 4.6, [0, y + 12, 0], roof, 8);
        y += 14.6;
      }
      s.cylinder(8, 0.8, 9, [0, y, 0], roof, 8);
      s.lathe([[1.6, 0], [2.6, 3], [1.2, 5], [2, 8], [0.8, 10], [0.2, 17]], [0, y + 7, 0], { color: 0xe8b050, light: 0xffc050, power: 1, wash: 'even' }, 8);
    });
  const body = (s: Pen, points: [Vec3, number][], looks: Look[]) => {
    for (let i = 1; i < points.length; i++) {
      const [[a, r], [b, q]] = [points[i - 1]!, points[i]!];
      const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const geo = new THREE.CylinderGeometry(q, r, d.length() * 1.12, 10).translate(0, d.length() / 2, 0);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      s.mesh(geo, looks[i % looks.length], a);
    }
  };
  const green: Look = { color: 0x38a868, light: 0x50e890, power: 0.5, wash: 'even' };
  const mouth: Look = { color: 0xb02020, light: 0xff4030, power: 0.9, wash: 'even' };
  // 龍：綠色鱗身拱起，白色鬃毛，紅色大口朝左前方
  body(g, [[[-8, 4, 14], 6], [[-13, 13, 20], 9], [[-22, 17, 27], 10], [[-32, 14, 34], 9], [[-42, 13, 40], 8]], [green, { ...green, color: 0x58c890 }]);
  g.in({ at: [-50, 14, 45], turn: -58 }, (s) => {
    s.in({ at: [0, 5, 6], scale: [0.95, 0.42, 1.5] }, (m) => m.ball(8, [0, 0, 0], green, 10));
    s.in({ at: [0, -5, 4], scale: [0.85, 0.3, 1.45] }, (m) => m.ball(8, [0, 0, 0], { ...green, power: 0.35 }, 10));
    for (const x of [-2.6, 2.6]) s.ball(1.9, [x, 8.4, 14.5], green, 6);
    s.box([11, 6, 12], [0, -2.5, 6], mouth);
    s.ball(8.5, [0, 3, -5], green, 9);
    for (const x of [-4.5, 4.5]) { s.ball(2.2, [x, 10, 3], { color: 0xffffff, light: 0xffffff, power: 0.6, wash: 'even' }, 6); s.bar([x, 9, -4], [x * 2.2, 22, -13], 1.3, GOLD); }
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; const len = i % 2 ? 14 : 17; s.in({ at: [Math.cos(a) * 7, 2 + Math.sin(a) * 7, -6], tilt: (a * 180) / Math.PI - 90, lean: -38 }, (m) => m.cylinder(3, 0.2, len * 0.8, [0, 0, 0], i % 2 ? { color: 0xe03828, light: 0xff5038, power: 0.5, wash: 'even' } : white, 5)); }
    // 背上一排紅鰭
    for (let i = 0; i < 5; i++) s.cylinder(0.9, 0.1, 3.5, [-5 + i * 2.5, -2.6, 13], white, 4);
  });
  // 虎：橘黃身體、黑色條紋，圓臉張口
  const orange: Look = { color: 0xe89a28, light: 0xffa830, power: 0.6, wash: 'even' };
  body(g, Array.from({ length: 11 }, (_, i): [Vec3, number] => [[9 + i * 1.8, 10 + Math.sin(i / 3.2) * 4, 12 + i * 3], 7 + Math.sin((i / 10) * Math.PI) * 3]), [orange, { color: 0x3a2818, light: 0xff9a40, power: 0.12, wash: 'even' }]);
  g.in({ at: [31, 14, 47], turn: 22 }, (s) => {
    s.ball(12, [0, 1, 0], orange, 12);
    s.in({ at: [0, -3, 9], scale: [1, 1, 0.5] }, (m) => m.ball(8, [0, 0, 0], mouth, 10));
    s.in({ at: [0, 4, 9.5], scale: [1.4, 0.8, 0.8] }, (m) => m.ball(4.6, [0, 0, 0], white, 8));
    for (const x of [-1, 1]) { s.ball(4, [x * 9, 11, -2], orange, 7); s.ball(2, [x * 5, 7.4, 9], { color: 0xffffff, light: 0xffffb0, power: 0.6, wash: 'even' }, 6); s.cylinder(1, 0.1, 4, [x * 3.4, -3, 13], white, 4); for (const y of [-2, 3]) s.bar([x * 8, y, 9], [x * 12.5, y + 1, 2], 0.9, { color: 0x3a2818 }, 3); }
  });
  g.box([130, 3, 7], [0, 1, 58], { color: 0xb8b0a4, light: 0xffd8a0, power: 0.5, wash: 'even' });
  g.string([-65, 7, 60], [65, 7, 60], 9, 0xffc070, 2.6);
}

/** 港口的橋式起重機 */
function crane(g: Pen) {
  const steel: Look = { color: 0xd8583a, light: 0xff9a60, power: 0.42 };
  for (const x of [-13, 13]) for (const z of [-16, 16]) g.box([3, 58, 3], [x, 0, z], steel);
  for (const z of [-16, 16]) { g.box([29, 3, 3], [0, 38, z], steel); g.box([29, 3, 3], [0, 56, z], steel); }
  g.box([7, 4, 116], [0, 58, 18], steel);
  g.box([14, 9, 14], [0, 62, -18], steel);
  g.bar([0, 62, 0], [0, 88, 0], 1.6, steel);
  g.bar([0, 88, 0], [0, 62, 70], 0.9, steel);
  g.bar([0, 88, 0], [0, 62, -34], 0.9, steel);
  g.lamps([[0, 57, 60], [0, 57, 20], [0, 57, -30]], 0xfff0d0, 5);
  g.lamps([[0, 91, 0]], 0xff3b2a, 5, true);
}

/** 愛河：河口上一座橋，兩岸的燈一路往市區延伸 */
function loveRiver(g: Pen) {
  const steel: Look = { color: 0xd8dce8, light: 0x90a8ff, power: 0.6, wash: 'even' };
  g.box([176, 4, 14], [0, 14, 0], { color: 0xb8b8c4, light: 0xffd8a0, power: 0.4, wash: 'even' });
  for (const x of [-30, 30]) g.box([6, 16, 14], [x, -2, 0], { color: 0x9a98a0, light: 0xffd0a0, power: 0.4 });
  const y = (x: number) => 18 + 24 * (1 - (x / 78) ** 2);
  const xs = Array.from({ length: 13 }, (_, i) => -78 + i * 13);
  for (const z of [-6, 6]) { g.tube(xs.map((x): Vec3 => [x, y(x), z]), 1.5, steel); for (const x of xs) g.bar([x, 17, z], [x, y(x), z], 0.6, steel, 3); }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const r = 900 + i * 48; g.lamps([[s * r * 0.0575, 11, 1130 - r]], i % 2 ? 0xffc070 : 0xff8ac8, 3.4); }
}

export default city({
  sky: { horizon: 0x2a406c },
  echo: 'skyline',
  build(k) {
    k.land({ from: -120, to: 2, color: 0x2a3040 });
    k.land({ from: 2, to: 9, r: 1520, color: 0x2a3040 }); // 愛河的出海口
    k.land({ from: 9, to: 240, color: 0x2a3040 });
    k.at({ bearing: 5.5, r: 1130 }, (g) => loveRiver(g));
    k.hills({ from: -110, to: -20, r: 2200, height: 230, seed: 7, color: 0x24355a, lights: 50 });
    k.hills({ from: 60, to: 130, r: 1700, ridge: [[60, 30], [70, 150], [84, 230], [96, 190], [112, 90], [130, 20]], seed: 7, color: 0x223c50, lights: 50 }); // 壽山
    k.at({ bearing: -5, r: 1060, y: 5, scale: 0.98 }, sky85);
    k.at({ bearing: 20, r: 960, y: 4, turn: -4, scale: 1.15 }, musicCenter);
    k.at({ bearing: -28, r: 955, y: 5, turn: 3, scale: 1.25 }, pagodas);
    // 左側是蓮池潭的林木，右側是貨櫃碼頭
    k.trees({ from: -40, to: -18, count: 60, r: [1010, 1060], size: [16, 28] });
    for (const b of [44, 50, 56, 65, 71]) k.at({ bearing: b, r: 950, y: 5, turn: (b % 3) * 4 }, crane);
    const boxes = [0xc04a38, 0x3878b0, 0x3a9068, 0xd89a38, 0x9098a8];
    for (let i = 0; i < 46; i++) k.at({ bearing: 41 + i * 0.75, r: 1010 + (i % 3) * 22, y: 5 }, (g) => { for (let f = 0; f <= i % 4; f++) g.box([11, 6, 14], [0, f * 6, 0], { color: boxes[(i * 3 + f * 2) % 5]!, light: 0xffd0a0, power: 0.22, wash: 'even' }); });
    k.at({ bearing: -52, r: 960, y: 5 }, (g) => {
      g.box([170, 40, 70], [0, 0, -5], { color: 0x8090b0, light: 0x9ab0ff, power: 0.3, windows: { on: 0.7, size: [8, 8] } });
      g.wheel(48, [0, 40, 0], { color: 0xd8e4f4, light: 0x7ab8ff, power: 0.8, wash: 'even' }, { cabins: 36, lamp: 0x8ad0ff });
    });
    k.blocks({ from: -105, to: 40, count: 74, r: [890, 1150], height: [24, 120], clear: [[-12, 10], [9, 31], [-38, -18], [-59, -45]], beacon: true, colors: [0x4a5468, 0x5c5a68, 0x6a5e5c], windows: { color: 0xffd8a0 } });
    k.blocks({ from: -90, to: 60, count: 76, r: [1180, 1500], height: [40, 175], bias: 1.5, clear: [[-9.5, -0.5], [1.4, 9.6]], beacon: true, windows: { color: 0xffd8a0 } });
    k.blocks({ from: 74, to: 240, count: 80, height: [18, 74] });
    k.at({ bearing: 8, r: 700, turn: 12 }, (g) => { // 渡輪
      g.extrude([[-26, 6], [28, 7], [22, 0], [-22, 0]], 13, [0, 0, 0], { color: 0xf0f0f0, light: 0xffe8c8, power: 0.5, wash: 'even' });
      g.box([36, 6, 10], [-3, 6, 0], { color: 0xf0f0f0, light: 0xffe0b0, power: 0.4, windows: { on: 1, size: [4, 6] } });
      g.box([14, 5, 8], [2, 12, 0], { color: 0x3a90c0, light: 0x60c0ff, power: 0.5 });
      g.lamps([[-20, 14, 0], [22, 10, 0]], 0xffe0a0, 4);
    });
    k.trees({ from: -110, to: 240, count: 90, kind: 'palm', size: [13, 20], clear: [[-38, -18], [-13, 60]] });
    k.quay({ from: -119, to: 1.6 });
    k.quay({ from: 9.4, to: 239 });
  },
});
