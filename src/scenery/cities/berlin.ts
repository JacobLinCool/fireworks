import * as THREE from 'three';
import { city, type Look, type Pen, type Point, type Vec3 } from '../kit';

const SAND: Look = { color: 0xe2c690, light: 0xffc262, power: 0.5 };
const SANDLIT: Look = { color: 0xf0d8a4, light: 0xffcc70, power: 0.72 };
const SANDDIM: Look = { color: 0xd8bc84, light: 0xffc060, power: 0.32, wash: 'even' };
const COPPER: Look = { color: 0x8fc4a4, light: 0xd8ffd0, power: 0.42 };
const GOLD: Look = { color: 0xffd060, light: 0xffc850, power: 1, wash: 'even' };
const FOUR = [0, 90, 180, 270];

const panel = (g: Pen, w: number, h: number, at: Vec3, look: Look) => g.mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), look, at);
const oval = (g: Pen, size: Vec3, at: Vec3, look: Look, tilt = 0, lean = 0) => g.in({ at, scale: size, lean, tilt }, (s) => s.ball(1, [0, 0, 0], look, 8));

/** 有凹槽的多立克柱：柱身往上收細，上面是圓盤與方板 */
function doric(g: Pen, r: number, h: number, at: Vec3) {
  const n = 40;
  const ring = Array.from({ length: n }, (_, i): Point => { const a = (i / n) * Math.PI * 2; const k = i % 2 ? 0.92 : 1; return [Math.cos(a) * k, Math.sin(a) * k]; });
  const pos: number[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % n]!];
    const [p, q] = [r, r * 0.83];
    pos.push(a[0] * p, 0, a[1] * p, a[0] * q, h, a[1] * q, b[0] * p, 0, b[1] * p, b[0] * p, 0, b[1] * p, a[0] * q, h, a[1] * q, b[0] * q, h, b[1] * q);
  }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), SANDLIT, at);
  g.cylinder(r * 1.12, r * 1.05, 0.35, at, SAND, 16);
  g.cylinder(r * 0.86, r * 1.12, 0.5, [at[0], at[1] + h, at[2]], SAND, 16);
  g.box([r * 2.5, 0.45, r * 2.5], [at[0], at[1] + h + 0.5, at[2]], SAND);
}

/** 一匹向前奔的馬，頭朝 z */
function horse(g: Pen, raise: number) {
  oval(g, [0.55, 0.62, 1.35], [0, 2.1, 0], COPPER);
  g.bar([0, 2.3, 1], [0, 3.6, 1.75], 0.36, COPPER, 6);
  oval(g, [0.24, 0.3, 0.62], [0, 3.65, 2], COPPER, 0, 35);
  g.bar([0, 2.3, 0.75], [0, 3.95, 1.45], 0.18, COPPER, 4); // 鬃毛
  g.bar([-0.3, 1.9, 1], [-0.34, 1.5 + raise, 1.8], 0.17, COPPER, 5);
  g.bar([-0.34, 1.5 + raise, 1.8], [-0.34, 0.7 + raise, 1.6], 0.13, COPPER, 5);
  g.bar([0.3, 1.9, 0.9], [0.32, 0, 1.15], 0.16, COPPER, 5);
  for (const x of [-0.3, 0.3]) {
    g.bar([x, 1.9, -0.9], [x, 1, -1.35], 0.2, COPPER, 5);
    g.bar([x, 1, -1.35], [x, 0, -1.1], 0.14, COPPER, 5);
  }
  g.tube([[0, 2.4, -1.25], [0, 2.1, -1.8], [0, 1.1, -1.9]], 0.15, COPPER);
}

