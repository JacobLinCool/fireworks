import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const mesh = (p: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));

/** 威利斯大廈：九根方筒綁在一起，各自停在不同高度，頂端只剩兩根與一對天線 */
function willis(g: Pen) {
  const wall: Look = { color: 0x2e3140, light: 0x9fb0d8, power: 0.1, wash: 'even', windows: { color: 0xffe0b0, on: 0.5, size: [3.8, 4], power: 0.72 } };
  const band: Look = { color: 0x14161e };
  const edge: Look = { color: 0x6a7288, light: 0xb8c8f0, power: 0.26, wash: 'even' };
  const heights = [[368, 270, 205], [442, 442, 368], [205, 368, 270]];
  const t = 22.9;
  heights.forEach((row, i) =>
    row.forEach((h, j) => {
      const [x, z] = [(i - 1) * t, (1 - j) * t];
      g.box([t, h, t], [x, 0, z], wall);
      // 機房樓層是整圈的黑帶
      for (const [y, tall] of [[116, 11], [262, 8], [354, 9], [424, 18]] as const) if (y + tall <= h) g.box([t + 0.5, tall, t + 0.5], [x, y, z], band);
      for (const [dx, dz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) g.box([1.1, h, 1.1], [x + (dx * t) / 2, 0, z + (dz * t) / 2], edge);
      g.box([t + 0.6, 1.4, t + 0.6], [x, h, z], edge);
    }),
  );
  for (const [x, z, h] of [[0, 9, 85], [0, -9, 79]] as const) {
    const mast: Look = { color: 0xffffff, light: 0xe4ecff, power: 1, wash: 'even' };
    g.cylinder(3, 2.6, 16, [x, 442, z], mast, 8);
    g.cylinder(2, 1.6, 30, [x, 458, z], mast, 8);
    g.cylinder(1.3, 0.5, h - 46, [x, 488, z], mast, 6);
    g.lamps([[x, 442 + h, z]], 0xff3b2a, 9, true);
  }
}

/** 約翰漢考克中心：黑色的錐形樓，正面是一個接一個的 X 形斜撐 */
function hancock(g: Pen) {
  const wall: Look = { color: 0x262834, windows: { color: 0xffdca8, on: 0.48, size: [3.6, 4], power: 0.72 } };
  const frame: Look = { color: 0x5a6074, light: 0xc0ccee, power: 0.3, wash: 'even' };
  const h = 344;
  const [bw, bd, tw, td] = [40, 25, 24.5, 15.5];
  const corner = (y: number, sx: number, sz: number): Vec3 => [sx * (bw + ((tw - bw) * y) / h), y, sz * (bd + ((td - bd) * y) / h)];
  const sides = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const;
  for (const [ax, az, bx, bz] of sides) {
    const [a, b, c, d] = [corner(0, ax, az), corner(0, bx, bz), corner(h, ax, az), corner(h, bx, bz)];
    g.mesh(mesh([...a, ...b, ...c, ...c, ...b, ...d]), wall);
    // 每一格越往上越矮，斜撐才會接在同一點
    let y = 0;
    for (const tall of [76, 68, 61, 54, 48]) {
      const [p, q, r, s] = [corner(y, ax, az), corner(y, bx, bz), corner(y + tall, ax, az), corner(y + tall, bx, bz)];
      for (const [m, n] of [[p, s], [q, r], [r, s]] as const) g.bar(m, n, 1.15, frame);
      y += tall;
    }
    const mid = (m: Vec3, n: Vec3): Vec3 => [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2, (m[2] + n[2]) / 2];
    g.bar(corner(307, ax, az), mid(corner(h, ax, az), corner(h, bx, bz)), 1.15, frame);
    g.bar(corner(307, bx, bz), mid(corner(h, ax, az), corner(h, bx, bz)), 1.15, frame);
    g.bar(a, c, 1.4, frame);
  }
  // 屋頂下一圈白光，是夜裡最好認的地方
  g.box([tw * 2 + 1.4, 9, td * 2 + 1.4], [0, 330, 0], { color: 0xffffff, light: 0xf4f6ff, power: 0.95, wash: 'even' });
  g.box([tw * 2, 5, td * 2], [0, 339, 0], { color: 0x20222c });
  g.box([30, 8, 18], [0, 344, 0], { color: 0x20222c });
  for (const x of [-13, 13]) {
    g.cylinder(2.4, 2, 40, [x, 344, 0], { color: 0xf0f0f4, light: 0xffffff, power: 0.7, wash: 'even' }, 6);
    g.cylinder(1.4, 0.5, 70, [x, 384, 0], { color: 0xf0d0c8, light: 0xffa898, power: 0.7, wash: 'even' }, 6);
    g.lamps([[x, 455, 0]], 0xff3b2a, 9, true);
  }
}

/** 箭牌大樓：整棟打亮的白色陶磚樓，鐘塔在左，矮的北棟在右 */
function wrigley(g: Pen) {
  const wall: Look = { color: 0xf4efe4, light: 0xfff0d0, power: 0.27, windows: { color: 0xffe0a8, on: 0.3, size: [4, 5], power: 0.6 } };
  const trim: Look = { color: 0xffffff, light: 0xfff6e0, power: 0.38, wash: 'even' };
  const clock = (y: number, r: number, out: number) => {
    for (const turn of [0, 90, 180, 270]) g.in({ turn, at: [-22, y, 0] }, (s) => s.in({ at: [0, 0, out], lean: 90 }, (c) => {
      c.cylinder(r + 0.8, r + 0.8, 0.8, [0, 0, 0], { color: 0x6a5434 }, 18);
      c.cylinder(r, r, 1.4, [0, 0, 0], { color: 0xffffff, light: 0xffe8b0, power: 1.1, wash: 'even' }, 18);
    }));
  };
  g.box([54, 74, 40], [-22, 0, 0], wall);
  g.box([56, 3, 42], [-22, 74, 0], trim);
  for (let i = 0; i < 7; i++) g.cylinder(1.2, 0.2, 5, [-46 + i * 8, 77, 20], trim, 6);
  g.box([22, 44, 22], [-22, 77, 0], wall);
  g.box([24, 2.4, 24], [-22, 121, 0], trim);
  clock(110, 5.6, 11.2);
  g.box([17, 12, 17], [-22, 123, 0], trim);
  for (const x of [-10, 10]) for (const z of [-10, 10]) g.cylinder(1.6, 0.3, 9, [-22 + x, 123, z], trim, 6);
  g.cylinder(6.6, 6, 11, [-22, 135, 0], { ...trim, light: 0xffe2a8 }, 8);
  g.cylinder(7.4, 7, 1.6, [-22, 146, 0], trim, 8);
  g.cylinder(4, 3.4, 8, [-22, 147, 0], trim, 8);
  g.lathe([[4, 0], [3, 4], [1, 8], [0.4, 17]], [-22, 155, 0], trim, 10);
  g.box([46, 68, 38], [38, 0, -4], wall);
  g.box([48, 3, 40], [38, 68, -4], trim);
  g.box([15, 14, 15], [38, 71, -4], trim);
  g.cylinder(6, 5, 8, [38, 85, -4], trim, 8);
  g.lathe([[5.4, 0], [3, 4], [0.6, 7], [0.3, 13]], [38, 93, -4], trim, 10);
  g.box([14, 4, 8], [10, 40, 0], trim);
}

/** 雲門：豆子形的鏡面雕塑。鏡子裡映著天空、整排城市與廣場，用一格格不同顏色表現 */
function bean(g: Pen) {
  const [nu, nv] = [88, 32];
  const rand = g.random;
  const tops = Array.from({ length: nu }, () => 0.06 + rand() * 0.34);
  // 由上往下：頭頂的夜空、靠近天際線的微光、映出的城市、亮窗、廣場的反光、底部的暗面
  const parts: number[][] = [[], [], [], [], [], [], []];
  const point = (i: number, j: number): Vec3 => {
    const [a, v] = [(i / nu) * Math.PI * 2, -Math.PI / 2 + (j / nv) * Math.PI];
    const x = Math.cos(v) * Math.cos(a);
    const z = Math.cos(v) * Math.sin(a);
    const y = Math.sin(v);
    // 底部中央往上凹成拱門，兩端落地
    const arch = y < 0 ? 0.92 * Math.exp(-((x * 1.9) ** 2)) * -y : 0;
    return [x * 33, 14.5 + Math.sign(y) * Math.abs(y) ** 0.8 * (y > 0 ? 20 : 16) + arch * 15, z * 20];
  };
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
      const y = ((j + 0.5) / nv) * 2 - 1;
      const skyline = 0.1 + tops[i >> 1]! * 0.55;
      const kind = y > 0.62 ? 0 : y > 0.4 ? 1 : y > skyline ? 2 : y > 0.06 ? (rand() < 0.22 ? 4 : 3) : y > -0.3 ? 5 : 6;
      parts[kind]!.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  const looks: Look[] = [
    { color: 0x7484b4, light: 0x5a72c0, power: 0.2, wash: 'even' },
    { color: 0x8c9ccc, light: 0x7890d8, power: 0.26, wash: 'even' },
    { color: 0xb0bce0, light: 0xa0b4ec, power: 0.34, wash: 'even' },
    { color: 0x525c7c, light: 0x7084b8, power: 0.13, wash: 'even' },
    { color: 0xffe0b0, light: 0xffc88a, power: 0.44, wash: 'even' },
    { color: 0xc4bcc0, light: 0xffe2c4, power: 0.34, wash: 'down' },
    { color: 0x80787e, light: 0xd8b8a0, power: 0.17, wash: 'even' },
  ];
  parts.forEach((p, i) => p.length && g.mesh(mesh(p), looks[i]));
  g.box([96, 3, 56], [0, -2, 0], { color: 0xb8aa98, light: 0xffd8a8, power: 0.3, wash: 'even' });
  g.string([-46, 2.5, 28], [46, 2.5, 28], 12, 0xffe4b8, 1.6);
}

/** 瑪麗娜城：兩座玉米形的圓塔，下面三分之一是停車場 */
function marina(g: Pen) {
  for (const x of [-23, 23]) {
    const core = new THREE.CylinderGeometry(14, 14, 118, 16).translate(0, 59, 0).toNonIndexed();
    core.computeVertexNormals();
    g.mesh(core, { color: 0x8a8478, windows: { color: 0xffd49a, on: 0.6, size: [5.5, 4.5], power: 0.85 } }, [x, 58, 0]);
    g.cylinder(12, 12, 58, [x, 0, 0], { color: 0x5a5248, light: 0xffc27a, power: 0.35, wash: 'even' }, 16);
    for (let y = 4; y < 176; y += y < 56 ? 5 : 4.5) {
      const petals = new THREE.CylinderGeometry(17, 17, 1.5, 32);
      const p = petals.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i));
        const k = 0.9 + 0.12 * Math.abs(Math.cos(a * 8));
        if (Math.hypot(p.getX(i), p.getZ(i)) > 1) p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
      }
      g.mesh(petals, { color: 0xd0c4b0, light: 0xffdcb0, power: y < 56 ? 0.42 : 0.26, wash: 'even' }, [x, y, 0]);
    }
    g.cylinder(6, 6, 9, [x, 176, 0], { color: 0xb0a490, light: 0xffdcb0, power: 0.4 }, 12);
  }
  g.box([90, 9, 40], [0, 0, 0], { color: 0x6a6258, windows: { on: 0.8, size: [6, 6] } });
}

