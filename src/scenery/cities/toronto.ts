import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const mesh = (p: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));

/** 加拿大國家電視塔：三片翼牆的混凝土柱往上收細，三分之二高處是圓環主艙，再上面是小艙與天線 */
function cnTower(g: Pen) {
  const concrete: Look = { color: 0xd06060, light: 0xff1c34, power: 0.42 };
  // 三片翼：底部往外伸 33 公尺，到主艙下只剩 7 公尺
  const reach = (y: number) => 7.4 + 25 * Math.max(0, 1 - y / 335) ** 2.5;
  const n = 20;
  for (let k = 0; k < 3; k++)
    g.in({ turn: k * 120 }, (s) => {
      const pos: number[] = [];
      for (let i = 0; i < n; i++) {
        const quad = (y: number): Vec3[] => {
          const w = 3.3 - 1.1 * (y / 338);
          return [[-w - 1.6, y, 2], [-w, y, reach(y)], [w, y, reach(y)], [w + 1.6, y, 2]];
        };
        const [p, q] = [quad((i / n) * 338), quad(((i + 1) / n) * 338)];
        for (let j = 0; j < 3; j++) pos.push(...p[j]!, ...p[j + 1]!, ...q[j]!, ...q[j]!, ...p[j + 1]!, ...q[j + 1]!);
      }
      s.mesh(mesh(pos), { ...concrete, wash: 'even', power: 0.34 });
    });
  g.cylinder(8, 5.4, 338, [0, 0, 0], { ...concrete, power: 0.26, wash: 'even' }, 6);
  // 玻璃電梯井上的一條燈
  for (let k = 0; k < 3; k++) g.in({ turn: k * 120 + 60 }, (s) => {
    s.box([1.5, 330, 1], [0, 4, 6.2], { color: 0xffffff, light: 0xff6a78, power: 0.95, wash: 'even' });
  });
  const pod: Look = { color: 0xe8e8ee, light: 0xffeef0, power: 0.5, wash: 'even' };
  const glass: Look = { color: 0x5a4a40, light: 0xffc890, power: 0.75, wash: 'even' };
  const ring: Look = { color: 0xffffff, light: 0xff2a48, power: 1.2, wash: 'even' };
  // 主艙：下緣白色的甜甜圈天線罩，上面是往外張的玻璃樓層
  g.lathe([[7, 0], [11, 1.5], [17.4, 4], [19.6, 7], [19.6, 9.5], [17.6, 12]], [0, 332, 0], pod, 36);
  g.cylinder(18, 18, 1.4, [0, 344, 0], ring, 36);
  g.cylinder(17, 18.6, 4, [0, 345.4, 0], glass, 36);
  g.cylinder(19.4, 19.4, 1.3, [0, 349.4, 0], pod, 36);
  g.cylinder(18.2, 17.4, 4, [0, 350.7, 0], glass, 36);
  g.cylinder(18, 17.6, 1.4, [0, 354.7, 0], ring, 36);
  g.cylinder(16, 13.4, 4.6, [0, 356.1, 0], pod, 36);
  g.cylinder(12, 11, 4, [0, 360.7, 0], { ...pod, power: 0.34 }, 24);
  g.cylinder(7, 6, 6, [0, 364.7, 0], pod, 12);
  g.cylinder(5.6, 3.8, 78, [0, 368, 0], { ...concrete, power: 0.5, wash: 'even' }, 6);
  g.lathe([[3.8, 0], [7.4, 2.4], [7.8, 5], [6.6, 8], [3.6, 10]], [0, 444, 0], pod, 20);
  g.cylinder(7.9, 7.9, 1.2, [0, 447, 0], ring, 20);
  for (const [r0, r1, y, h] of [[2.9, 2.6, 454, 26], [2.2, 1.9, 480, 24], [1.5, 1.2, 504, 22], [0.8, 0.4, 526, 27]] as const) g.cylinder(r0, r1, h, [0, y, 0], { color: 0xffffff, light: 0xffd8dc, power: 0.85, wash: 'even' }, 8);
  g.lamps(Array.from({ length: 24 }, (_, i): Vec3 => [Math.cos((i / 24) * 6.283) * 19.8, 350, Math.sin((i / 24) * 6.283) * 19.8]), 0xff8090, 3);
  g.lamps([[0, 555, 0]], 0xff3b2a, 11, true);
}