/** 四馬戰車與手持橡葉環權杖的勝利女神 */
function quadriga(g: Pen) {
  for (const [x, turn, raise] of [[-4, -26, 0.7], [-1.35, -8, 0.4], [1.35, 8, 0.7], [4, 26, 0.4]] as const) g.in({ at: [x, 0, 2], turn, scale: 1.12 }, (s) => horse(s, raise));
  for (const x of [-1.25, 1.25]) g.in({ at: [x, 1.05, -1.6], tilt: 90 }, (s) => s.cylinder(1.05, 1.05, 0.2, [0, -0.1, 0], COPPER, 12));
  g.box([2, 1.4, 1.6], [0, 1, -1.8], COPPER);
  g.lathe([[0.75, 0], [0.5, 1.4], [0.36, 2.2], [0.5, 2.9], [0.2, 3.3]], [0, 2, -1.7], COPPER, 10);
  g.ball(0.36, [0, 5.6, -1.7], COPPER, 8);
  for (const s of [-1, 1]) g.extrude([[0, 0], [s * 1.5, 1.6], [s * 1.1, -0.6], [s * 0.4, -1.6]], 0.16, [s * 0.2, 4.6, -2.1], COPPER);
  // 權杖、花環與展翅的鷹
  g.bar([0.35, 4.6, -1.2], [0.35, 7.2, -1], 0.1, COPPER, 4);
  const ring = Array.from({ length: 12 }, (_, i): Vec3 => [0.35 + Math.cos((i / 6) * Math.PI) * 0.7, 7.9 + Math.sin((i / 6) * Math.PI) * 0.7, -1]);
  g.tube(ring, 0.17, COPPER, { closed: true });
  g.box([0.4, 0.8, 0.12], [0.35, 7.5, -1], COPPER);
  g.extrude([[0, 0], [0.35, 0.3], [1.25, 1.2], [0.5, 1], [0.2, 1.3], [0, 1.6], [-0.2, 1.3], [-0.5, 1], [-1.25, 1.2], [-0.35, 0.3]], 0.2, [0.35, 8.6, -1], COPPER);
}

/** 布蘭登堡門：前後各六根柱子，柱間有五條通道，兩側是低矮的柱廊 */
function gate(g: Pen) {
  const xs = [-26, -16.6, -6.6, 6.6, 16.6, 26].map((x) => x * 0.94);
  g.box([58, 0.5, 14], [0, 0, 0], SAND);
  for (const x of xs) {
    for (const z of [-5.6, 5.6]) doric(g, 1.5, 13, [x, 0.5, z]);
    // 前後柱之間的隔牆，內側有浮雕板，被燈打得最亮
    g.box([1.5, 14, 9], [x, 0.5, 0], { ...SANDLIT, power: 0.6 });
    for (const s of [-1, 1]) for (const y of [3, 9.4]) g.box([0.15, y > 5 ? 2.4 : 3.6, 3.2], [x + s * 0.82, y, 2.2], SANDDIM);
  }
  g.box([52.6, 0.6, 9], [0, 14.2, 0], { ...SANDLIT, power: 0.6, wash: 'even' });
  g.box([54, 1.7, 14], [0, 14.6, 0], SAND);
  g.box([54, 1.9, 13.6], [0, 16.4, 0], { ...SANDDIM, power: 0.34 });
  // 三槽板與浮雕間板交錯
  for (let i = 0; i < 25; i++)
    for (const s of [-1, 1]) {
      const x = -26.2 + i * 2.183;
      for (const d of [-0.32, 0, 0.32]) g.box([0.2, 1.75, 0.3], [x + d, 16.4, s * 6.9], SANDLIT);
      if (i < 24) oval(g, [0.45, 0.5, 0.12], [x + 1.09, 17.3, s * 6.85], SAND);
    }
  g.box([57.4, 0.75, 17], [0, 18.3, 0], SANDLIT);
  g.box([56.4, 0.4, 16], [0, 19.05, 0], SAND);
  // 屋頂的平台：兩側往中央一階階升高
  g.box([53, 2.7, 11], [0, 19.4, 0], SANDDIM);
  g.box([54, 0.5, 12], [0, 22, 0], SANDLIT);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.box([13 - i * 3, 0.42, 0.9], [s * (14.6 - i * 1.5), 19.4 + i * 0.5, 6.4], { ...SAND, power: 0.38 });
  g.box([16, 4.1, 12.4], [0, 19.4, 0], SAND);
  g.box([14, 2.3, 0.3], [0, 20.2, 6.3], SANDDIM);
  for (let i = 0; i < 11; i++) g.lathe([[0.3, 0], [0.34, 0.9], [0.16, 1.5], [0.2, 1.9]], [-6 + i * 1.2 + (i % 2) * 0.2, 20.3, 6.5], SANDLIT, 5);
  g.box([17, 0.5, 13.4], [0, 23.4, 0], SANDLIT);
  g.box([13, 0.7, 9], [0, 23.9, 0], SAND);
  g.in({ at: [0, 24.6, 0.4], scale: 1.36 }, quadriga);
  // 兩側的門屋
  for (const s of [-1, 1])
    g.in({ at: [s * 37.4, 0, 3] }, (w) => {
      w.box([14, 7.4, 15], [0, 0, -4], { ...SAND, power: 0.4 });
      for (let i = 0; i < 6; i++) {
        w.cylinder(0.62, 0.52, 7, [-6.6 + i * 2.64, 0.4, 5.6], SANDLIT, 10);
        w.box([1.5, 0.4, 1.5], [-6.6 + i * 2.64, 7.2, 5.6], SAND);
      }
      w.box([15.6, 1.8, 19], [0, 7.6, -3], SAND);
      w.box([16.6, 0.5, 20], [0, 9.4, -3], SANDLIT);
      // 朝廣場的一面是希臘神殿式的三角山牆
      w.extrude([[-8.2, 0], [8.2, 0], [0, 3.3]], 19, [0, 9.9, -3], SANDDIM);
      for (const d of [-1, 1]) w.bar([d * 8.2, 10, 6.6], [0, 13.3, 6.6], 0.3, SANDLIT);
      panel(w, 2.6, 4.4, [0, 0.6, 3.6], { color: 0x5a4020, light: 0xffb850, power: 0.5, wash: 'even' });
    });
}