/** 斜切成菱形屋頂的白色大樓 */
function diamond(g: Pen) {
  const wall: Look = { color: 0xc8ccd8, light: 0xdce6ff, power: 0.14, windows: { color: 0xfff0d8, on: 0.5, size: [5, 4.2], power: 0.5 } };
  g.in({ turn: 45 }, (s) => {
    s.box([40, 128, 40], [0, 0, 0], wall);
    const [a, b, c, d]: Vec3[] = [[-20, 128, 20], [20, 128, 20], [20, 128, -20], [-20, 128, -20]];
    const [e, f, h]: Vec3[] = [[20, 156, 20], [20, 184, -20], [-20, 156, -20]];
    s.mesh(mesh([...a!, ...e!, ...h!, ...h!, ...e!, ...f!]), { color: 0xe8ecf8, light: 0xc8d8ff, power: 0.34, wash: 'even' });
    s.mesh(mesh([...a!, ...b!, ...e!, ...b!, ...c!, ...f!, ...b!, ...f!, ...e!, ...c!, ...d!, ...h!, ...c!, ...h!, ...f!, ...d!, ...a!, ...h!]), { color: 0xc8ccd8, light: 0xdce6ff, power: 0.2 });
    for (const [p, q] of [[a, e], [e, f], [f, h], [h, a], [a, f]] as const) s.bar(p!, q!, 0.9, { color: 0xffffff, light: 0xffffff, power: 1.4, wash: 'even' });
  });
}