/** 圓頂球場：圓形外牆，屋頂是一大一小兩道重疊的白色弧殼 */
function stadium(g: Pen) {
  const wall: Look = { color: 0xb8b4ac, light: 0xffe0b8, power: 0.42, windows: { color: 0xcfe4ff, on: 0.55, size: [9, 12], power: 0.5 } };
  const roof: Look = { color: 0xf0f2f6, light: 0xc8dcff, power: 0.34 };
  const drum = new THREE.CylinderGeometry(102, 104, 36, 28).translate(0, 18, 0).toNonIndexed();
  drum.computeVertexNormals();
  g.mesh(drum, wall);
  g.cylinder(105, 105, 3, [0, 34, 0], { color: 0xffffff, light: 0x5a9cff, power: 0.9, wash: 'even' }, 40);
  // 一片弧殼：正面看是圓拱，前後有厚度，邊緣有一圈白色收邊
  const vault = (half: number, rise: number, z0: number, z1: number, y: number) => {
    const n = 26;
    const pos: number[] = [];
    const arc = (i: number, z: number): Vec3 => {
      const a = (i / n) * Math.PI;
      const w = half * Math.sqrt(Math.max(0.05, 1 - (z / 118) ** 2));
      return [Math.cos(a) * w, y + Math.sin(a) ** 0.85 * rise * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (z / 112) ** 2))), z];
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const [za, zb] = [z0 + ((z1 - z0) * j) / 4, z0 + ((z1 - z0) * (j + 1)) / 4];
        pos.push(...arc(i, za), ...arc(i + 1, za), ...arc(i, zb), ...arc(i, zb), ...arc(i + 1, za), ...arc(i + 1, zb));
      }
    g.mesh(mesh(pos), roof);
    g.tube(Array.from({ length: n + 1 }, (_, i) => arc(i, z0)), 1.7, { color: 0xffffff, light: 0xe8f0ff, power: 0.85, wash: 'even' });
    // 拱面前方的牆
    const face: number[] = [];
    for (let i = 0; i < n; i++) face.push(...arc(i, z0), 0, y, z0, ...arc(i + 1, z0));
    g.mesh(mesh(face), { ...roof, color: 0xb8c0d0, power: 0.26 });
  };
  vault(98, 58, 34, -96, 36);
  vault(86, 44, 66, 34, 36);
  vault(70, 30, 92, 66, 36);
}

/** 市政廳：兩片高低不同的弧形樓面對面，中間抱著飛碟形議事廳 */
function cityHall(g: Pen) {
  const back: Look = { color: 0xc4b8a4, light: 0xffdcae, power: 0.46 };
  const front: Look = { color: 0x5a5448, windows: { color: 0xffe2b0, on: 0.7, size: [4.6, 4], power: 0.8 } };
  const curve = (r: number, from: number, to: number, h: number, cx: number) => {
    const n = 12;
    const p = (i: number, rr: number, y: number): Vec3 => {
      const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
      return [cx + Math.cos(a) * rr, y, Math.sin(a) * rr];
    };
    for (let i = 0; i < n; i++) {
      const wall = (ra: number, look: Look) => g.mesh(mesh([...p(i, ra, 6), ...p(i + 1, ra, 6), ...p(i, ra, h), ...p(i, ra, h), ...p(i + 1, ra, 6), ...p(i + 1, ra, h)]), look);
      wall(r - 9, front);
      wall(r, back);
      g.mesh(mesh([...p(i, r - 9, h), ...p(i + 1, r - 9, h), ...p(i, r, h), ...p(i, r, h), ...p(i + 1, r - 9, h), ...p(i + 1, r, h)]), { color: 0xffffff, light: 0xffe8c8, power: 0.7, wash: 'even' });
      g.bar(p(i, r + 0.4, 6), p(i, r + 0.4, h), 0.8, { ...back, power: 0.7 });
    }
    for (const e of [0, n]) g.mesh(mesh([...p(e, r - 9.5, 6), ...p(e, r + 0.5, 6), ...p(e, r - 9.5, h + 1), ...p(e, r - 9.5, h + 1), ...p(e, r + 0.5, 6), ...p(e, r + 0.5, h + 1)]), { ...back, power: 0.7 });
  };
  g.box([118, 6, 78], [0, 0, 0], { color: 0xb0a898, light: 0xffdcb0, power: 0.4, windows: { color: 0xffe0a8, on: 0.7, size: [6, 6] } });
  curve(44, 146, 262, 79, -2);
  curve(47, -84, 38, 101, 2);
  g.cylinder(7, 5, 8, [0, 6, 6], back, 12);
  g.lathe([[5, 0], [20, 5], [23, 8], [21, 10.5], [12, 14.5], [0, 16]], [0, 12, 6], { color: 0xffffff, light: 0xf0f4ff, power: 0.62, wash: 'even' }, 32);
  for (const x of [-38, -19, 0, 19, 38]) g.tube([[x - 8, 1, 60], [x, 13, 60], [x + 8, 1, 60]], 0.7, { color: 0xffffff, light: 0x7ab0ff, power: 1, wash: 'even' }, { smooth: true });
}