/** 電視塔：細長混凝土塔身、貼滿菱形鋼片的球，上面是紅白相間的天線 */
function tvTower(g: Pen) {
  const c: Look = { color: 0xb8c0cc, light: 0xc8d8f8, power: 0.42 };
  g.lathe([[16, 0], [10, 16], [7.4, 50], [6.2, 110], [5.4, 160], [4.8, 204]], [0, 0, 0], c, 16);
  g.lathe([[30, 0], [26, 9], [14, 12]], [0, 0, 0], { color: 0x8a94a4, windows: { on: 0.8 } }, 8);
  // 每塊鋼片各自反光，所以用平面的法線
  const ball = new THREE.IcosahedronGeometry(17, 4);
  ball.computeVertexNormals();
  g.mesh(ball, { color: 0xc8d4e4, light: 0xc0d6ff, power: 0.5 }, [0, 217, 0]);
  g.lathe([[17.4, 0], [17.7, 2.2], [17.4, 4.4]], [0, 212, 0], { color: 0x8a6a40, light: 0xffc878, power: 0.95, wash: 'even' }, 28);
  g.lathe([[16.6, 0], [16.8, 1.2]], [0, 221, 0], { color: 0x8a6a40, light: 0xffc878, power: 0.7, wash: 'even' }, 28);
  for (const [y, r, h] of [[233, 5, 5], [240, 4.2, 4], [246, 3.8, 3]] as const) g.cylinder(r, r, h, [0, y, 0], c, 12);
  for (let i = 0; i < 9; i++) g.cylinder(2.7 - i * 0.27, 2.45 - i * 0.27, 12.6, [0, 249 + i * 12.6, 0], i % 2 ? { color: 0xeef0f4, light: 0xffffff, power: 0.5, wash: 'even' } : { color: 0xd03a30, light: 0xff5a48, power: 0.6, wash: 'even' }, 8);
  g.lamps([[0, 364, 0], [0, 310, 0], [0, 252, 0]], 0xff3b2a, 7, true);
  g.lamps(Array.from({ length: 12 }, (_, i): Vec3 => [Math.sin((i / 6) * Math.PI) * 6, 206, Math.cos((i / 6) * Math.PI) * 6]), 0xff5040, 2.4);
}