/** 普天壽二號：頂端是一層層的人字形與尖針 */
function chevron(g: Pen) {
  const wall: Look = { color: 0x8a8890, light: 0xffe0c0, power: 0.12, windows: { color: 0xffe2b4, on: 0.48, size: [4, 4.4], power: 0.65 } };
  const lit: Look = { color: 0xf0ece4, light: 0xffeed0, power: 0.7 };
  g.box([42, 190, 36], [0, 0, 0], wall);
  for (let i = 0; i < 4; i++) for (const turn of [0, 90]) g.in({ turn }, (s) => {
    const w = 19 - i * 4;
    s.extrude([[-w, 0], [w, 0], [w, 6], [0, 6 + w * 1.3], [-w, 6]], 34 - i * 7, [0, 190 + i * 11, 0], { ...lit, power: 0.4 + i * 0.14 });
  });
  g.cylinder(1.8, 0.3, 40, [0, 236, 0], { color: 0xffffff, light: 0xffffff, power: 1, wash: 'even' }, 6);
}

/** 怡安中心：整片直條紋的白色方塔 */
function slab(g: Pen) {
  g.box([54, 300, 54], [0, 0, 0], { color: 0xb8b8bc, light: 0xffe8c8, power: 0.14, windows: { color: 0xffe8c4, on: 0.42, size: [4.5, 4.4], power: 0.55 } });
  for (const turn of [0, 90, 180, 270]) g.in({ turn }, (s) => { for (let i = 0; i <= 9; i++) s.box([1.6, 300, 1.2], [-27 + i * 6, 0, 27], { color: 0xe4e2de, light: 0xfff0d8, power: 0.24, wash: 'even' }); });
  g.box([55, 7, 55], [0, 293, 0], { color: 0xffffff, light: 0xffb0c0, power: 0.75, wash: 'even' });
}