/** 皇家約克飯店：石造老飯店，綠色銅皮的陡斜屋頂 */
function chateau(g: Pen) {
  const wall: Look = { color: 0xb8a890, light: 0xffcf98, power: 0.36, windows: { color: 0xffdca0, on: 0.5, size: [4.4, 5], power: 0.75 } };
  const copper: Look = { color: 0x6fae98, light: 0x8af0cc, power: 0.45 };
  g.box([112, 44, 40], [0, 0, 0], wall);
  g.box([82, 30, 36], [0, 44, 0], wall);
  g.box([48, 32, 32], [0, 74, 0], wall);
  g.in({ at: [0, 106, 0], scale: [1.5, 1, 1] }, (s) => s.cylinder(23, 11, 20, [0, 0, 0], copper, 4));
  g.box([22, 2, 9], [0, 126, 0], copper);
  for (const x of [-33, 33]) g.cylinder(13, 0, 15, [x, 74, 0], copper, 4);
  for (const x of [-48, 48]) g.cylinder(12, 0, 12, [x, 44, 0], copper, 4);
}

/** 金融區的五棟名樓 */
function banks(k: Kit) {
  // 白色大理石的最高樓，頂端有天線
  k.at({ bearing: 15, r: 1120, y: 4, turn: 8 }, (g) => {
    g.box([52, 258, 52], [0, 0, 0], { color: 0xd8dade, light: 0xe8f0ff, power: 0.12, windows: { color: 0xfff0d8, on: 0.45, size: [4.6, 4.4], power: 0.6 } });
    g.box([53, 9, 53], [0, 249, 0], { color: 0xffffff, light: 0x6aa0ff, power: 1, wash: 'even' });
    for (const x of [-9, 9]) g.cylinder(1.4, 0.4, 52, [x, 258, 0], { color: 0xffffff, light: 0xffffff, power: 0.8, wash: 'even' }, 6);
  });
  // 紅色花崗岩、屋頂缺一角的樓
  k.at({ bearing: 20, r: 1070, y: 4, turn: -10 }, (g) => {
    const red: Look = { color: 0x9a4038, light: 0xff7050, power: 0.26, windows: { color: 0xffd8a8, on: 0.45, size: [4.4, 4.4], power: 0.7 } };
    g.box([38, 236, 44], [-7, 0, 0], red);
    g.box([24, 206, 44], [22, 0, 0], red);
    for (let i = 0; i < 4; i++) g.box([6, 7, 45], [15 + i * 5.6, 229 - i * 7.4, 0], { color: 0xb85040, light: 0xff8a60, power: 0.5, wash: 'even' });
    g.box([39, 2, 45], [-7, 236, 0], { color: 0xffffff, light: 0xff8060, power: 0.9, wash: 'even' });
  });
  // 兩座黑色的極簡方樓
  for (const [b, r, h] of [[11, 1050, 186], [24.6, 1120, 206]] as const) k.at({ bearing: b, r, y: 4, turn: 6 }, (g) => g.box([48, h, 34], [0, 0, 0], { color: 0x14161e, windows: { color: 0xfff0d0, on: 0.62, size: [3.8, 4], power: 0.7 } }));
  // 玻璃是金色的雙樓
  k.at({ bearing: 28.6, r: 1050, y: 4 }, (g) => {
    for (const [x, h] of [[-19, 138], [21, 106]] as const) {
      g.cylinder(25, 25, h, [x, 0, 0], { color: 0xd8a040, light: 0xffb840, power: 0.36, wash: 'even', windows: { color: 0xffe0a0, on: 0.5, size: [4, 4.4], power: 0.6 } }, 8);
      g.cylinder(25.6, 25.6, 1.6, [x, h, 0], { color: 0xffffff, light: 0xffd070, power: 1, wash: 'even' }, 8);
    }
  });
}

