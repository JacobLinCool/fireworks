import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

/** 故事橋：兩座高峰的懸臂鋼桁架，上緣像兩座帳篷，兩峰之間是一長段等高的扁平桁架 */
function storyBridge(g: Pen) {
  const deck = 40;
  // 半座橋的上緣：[離中央的距離, 橋面以上的高度]
  const top: Point[] = [[0, 11], [12, 11], [24, 11.2], [36, 11.8], [48, 13], [60, 15], [72, 18.5], [84, 24], [96, 31], [108, 40], [120, 49], [130, 54], [142, 54], [154, 46], [166, 37], [178, 28], [190, 18.5], [204, 5]];
  const low = (x: number) => (x > 96 && x < 178 ? -4 * (1 - Math.abs(x - 136) / 42) : 0);
  // 彩燈從中間的紫往兩端轉成藍
  const tint = (x: number) => [0xff5ab4, 0xe05cff, 0xa864ff, 0x7c78ff, 0x5a94ff, 0x54b8ff][Math.min(5, Math.floor(x / 34))]!;
  for (const s of [-1, 1])
    for (const z of [-13, 13]) {
      top.forEach(([x, y], i) => {
        const look: Look = { color: 0xc4ccd8, light: tint(x), power: z > 0 ? 0.95 : 0.5, wash: 'even' };
        const a: Vec3 = [s * x, deck + y, z];
        const b: Vec3 = [s * x, deck + low(x), z];
        g.bar(a, b, x === 130 || x === 142 ? 2 : 1, look);
        const next = top[i + 1];
        if (!next) return;
        const c: Vec3 = [s * next[0], deck + next[1], z];
        const d: Vec3 = [s * next[0], deck + low(next[0]), z];
        g.bar(a, c, 1.9, look);
        g.bar(b, d, 1.5, look);
        if (i % 2) g.bar(a, d, 0.95, look, 3);
        else g.bar(b, c, 0.95, look, 3);
        // 高處再分成兩層小桁格
        if (y > 26 || next[1] > 26) {
          const mid = (p: Vec3, q: Vec3): Vec3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z];
          g.bar(mid(a, b), mid(c, d), 0.8, look, 3);
          if (i % 2) g.bar(mid(a, d), mid(c, d), 0.7, look, 3);
          else g.bar(mid(b, c), mid(a, b), 0.7, look, 3);
        }
      });
    }
  // 左右兩面桁架之間的橫桿
  for (const s of [-1, 1])
    for (const [x, y] of top) if (y > 12) g.bar([s * x, deck + y, -13], [s * x, deck + y, 13], 0.8, { color: 0xc4ccd8, light: tint(x), power: 0.5, wash: 'even' }, 3);
  g.box([500, 3.5, 32], [0, deck - 3, 0], { color: 0x6a7080, light: 0xffc078, power: 0.45, wash: 'even' });
  g.string([-246, deck + 7, 15], [246, deck + 7, 15], 42, 0xffcf90, 2.6);
  const pier: Look = { color: 0xb0a898, light: 0xffc890, power: 0.55 };
  for (const x of [-136, 136]) {
    g.box([26, 7, 48], [x, -3, 0], pier);
    for (const z of [-15, 15]) g.cylinder(9, 6.5, 28, [x, 3, z], pier, 4);
    g.box([10, 5, 40], [x, 26, 0], pier);
  }
  for (const x of [-244, -224, -204, 204, 224, 244]) g.box([5, 38, 24], [x, 0, 0], { ...pier, power: 0.35 });
  g.lamps([[-136, deck + 58, 0], [136, deck + 58, 0]], 0xff3b2a, 7, true);
}

/** 袋鼠角斷崖：直立破碎的岩壁，下面一整排橘色投射燈 */
function cliffs(g: Pen, half: number, h: number) {
  const nx = 46;
  const ny = 6;
  const points = Array.from({ length: ny + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i) => {
      const t = i / nx;
      const end = Math.min(1, t * 7, (1 - t) * 7) ** 0.6;
      const y = (j / ny) * h * (0.86 + 0.14 * Math.sin(i * 0.55)) * end;
      return new THREE.Vector3((t * 2 - 1) * half + (g.random() - 0.5) * 6, y, -j * 2 + Math.sin(i * 0.9) * 6 + (g.random() - 0.5) * 9);
    }),
  );
  // 分段給不同的燈光顏色，岩壁才有深淺
  for (let i = 0; i < nx; i++) {
    const pos: number[] = [];
    for (let j = 0; j < ny; j++) {
      const [a, b, c, d] = [points[j]![i]!, points[j]![i + 1]!, points[j + 1]![i]!, points[j + 1]![i + 1]!];
      for (const p of [a, b, c, c, b, d]) pos.push(p.x, p.y, p.z);
    }
    const [e, f] = [points[ny]![i]!, points[ny]![i + 1]!];
    pos.push(e.x, e.y, e.z, f.x, f.y, f.z, e.x, e.y, e.z - 90, e.x, e.y, e.z - 90, f.x, f.y, f.z, f.x, f.y, f.z - 90);
    const beam = 0.32 + 0.3 * Math.max(0, Math.sin(i * 1.05)) ** 2;
    g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xc08a50, light: i % 6 < 3 ? 0xffa040 : 0xffc458, power: beam });
  }
  g.lamps(Array.from({ length: 23 }, (_, i): Vec3 => [(i / 11 - 1) * half * 0.94, 3, 16]), 0xffb050, 3);
  for (let i = 0; i < 46; i++) {
    const p = points[ny]![3 + Math.round((i / 45) * (nx - 6))]!;
    const r = 6 + g.random() * 7;
    g.mesh(new THREE.IcosahedronGeometry(r, 0), { color: 0x24443a, light: 0xffa040, power: 0.08 }, [p.x, p.y + r * 0.4, p.z - 5 - g.random() * 22]);
  }
}