/** 川普大樓一帶：三段圓角退縮的銀色玻璃塔，頂上有尖針 */
function silver(g: Pen) {
  const wall: Look = { color: 0x7a90a8, light: 0x9cc0f0, power: 0.18, windows: { color: 0xe8f2ff, on: 0.5, size: [4.2, 4.2], power: 0.55 } };
  for (const [r, h, x] of [[29, 90, 0], [25, 170, 3], [20, 240, 6], [15, 275, 8]] as const) g.cylinder(r, r, h, [x, 0, 0], wall, 8);
  g.cylinder(1.8, 0.4, 62, [8, 275, 0], { color: 0xffffff, light: 0xe8f2ff, power: 0.9, wash: 'even' }, 6);
}

/** 白金漢噴泉：三層石盤與中央的高水柱 */
function fountain(g: Pen) {
  const stone: Look = { color: 0xd8b8a8, light: 0xffc8b0, power: 0.55, wash: 'even' };
  const water: Look = { color: 0xe8f4ff, light: 0x9ad8ff, power: 0.7 };
  for (const [r, y] of [[46, 0], [22, 5], [14, 11], [8, 17]] as const) g.lathe([[r * 0.6, 0], [r, 3], [r, 4.6], [r - 1.4, 4.6], [r - 1.6, 3.8], [0, 3.8]], [0, y, 0], stone, 28);
  g.cylinder(2.2, 0.5, 48, [0, 20, 0], water, 8);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const arc = (r0: number, r1: number, y0: number, h: number) => g.tube(Array.from({ length: 6 }, (_, k): Vec3 => {
      const t = k / 5;
      const r = r0 + (r1 - r0) * t;
      return [Math.cos(a) * r, y0 + h * 4 * t * (1 - t), Math.sin(a) * r];
    }), 0.55, water, { sides: 3 });
    arc(43, 15, 4, 17);
    if (i % 2) arc(20, 5, 9, 15);
  }
  g.lamps(Array.from({ length: 12 }, (_, i): Vec3 => [Math.cos((i / 12) * 6.283) * 30, 6, Math.sin((i / 12) * 6.283) * 30]), 0xff8ab8, 9);
}