/** 國會大廈：四座角塔、中央六柱門廊，後面是發亮的玻璃圓頂 */
function reichstag(g: Pen) {
  const wall: Look = { color: 0xb8a88c, light: 0xffd896, power: 0.4 };
  const bright: Look = { color: 0xd6c6a6, light: 0xffe0a4, power: 0.6 };
  const win: Look = { color: 0x2c2a2a, light: 0xffb868, power: 0.16, wash: 'even' };
  g.box([134, 5, 88], [0, 0, -34], { ...wall, power: 0.3 });
  g.box([126, 18, 80], [0, 5, -34], wall);
  g.box([129, 1.6, 83], [0, 23, -34], bright);
  g.box([126, 3, 80], [0, 24.6, -34], wall);
  for (let i = 0; i < 36; i++) if (Math.abs(i - 17.5) > 5) g.box([0.8, 2, 0.8], [-61 + i * 3.486, 27.6, 5.4], bright);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * (21 + i * 5.3);
      g.box([1.1, 16.6, 1.2], [x - s * 2.65, 6, 6.6], bright);
      panel(g, 2.6, 6, [x, 6.4, 6.3], win);
      panel(g, 2.3, 3.6, [x, 16, 6.3], win);
      g.dome(1.3, [x, 12.4, 6.2], win, 1.3, 8);
    }
    // 前後角塔
    for (const z of [0, -68])
      g.in({ at: [s * 57, 0, z] }, (t) => {
        t.box([17, 28, 17], [0, 0, 0], wall);
        for (const x of [-7.6, -3.2, 3.2, 7.6]) t.cylinder(0.75, 0.65, 15, [x, 7, 9.1], bright, 8);
        panel(t, 4.2, 6.6, [0, 7, 8.8], win);
        t.dome(2.1, [0, 17.4, 8.4], win, 2.1, 10);
        panel(t, 4.2, 2.8, [0, 14.8, 8.8], win);
        t.box([18.4, 1.4, 18.4], [0, 28, 0], bright);
        t.box([14, 10, 14], [0, 29.4, 0], wall);
        for (const turn of FOUR) t.in({ turn }, (u) => [-3.6, 0, 3.6].forEach((x) => panel(u, 1.8, 6, [x, 31, 7.2], win)));
        for (const x of [-6.6, -1.8, 1.8, 6.6]) t.box([0.9, 10, 1], [x, 29.4, 7.2], bright);
        t.box([15.6, 1.4, 15.6], [0, 39.4, 0], bright);
        for (const x of [-7, 7]) for (const zz of [-7, 7]) t.cylinder(1, 0.3, 4.4, [x, 40.8, zz], bright, 5);
        t.bar([0, 40, 0], [0, 56, 0], 0.22, bright, 4);
        // 角塔上的國旗
        if (!z) [0xffc820, 0xd02020, 0x181818].forEach((c, i) => t.box([8, 1.7, 0.2], [4.2, 50.4 + i * 1.7, 0], { color: c, light: c, power: 0.45, wash: 'even' }));
      });
  }
  // 中央門廊
  g.box([32, 24, 10], [0, 4, 7], wall);
  for (let i = 0; i < 6; i++) g.cylinder(1.25, 1.05, 16, [-11.5 + i * 4.6, 5.4, 14.6], bright, 12);
  for (let i = 0; i < 5; i++) panel(g, 2.6, 13, [-9.2 + i * 4.6, 5.4, 12.1], { ...win, color: 0x6a5030, power: 0.6 });
  g.box([31, 3.4, 7], [0, 21.6, 12.6], bright);
  g.extrude([[-16.4, 0], [16.4, 0], [0, 7.4]], 6.4, [0, 25, 12.6], wall);
  g.extrude([[-12.6, 0.8], [12.6, 0.8], [0, 6.2]], 0.4, [0, 25, 16], { ...SANDDIM, power: 0.2 });
  for (const s of [-1, 1]) {
    g.bar([s * 16.8, 25, 15], [0, 32.7, 15], 0.6, bright);
    g.box([5, 9, 6], [s * 16.6, 28, 3], wall);
    g.lathe([[2.2, 0], [1.4, 2], [1.8, 4], [0.5, 6]], [s * 16.6, 37, 3], bright, 6);
  }
  for (let i = 0; i < 6; i++) g.box([34 - i * 1.4, 0.9, 13 - i * 1.6], [0, i * 0.9, 15], { ...bright, power: 0.34 });
  // 玻璃圓頂：肋骨、水平環、螺旋步道，中心的鏡面錐在發光
  const R = 19.5;
  const at = (a: number, t: number): Vec3 => [Math.cos(a) * R * Math.cos(t * 1.53) ** 0.7, 31 + 23 * Math.sin(t * (Math.PI / 2)), -34 + Math.sin(a) * R * Math.cos(t * 1.53) ** 0.7];
  const steel: Look = { color: 0xdde8f0, light: 0xd8ecff, power: 0.72, wash: 'even' };
  g.cylinder(21, 21, 4, [0, 27.6, -34], bright, 28);
  g.lathe(Array.from({ length: 9 }, (_, i): Point => { const p = at(0, i / 8); return [p[0] * 0.95, p[1] - 31]; }), [0, 31, -34], { color: 0x4a6478, light: 0xa8d0f0, power: 0.26, wash: 'even' }, 24);
  for (let i = 0; i < 24; i++) for (let j = 0; j < 6; j++) g.bar(at((i / 12) * Math.PI, j / 6), at((i / 12) * Math.PI, (j + 1) / 6), 0.22, steel, 3);
  for (let j = 0; j <= 6; j++) g.tube(Array.from({ length: 24 }, (_, i) => at((i / 12) * Math.PI, j / 6)), 0.2, steel, { closed: true, sides: 3 });
  g.tube(Array.from({ length: 40 }, (_, i) => at((i / 40) * Math.PI * 5, (i / 40) * 0.82)), 0.42, { color: 0xffe8c0, light: 0xffdca0, power: 1, wash: 'even' }, { sides: 3 });
  g.lamps([[0, 40, -14], [-8, 37, -16], [8, 37, -16]], 0xe8f4ff, 5);
}