/** 湖濱公寓：淺色陽臺一層層的玻璃高樓 */
function condos(k: Kit, from: number, to: number, count: number, r: Point, height: Point, clear: Point[] = []) {
  const rand = k.random;
  for (let i = 0; i < count; i++) {
    const b = from + ((to - from) * (i + 0.2 + rand() * 0.6)) / count;
    const d = r[0] + (r[1] - r[0]) * rand();
    if (clear.some(([p, q]) => b + 1.4 > p && b - 1.4 < q)) continue;
    const [w, h] = [22 + rand() * 14, height[0] + (height[1] - height[0]) * rand()];
    const glass: Look = { color: [0x4a7088, 0x587890, 0x6a7a88][i % 3]!, light: 0x80b8e0, power: 0.08, windows: { color: i % 2 ? 0xffe4b8 : 0xe0f0ff, on: 0.42, size: [3.8, 3.8], power: 0.72 } };
    k.at({ bearing: b, r: d, y: 4, turn: (rand() - 0.5) * 20 }, (g) => {
      if (i % 4 === 1) {
        const c = new THREE.CylinderGeometry(w * 0.6, w * 0.6, h, 14).translate(0, h / 2, 0).toNonIndexed();
        c.computeVertexNormals();
        g.mesh(c, glass);
      } else g.box([w, h, w * 0.8], [0, 0, 0], glass);
      for (let y = 11; y < h; y += 11) g.box([w * 1.1, 0.9, w * 0.5], [0, y, w * 0.2], { color: 0xd8dce4, light: 0xffe8d0, power: 0.16, wash: 'even' });
      g.box([w * 0.6, 7, w * 0.5], [0, h, 0], { color: 0xe8ecf4, light: [0x6ab0ff, 0xffffff, 0x9a70ff, 0xffd090][i % 4]!, power: 0.7, wash: 'even' });
      if (h > 130) g.lamps([[0, h + 11, 0]], 0xff3b2a, 5, true);
    });
  }
}

/** 多倫多群島：湖面上低矮的長島，滿是樹，有座小燈塔 */
function islands(k: Kit) {
  for (const [bearing, r, w] of [[-40, 770, 190], [-57, 740, 170], [38, 790, 170], [58, 760, 210]] as const) {
    k.at({ bearing, r, y: -2 }, (g) => {
      g.in({ scale: [w / 100, 1, 0.34] }, (s) => s.cylinder(100, 92, 5, [0, 0, 0], { color: 0x26382e }, 24));
      g.string([-w * 0.8, 6, 30], [w * 0.8, 6, 30], 15, 0xffc27a, 3.4);
    });
    k.trees({ from: bearing - (w / r) * 48, to: bearing + (w / r) * 48, count: Math.round(w / 5), r: [r - 14, r + 16], y: 2, size: [11, 18], color: 0x24443a });
  }
  k.at({ bearing: -47, r: 752, y: 2 }, (g) => {
    g.cylinder(3.6, 2.4, 15, [0, 0, 0], { color: 0xd8ccb8, light: 0xffe0b0, power: 0.55 }, 6);
    g.cylinder(2.6, 0, 3.4, [0, 17, 0], { color: 0xc03a30, light: 0xff6a50, power: 0.6 }, 6);
    g.lamps([[0, 16.4, 2]], 0xfff0b8, 12);
  });
}

export default city({
  sky: { horizon: 0x2a3e6c },
  echo: 'skyline',
  build(k) {
    k.land({ from: -110, to: 110, color: 0x28303c });
    k.land({ from: 110, to: 250, color: 0x22332e });
    k.at({ bearing: 1, r: 1030, y: 4, turn: 20, scale: 0.755 }, (g) => g.in({ scale: [1.28, 1, 1.28] }, cnTower));
    k.at({ bearing: -10, r: 1010, y: 4, turn: 6, scale: 0.86 }, stadium);
    banks(k);
    k.at({ bearing: 21, r: 925, y: 4, scale: 0.92 }, chateau);
    k.at({ bearing: 39, r: 1000, y: 4, scale: 1.6 }, cityHall);
    islands(k);
    condos(k, -56, -17, 26, [930, 1150], [70, 165]);
    condos(k, -18, 8, 16, [1150, 1280], [80, 170], [[-1, 3]]);
    condos(k, 4, 14, 5, [925, 975], [50, 84]);
    condos(k, 30, 62, 18, [1130, 1300], [80, 190], [[33.5, 44.5]]);
    condos(k, 33.5, 44.5, 7, [1180, 1300], [50, 84]);
    condos(k, 47, 70, 12, [930, 1080], [60, 150]);
    k.blocks({ from: -62, to: 66, count: 60, r: [1310, 1480], height: [60, 190], windows: { color: 0xffe4c0, on: 0.35 }, beacon: true, clear: [[0, 2], [34, 44]] });
    k.blocks({ from: -110, to: -56, count: 34, height: [16, 80], colors: [0x7a5a4c, 0x5a5a68, 0x8a7060] });
    k.blocks({ from: 68, to: 110, count: 26, height: [16, 80], colors: [0x7a5a4c, 0x5a5a68, 0x8a7060] });
    k.blocks({ from: 110, to: 250, count: 26, height: [8, 18], width: [14, 24], roof: 'gable', colors: [0x8a8478, 0x6a7078] });
    k.trees({ from: -108, to: 108, count: 70, r: [882, 895] });
    k.trees({ from: 110, to: 250, count: 220, size: [12, 24], color: 0x203c32 });
    k.quay({ from: -108, to: 108, step: 1.6 });
    k.quay({ from: 112, to: 248, step: 5 });
  },
});