/** 市政廳：柱廊與山牆後面是細高的鐘塔 */
function cityHall(g: Pen) {
  const stone: Look = { color: 0xc8a878, light: 0xffc47c, power: 0.36 };
  const trim: Look = { color: 0xe8d0a0, light: 0xffd8a0, power: 0.5, wash: 'even' };
  const inner: Look = { color: 0x6a4c30, light: 0xffb060, power: 0.4, windows: { color: 0xffd088, on: 0.7, size: [7.4, 11], power: 0.45 } };
  g.box([150, 5, 60], [0, 0, 4], stone);
  g.box([146, 34, 44], [0, 5, -4], inner);
  for (let i = 0; i <= 19; i++) if (Math.abs(i - 9.5) > 3) g.cylinder(1.6, 1.4, 26, [-70 + i * 7.37, 10, 20], trim, 8);
  g.box([150, 5, 52], [0, 36, -2], trim);
  g.box([142, 5, 46], [0, 41, -4], stone);
  for (const x of [-68, 68]) g.box([16, 40, 36], [x, 5, 8], stone);
  for (let i = 0; i < 6; i++) g.cylinder(2.2, 1.9, 30, [-18 + i * 7.2, 7, 32], trim, 10);
  g.box([46, 5, 22], [0, 37, 26], trim);
  g.extrude([[-24, 42], [24, 42], [0, 53]], 18, [0, 0, 26], { ...stone, power: 0.6 });
  g.box([24, 86, 24], [0, 40, -4], stone);
  for (const x of [-10, 10]) g.box([4, 86, 26], [x, 40, -4], { ...stone, power: 0.6 });
  g.box([27, 3, 27], [0, 124, -4], trim);
  g.in({ at: [0, 110, 9], lean: 90 }, (s) => {
    s.cylinder(9, 9, 1, [0, 0, 0], trim, 24);
    s.cylinder(7.6, 7.6, 1, [0, 1, 0], { color: 0xffffff, light: 0xfff0cc, power: 1.1, wash: 'even' }, 24);
  });
  g.bar([0, 110, 11.4], [0, 116, 11.4], 0.5, { color: 0x302820 });
  g.bar([0, 110, 11.4], [4, 107, 11.4], 0.6, { color: 0x302820 });
  // 鐘面上方的柱廊、尖頂與圓球
  g.box([15, 28, 15], [0, 127, -4], { color: 0x5a3c24, light: 0xffb868, power: 0.7, wash: 'even' });
  for (const [x, z] of [[-9.5, -13.5], [-3.2, 5.5], [3.2, 5.5], [9.5, 5.5], [-9.5, 5.5], [9.5, -13.5], [-9.5, -4], [9.5, -4]] as const) g.cylinder(1.5, 1.3, 28, [x, 127, z], trim, 8);
  g.box([25, 4, 25], [0, 155, -4], trim);
  g.box([19, 6, 19], [0, 159, -4], stone);
  g.cylinder(11, 3.4, 26, [0, 165, -4], { ...stone, power: 0.7 }, 4);
  g.cylinder(2.4, 2.4, 5, [0, 191, -4], trim, 8);
  g.ball(3.4, [0, 199, -4], { color: 0xe8d8a8, light: 0xffe0a0, power: 1, wash: 'even' }, 10);
}