/** 柏林大教堂：銅綠大圓頂，四角有小圓頂塔 */
function dom(g: Pen) {
  const wall: Look = { color: 0xb09c80, light: 0xffd298, power: 0.42 };
  const bright: Look = { color: 0xd2c0a0, light: 0xffe0ac, power: 0.6 };
  const green: Look = { color: 0x5f9a88, light: 0x9fe0c4, power: 0.42 };
  const rib: Look = { color: 0x8cc4ae, light: 0xc0f4dc, power: 0.6 };
  const hole: Look = { color: 0x2c2620, light: 0xffb868, power: 0.3, wash: 'even' };
  g.box([84, 31, 60], [0, 0, -28], wall);
  g.box([87, 1.6, 63], [0, 20, -28], bright);
  g.box([87, 1.8, 63], [0, 30.5, -28], bright);
  for (let i = 0; i < 12; i++) if (i < 4 || i > 7) {
    const x = -39 + i * 7.1;
    g.cylinder(0.95, 0.85, 17, [x, 2, 3.1], bright, 8);
    panel(g, 2.6, 6, [x + 3.4, 4, 2.3], hole);
    panel(g, 2.4, 4.4, [x + 3.4, 23, 2.3], hole);
    if (i % 2) g.extrude([[-3, 0], [3, 0], [0, 1.8]], 1, [x + 3.4, 11, 2.8], bright);
  }
  // 中央凱旋門式的大拱
  g.arcade(26, 34, 8, 1, [0, 0, 4], wall, { open: 0.62, rise: 0.82 });
  panel(g, 17, 26, [0, 0, 3], { color: 0x7a5a38, light: 0xffc070, power: 0.75, wash: 'even' });
  for (const x of [-11.4, 11.4]) for (const dx of [-1.2, 1.2]) g.cylinder(0.9, 0.8, 24, [x + dx, 1, 8.8], bright, 8);
  g.box([28, 1.6, 10], [0, 34, 4], bright);
  g.lathe([[2.4, 0], [1.2, 2], [1.6, 5], [0.5, 7.4]], [0, 35.6, 6], { color: 0x8fc4a4, light: 0xd8ffd0, power: 0.5 }, 6);
  const cupola = (s: Pen, r: number, y: number) => {
    s.cylinder(r * 1.12, r * 1.12, 2, [0, y, 0], bright, 8);
    s.cylinder(r, r * 0.95, r * 1.7, [0, y + 2, 0], wall, 8);
    for (let i = 0; i < 8; i++)
      s.in({ turn: i * 45 }, (t) => {
        panel(t, r * 0.44, r * 1.15, [0, y + 2.6, r * 0.95], hole);
        t.in({ turn: 22.5 }, (u) => u.cylinder(r * 0.12, r * 0.1, r * 1.7, [0, y + 2, r * 1.02], bright, 6));
      });
    const top = y + 2 + r * 1.7;
    s.cylinder(r * 1.16, r * 1.16, 1.2, [0, top, 0], bright, 16);
    s.dome(r * 1.02, [0, top + 1.2, 0], green, r * 1.1, 16);
    s.cylinder(r * 0.2, r * 0.14, r * 0.5, [0, top + r * 1.05 + 1.2, 0], rib, 6);
    s.ball(r * 0.15, [0, top + r * 1.7 + 1.2, 0], GOLD, 6);
    s.box([r * 0.06, r * 0.5, r * 0.06], [0, top + r * 1.7 + 1.2, 0], GOLD);
  };
  for (const [x, z] of [[-33.5, -8], [33.5, -8], [-33.5, -50], [33.5, -50]] as const) g.in({ at: [x, 0, z] }, (s) => cupola(s, 7.4, 32));
  g.in({ at: [0, 0, -26] }, (s) => {
    s.cylinder(19, 18.4, 21, [0, 32, 0], wall, 16);
    s.cylinder(20, 20, 1.4, [0, 38, 0], bright, 24);
    for (let i = 0; i < 16; i++)
      s.in({ turn: i * 22.5 }, (t) => {
        panel(t, 3.2, 9.5, [0, 41, 18.8], hole);
        t.in({ turn: 11.25 }, (u) => u.cylinder(0.95, 0.85, 13, [0, 39.4, 19.4], bright, 6));
      });
    s.cylinder(20.6, 20.6, 1.8, [0, 52.6, 0], bright, 24);
    const shape: Point[] = [[19, 0], [19.2, 4], [17.8, 10], [14.6, 16.4], [9.6, 21.4], [4, 24]];
    s.lathe(shape, [0, 54.4, 0], green, 24);
    for (let i = 0; i < 16; i++) s.in({ turn: i * 22.5 + 11.25 }, (t) => t.tube(shape.map(([r, y]): Vec3 => [0, 54.4 + y, r + 0.1]), 0.42, rib, { sides: 3 }));
    for (let i = 0; i < 8; i++) s.in({ turn: i * 45 }, (t) => t.extrude([[-1.6, 0], [1.6, 0], [1.6, 2.6], [0, 4.6], [-1.6, 2.6]], 1.6, [0, 57, 18.8], rib));
    s.cylinder(4.4, 4, 6.4, [0, 78, 0], bright, 8);
    s.lathe([[5, 0], [3.4, 2.6], [1.6, 4], [1.3, 8], [0.4, 13]], [0, 84.4, 0], green, 10);
    s.ball(1.1, [0, 98, 0], GOLD, 8);
    s.box([0.5, 6.4, 0.5], [0, 98.6, 0], GOLD);
    s.box([3.2, 0.5, 0.5], [0, 102.6, 0], GOLD);
  });
}