/** 海軍碼頭：長棧橋上的展館、雙塔門樓與摩天輪 */
function navyPier(k: Kit, bearing: number) {
  const brick: Look = { color: 0xb8704a, light: 0xffb070, power: 0.42, windows: { color: 0xffdc98, on: 0.8, size: [6, 7], power: 0.8 } };
  k.at({ bearing, r: 780, y: -1 }, (g) => {
    g.box([64, 6, 230], [0, 0, 0], { color: 0x5a5450, light: 0xffc88a, power: 0.3 });
    g.extrude([[-14, 0], [14, 0], [14, 9], [0, 14], [-14, 9]], 120, [0, 6, 20], { ...brick, color: 0xd8d0c0, light: 0xffe8c8 });
    g.lathe([[17, 0], [17, 8], [15, 10], [9, 14.5], [0, 16]], [0, 6, -88 + 176], brick, 24);
    for (const x of [-30, 30]) g.string([x, 12, 112], [x, 12, -112], 20, 0xffe0a8, 3);
  });
  k.at({ bearing, r: 935, y: 4 }, (g) => {
    g.box([120, 16, 26], [0, 0, 0], brick);
    for (const x of [-30, 30]) {
      g.box([13, 34, 13], [x, 0, 10], brick);
      g.cylinder(10, 0, 11, [x, 34, 10], { color: 0x5a7a70, light: 0x9ae0c0, power: 0.4 }, 4);
    }
    g.wheel(56, [0, 14, -10], { color: 0xf4f6ff, light: 0xd0dcff, power: 0.6, wash: 'even' }, { cabins: 42, lamp: 0xa8c0ff, spokes: 24 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      g.string([Math.cos(a) * 13, 76.7 + Math.sin(a) * 13, -9], [Math.cos(a) * 52, 76.7 + Math.sin(a) * 52, -9], 6, [0xff5a78, 0xffffff, 0x5a90ff][i % 3], 3.2);
    }
  });
}

/** 市中心：黑色鋼骨方樓、石造退縮樓與玻璃樓混在一起，不少屋頂打著燈 */
function loop(k: Kit, from: number, to: number, count: number, r: Point, height: Point, clear: Point[] = []) {
  const rand = k.random;
  for (let i = 0; i < count; i++) {
    const b = from + ((to - from) * (i + 0.2 + rand() * 0.6)) / count;
    const d = r[0] + (r[1] - r[0]) * rand();
    const w = 30 + rand() * 24;
    const h = height[0] + (height[1] - height[0]) * rand() ** 1.25;
    const kind = rand();
    const m = (w / d) * 34;
    if (clear.some(([p, q]) => b + m > p && b - m < q)) continue;
    k.at({ bearing: b, r: d, y: 4, turn: (rand() - 0.5) * 8 }, (g) => {
      if (kind < 0.4) {
        g.box([w, h, w * 0.7], [0, 0, 0], { color: 0x23252e, windows: { color: 0xfff0d0, on: 0.5, size: [3.8, 4.2], power: 0.62 } });
        g.box([w * 0.7, 6, w * 0.4], [0, h, 0], { color: 0x1a1c24 });
      } else if (kind < 0.75) {
        const look: Look = { color: [0xa89880, 0x9a8c7c, 0xb0a490][i % 3]!, light: 0xffd0a0, power: 0.14, windows: { color: 0xffd8a0, on: 0.35, size: [4, 4.8], power: 0.75 } };
        const lit: Look = { color: 0xe8dcc4, light: [0xffdca8, 0xff9a60, 0xa8ffd8][i % 3]!, power: 0.65 };
        g.box([w * 1.15, h * 0.55, w * 0.9], [0, 0, 0], look);
        g.box([w * 0.72, h * 0.33, w * 0.6], [0, h * 0.55, 0], look);
        g.box([w * 0.5, h * 0.08, w * 0.44], [0, h * 0.88, 0], lit);
        g.cylinder(w * 0.32, 0, h * 0.13, [0, h * 0.96, 0], lit, 4);
      } else {
        g.cylinder(w * 0.58, w * 0.58, h, [0, 0, 0], { color: 0x44607a, windows: { color: 0xe0eeff, on: 0.5, size: [4.4, 4.4], power: 0.6 } }, kind < 0.88 ? 8 : 6);
        g.cylinder(w * 0.59, w * 0.59, 2, [0, h, 0], { color: 0xffffff, light: 0x90c0ff, power: 0.8, wash: 'even' }, kind < 0.88 ? 8 : 6);
      }
      if (h > 150) g.lamps([[0, h * 1.1, 0]], 0xff3b2a, 5, true);
    });
  }
}

export default city({
  sky: { horizon: 0x2d3c62 },
  echo: 'skyline',
  build(k) {
    k.land({ from: -115, to: 105, color: 0x272d38 });
    // 背後是一望無際的密西根湖，只有遠方的湖岸
    k.land({ from: 105, to: 245, r: 1900, color: 0x222b40 });
    k.at({ bearing: -5, r: 1080, y: 4, turn: 28, scale: 0.8 }, willis);
    k.at({ bearing: 7.5, r: 1010, y: 4, turn: 4 }, diamond);
    k.at({ bearing: 13, r: 1080, y: 4, turn: 10 }, chevron);
    k.at({ bearing: 18, r: 1130, y: 4, turn: 8, scale: 0.88 }, slab);
    k.at({ bearing: 25.5, r: 1170, y: 4, scale: 0.95 }, silver);
    k.at({ bearing: 23.5, r: 925, y: 5, scale: 0.86 }, wrigley);
    k.at({ bearing: 31.2, r: 1010, y: 4, scale: 0.9 }, marina);
    k.at({ bearing: 38, r: 1010, y: 4, turn: -14, scale: 0.82 }, hancock);
    navyPier(k, 49);
    k.at({ bearing: -17, r: 925, y: 5, scale: 1.7 }, bean);
    k.at({ bearing: -29, r: 940, y: 5, scale: 1.3 }, fountain);
    loop(k, -58, 36, 40, [1190, 1340], [90, 235], [[-8.5, -1.5], [15.5, 20.5], [23, 28]]);
    loop(k, -13, 21, 12, [1090, 1160], [80, 160], [[-9.5, -0.5], [4.6, 20.8]]);
    loop(k, -95, -34, 26, [930, 1120], [50, 150]);
    loop(k, 41, 92, 22, [1000, 1180], [60, 170], [[45, 53]]);
    k.blocks({ from: -115, to: 105, count: 70, r: [1380, 1560], height: [50, 170], windows: { on: 0.3 }, beacon: true });
    k.blocks({ from: 108, to: 243, count: 40, r: [1930, 2050], height: [14, 60], width: [30, 70] });
    k.trees({ from: -36, to: 6, count: 60, r: [884, 905], size: [9, 15], clear: [[-22, -12], [-33, -25]] });
    k.trees({ from: -112, to: 104, count: 80, r: [880, 892], size: [8, 13], clear: [[-22, -12], [-33, -25], [19, 28], [44, 54]] });
    k.quay({ from: -114, to: 104, step: 1.5 });
    // 防波堤上的燈塔
    k.at({ bearing: 66, r: 790, y: -1 }, (g) => {
      g.box([150, 5, 8], [0, 0, 0], { color: 0x6a6860 });
      g.box([14, 6, 9], [0, 5, 0], { color: 0xf0e8e0, light: 0xffd8b0, power: 0.4 });
      g.cylinder(3.4, 2.6, 13, [0, 7, 0], { color: 0xffffff, light: 0xffe8d0, power: 0.5 }, 12);
      g.cylinder(2.4, 0, 3, [0, 20, 0], { color: 0xc03828, light: 0xff6a4a, power: 0.6 }, 12);
      g.lamps([[0, 20.5, 2]], 0xff4a38, 14);
    });
  },
});