/** 河岸高樓，頂部各有造型：斜頂、尖桿或發光的冠 */
function tower(g: Pen, w: number, h: number, kind: 'slant' | 'mast' | 'crown', light: number) {
  const glass: Look = { color: 0x34506c, light, power: 0.1, wash: 'even', windows: { color: 0xffe8c8, on: 0.48, size: [4.6, 4.4] } };
  g.box([w, h, w * 0.8], [0, 0, 0], glass);
  const lit: Look = { color: 0xb8c8d8, light, power: 0.95, wash: 'even' };
  for (const x of [-w / 2, w / 2]) g.box([1.6, h, 1.6], [x, 0, w * 0.4], { ...lit, power: 0.3 });
  if (kind === 'slant') g.extrude([[-w / 2, h], [w / 2, h], [w / 2, h + w * 0.8]], w * 0.8, [0, 0, 0], { ...lit, power: 0.4 });
  if (kind === 'crown') for (let i = 0; i < 4; i++) g.box([w * (1 - i * 0.12), 2, w * (0.8 - i * 0.1)], [0, h + 3 + i * 6, 0], lit);
  if (kind !== 'slant') g.box([w * 0.6, 22, w * 0.5], [0, h, 0], { ...glass, power: 0.25 });
  if (kind === 'mast') {
    g.cylinder(1.8, 0.7, 60, [0, h + 22, 0], lit, 6);
    g.lamps([[0, h + 84, 0]], 0xff3b2a, 6, true);
  }
}

export default city({
  sky: { horizon: 0x2c3f6e },
  echo: 'skyline',
  build(k) {
    k.land({ from: 14.5, to: 345.5, color: 0x27323a });
    k.hills({ from: -80, to: 80, r: 2200, height: 150, seed: 21, color: 0x22305a, lights: 90 });
    k.at({ bearing: 0, r: 1000, turn: 3, scale: 1.3 }, storyBridge);
    k.at({ bearing: 30.5, r: 935, y: 4 }, (g) => cliffs(g, 150, 58));
    k.at({ bearing: 47, r: 965, y: 5, scale: 1.15 }, (g) => {
      const rim: Look = { color: 0xe0e6f0, light: 0xe8f0ff, power: 0.8, wash: 'even' };
      g.box([70, 6, 40], [0, 0, 0], { color: 0x8090a0, light: 0xbfd8ff, power: 0.4 });
      g.wheel(62, [0, 6, 0], rim, { cabins: 30, spokes: 30 });
    });
    k.at({ bearing: -24, r: 975, y: 5, scale: 1.1 }, cityHall);
    k.at({ bearing: -33, r: 1090, y: 5 }, (g) => tower(g, 46, 268, 'mast', 0x8fc4ff));
    k.at({ bearing: -39, r: 1060, y: 5 }, (g) => tower(g, 42, 214, 'crown', 0xffc070));
    k.at({ bearing: -45, r: 1110, y: 5 }, (g) => tower(g, 50, 250, 'slant', 0xb088ff));
    k.at({ bearing: -52, r: 1050, y: 5 }, (g) => tower(g, 40, 190, 'crown', 0x60e0d0));
    const glass = { colors: [0x34486a, 0x445470, 0x2c3e58], windows: { color: 0xffe6c0, on: 0.45 } };
    k.blocks({ from: -72, to: -27, count: 34, r: [1130, 1330], height: [80, 220], bias: 1.1, clear: [[-30, -18], [-35, -31], [-41, -37], [-47.5, -42.5]], beacon: true, ...glass });
    k.blocks({ from: -64, to: -28, count: 20, r: [1240, 1400], height: [90, 210], bias: 1, beacon: true, ...glass });
    k.blocks({ from: -98, to: -27, count: 38, r: [890, 1010], height: [22, 70], clear: [[-30, -18], [-54, -50], [-41, -37]], ...glass });
    // 建在高腳上的昆士蘭木屋：矮、斜頂、淺色牆
    const timber = { roof: 'hip' as const, roofColor: 0x6a4a44, colors: [0xc8c0a8, 0xa8b0a8, 0xb89c80], light: 0xffc080, power: 0.14, windows: { color: 0xffd090, on: 0.5, size: [6, 7] as const } };
    k.blocks({ from: 16, to: 100, count: 70, r: [1090, 1350], height: [16, 34], width: [24, 38], ...timber });
    k.blocks({ from: 52, to: 100, count: 24, r: [890, 1010], height: [18, 60], ...glass });
    k.blocks({ from: 100, to: 260, count: 64, height: [12, 30], width: [22, 36], ...timber });
    k.trees({ from: -98, to: -16, count: 60, r: [884, 900], size: [14, 24], kind: 'palm', color: 0x3f6a48, light: 0xffc070, power: 0.22 });
    k.trees({ from: 41, to: 98, count: 40, r: [884, 900], size: [14, 24], kind: 'palm', color: 0x3f6a48, light: 0xffc070, power: 0.22 });
    k.trees({ from: 17, to: 260, count: 130, r: [1000, 1160], size: [12, 22] });
    k.quay({ from: 16, to: 344 });
  },
});