/** 勝利紀念柱：三段圓柱與頂上的金色女神 */
function victory(g: Pen) {
  const red: Look = { color: 0xa87862, light: 0xffc890, power: 0.45 };
  g.box([20, 7, 20], [0, 0, 0], red);
  g.cylinder(9, 9, 1, [0, 7, 0], SANDLIT, 20);
  for (let i = 0; i < 16; i++) g.cylinder(0.55, 0.5, 7, [Math.sin((i / 8) * Math.PI) * 8, 8, Math.cos((i / 8) * Math.PI) * 8], SANDLIT, 6);
  g.cylinder(9, 9, 1.4, [0, 15, 0], SANDLIT, 20);
  for (let i = 0; i < 4; i++) {
    g.cylinder(3.7 - i * 0.22, 3.5 - i * 0.22, 9, [0, 16.4 + i * 9.4, 0], red, 16);
    g.cylinder(4 - i * 0.2, 4 - i * 0.2, 0.7, [0, 25 + i * 9.4, 0], GOLD, 16);
  }
  g.box([7, 1, 7], [0, 54, 0], SANDLIT);
  g.lathe([[1.7, 0], [1.1, 3], [0.8, 4.6], [1, 6], [0.4, 6.8]], [0, 55, 0], GOLD, 8);
  g.ball(0.6, [0, 62.4, 0], GOLD, 6);
  for (const s of [-1, 1]) g.extrude([[0, 0], [s * 3, 3.6], [s * 2.6, 0.6], [s * 0.6, -2]], 0.3, [s * 0.4, 59.6, -0.6], GOLD);
  g.bar([-0.8, 60.6, 0], [-2.2, 63.4, 0.6], 0.25, GOLD);
}

/** 奧伯鮑姆橋：紅磚拱橋，中央一對城堡般的尖塔 */
function oberbaum(g: Pen) {
  const brick: Look = { color: 0xa04c36, light: 0xff9a5c, power: 0.42 };
  g.arcade(230, 15, 22, 7, [0, 0, 0], brick, { open: 0.8, rise: 0.8 });
  g.box([232, 1.4, 24], [0, 15, 0], SAND);
  g.arcade(230, 11, 7, 32, [0, 16.4, -6], brick, { open: 0.66, rise: 0.8, pointed: true });
  g.box([232, 1.2, 9], [0, 27.4, -6], SAND);
  g.string([-112, 30, -1], [112, 30, -1], 26, 0xffd090, 2);
  for (const x of [-15, 15]) {
    g.box([9, 38, 9], [x, 0, 9], brick);
    for (const turn of FOUR) g.in({ at: [x, 0, 9], turn }, (s) => { for (const y of [22, 31]) panel(s, 2.4, 4.4, [0, y, 4.7], { color: 0x4a3020, light: 0xffc070, power: 0.6, wash: 'even' }); });
    g.box([10.6, 1.6, 10.6], [x, 38, 9], SAND);
    g.cylinder(5.4, 0, 13, [x, 39.6, 9], { color: 0x5a6a72, light: 0xffc8a0, power: 0.3 }, 4);
    for (const dx of [-4.6, 4.6]) for (const dz of [-4.6, 4.6]) g.cylinder(0.9, 0.1, 5, [x + dx, 39.6, 9 + dz], brick, 5);
  }
  // 高架橋上經過的黃色電車
  g.box([64, 4.4, 5.6], [62, 29, -6], { color: 0xf0c030, light: 0xffd860, power: 0.5, windows: { color: 0xfff0d0, on: 0.95, size: [3.4, 4.4], power: 0.9 } });
}

export default city({
  sky: { horizon: 0x283a6a },
  echo: 'skyline',
  build(k) {
    // 右邊讓出施普雷河，紅磚橋跨在上面
    k.land({ from: 66.5, to: 407.5, color: 0x2a2f3c });
    k.land({ from: 47.5, to: 66.5, r: 985, color: 0x2a2f3c });
    k.at({ bearing: 0, r: 985, y: 6, turn: -9, scale: 4.6 }, gate);
    k.at({ bearing: 18.8, r: 1220, y: 5, scale: 1.12 }, tvTower);
    k.at({ bearing: -28, r: 1010, y: 5, scale: 2.15 }, reichstag);
    k.at({ bearing: 33, r: 985, y: 5, scale: 2.05 }, dom);
    k.at({ bearing: -46, r: 980, y: 5, scale: 2.3 }, victory);
    k.at({ bearing: 57, r: 895 }, (g) => g.in({ scale: 1.3 }, oberbaum));
    // 波茨坦廣場的三棟高樓
    k.at({ bearing: -66, r: 1080, y: 5 }, (g) => {
      const glass: Look = { color: 0x5c7890, light: 0x8ab8e0, power: 0.16, wash: 'down', windows: { color: 0xe6f0ff, on: 0.45, size: [6, 5], power: 0.6 } };
      g.cylinder(30, 30, 128, [-24, 0, 0], glass, 8);
      g.in({ at: [44, 0, 10] }, (s) => {
        const brick: Look = { color: 0x8a4a38, light: 0xffa070, power: 0.22, windows: { on: 0.4, size: [6, 6], power: 0.7 } };
        s.box([34, 84, 34], [0, 0, 0], brick);
        s.box([26, 24, 26], [0, 84, 0], brick);
        s.box([15, 15, 15], [0, 108, 0], brick);
      });
      g.extrude([[-20, 0], [24, 0], [24, 118], [-20, 92]], 26, [100, 0, 0], { ...glass, windows: { color: 0xffe8c8, on: 0.5, size: [6, 5], power: 0.6 } });
      g.lamps([[-24, 132, 0], [44, 127, 10], [120, 122, 0]], 0xff3b2a, 5, true);
    });
    // 舊式公寓：五層樓高、齊整的簷口
    const plaster = [0xb09a7c, 0x9a8a74, 0xa88a6a, 0x8c8478, 0xb8a890];
    k.blocks({ from: -95, to: 95, count: 105, r: [945, 1260], height: [24, 40], width: [30, 52], bias: 1, colors: plaster, roof: 'hip', roofColor: 0x9a5a46, light: 0xffc890, power: 0.13, windows: { on: 0.42, size: [6, 6.4] }, clear: [[-37.5, -15], [-14.5, 14.5], [16.5, 21.5], [25, 41], [-48.5, -43.5], [-77, -57], [47, 67]] });
    k.blocks({ from: -14, to: 14, count: 12, r: [1240, 1400], height: [22, 32], width: [36, 60], colors: plaster, roof: 'hip', roofColor: 0x9a5a46, windows: { on: 0.4, size: [6, 6.4] } });
    k.blocks({ from: 19, to: 95, count: 16, r: [1300, 1480], height: [60, 120], colors: [0x4a566a, 0x5a6070], beacon: true, clear: [[25, 41], [47, 67]] });
    k.blocks({ from: 95, to: 265, count: 75, height: [22, 44], width: [30, 50], colors: plaster, roof: 'hip', roofColor: 0x8a5244 });
    // 後面一層街區，把地標之間的空隙接起來
    k.blocks({ from: -95, to: 95, count: 120, r: [1290, 1500], height: [38, 66], width: [40, 72], bias: 1.4, colors: plaster, roof: 'hip', roofColor: 0x9a5a46, light: 0xffc890, power: 0.1, windows: { on: 0.4, size: [7, 7] } });
    // 蒂爾加滕公園與菩提樹
    k.trees({ from: -56, to: -40, count: 70, r: [885, 1080], size: [14, 24], color: 0x274232, light: 0xb8c870, power: 0.05, clear: [[-47.5, -44.5]] });
    k.trees({ from: -40, to: 46, count: 60, r: [880, 893], size: [10, 16], color: 0x2c4a34, light: 0xffd080, power: 0.08, clear: [[-14, 14]] });
    k.trees({ from: 69, to: 292, count: 130, size: [11, 20] });
    k.quay({ from: 67, to: 407, step: 1.8 });
  },
});
