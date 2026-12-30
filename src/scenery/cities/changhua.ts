import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const BRONZE: Look = { color: 0x4a3c3e, light: 0xf4c4b4, power: 0.056, wash: 'even' };
const FOLD: Look = { color: 0x6e5a50, light: 0xffd2a8, power: 0.12, wash: 'even' };
const SHADE: Look = { color: 0x2a201c, light: 0xffb070, power: 0.04, wash: 'even' };
const GOLD: Look = { color: 0xe8b048, light: 0xffc454, power: 0.5, wash: 'even' };

/** 橢球。at 是中心 */
const lump = (g: Pen, r: Vec3, at: Vec3, look: Look, sides = 16) => g.mesh(new THREE.SphereGeometry(1, sides, Math.ceil(sides * 0.6)).scale(...r), look, at);

/** 粗細會變的彎管，用來做手臂、小腿與衣襬 */
function limb(g: Pen, points: Vec3[], radii: number[], look: Look, sides = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const n = points.length * (sides > 5 ? 3 : 2);
  const geo = new THREE.TubeGeometry(curve, n, 1, sides);
  const pos = geo.getAttribute('position');
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(t));
    const r = radii[k]! + (radii[k + 1]! - radii[k]!) * (t - k);
    const c = curve.getPointAt(i / n);
    for (let j = 0; j <= sides; j++) {
      const v = i * (sides + 1) + j;
      pos.setXYZ(v, c.x + (pos.getX(v) - c.x) * r, c.y + (pos.getY(v) - c.y) * r, c.z + (pos.getZ(v) - c.z) * r);
    }
  }
  geo.computeVertexNormals();
  g.mesh(geo, look);
}

/** 蓮花座：金色花瓣一仰一覆，上緣一圈綠邊，底下是紅線與石階 */
function lotus(g: Pen) {
  const stone: Look = { color: 0xa8a098, light: 0xffd6a0, power: 0.34 };
  g.cylinder(122, 120, 7, [0, -6, 0], stone, 32);
  g.cylinder(113, 111, 5, [0, 1, 0], stone, 32);
  g.cylinder(108, 108, 2, [0, 6, 0], { color: 0xb03828, light: 0xff5a38, power: 0.6, wash: 'even' }, 32);
  g.lathe([[104, 0], [94, 12], [86, 20], [90, 32], [97, 44], [99, 50]], [0, 7, 0], { ...GOLD, color: 0xc08a30, power: 0.24 }, 40);
  const n = 20;
  for (let i = 0; i < n; i++) {
    if (i > n * 0.33 && i < n * 0.67) continue; // 鏡頭永遠在正面，背後的花瓣看不到
    g.in({ turn: (i / n) * 360 }, (p) => {
      p.in({ at: [0, 40, 88], lean: 13 }, (q) => lump(q, [17.6, 24, 7], [0, 0, 0], GOLD, 10));
      p.in({ at: [0, 38, 96], lean: 13 }, (q) => lump(q, [13.4, 19, 3], [0, 0, -3.6], { ...GOLD, color: 0xf4cc70, power: 0.44 }, 9));
    });
    g.in({ turn: ((i + 0.5) / n) * 360 }, (p) => {
      p.in({ at: [0, 46, 88], lean: 10 }, (q) => lump(q, [12, 14, 7], [0, 0, 0], { ...GOLD, power: 0.34 }, 6));
      p.in({ at: [0, 15, 97], lean: -48 }, (q) => lump(q, [16, 12, 5.5], [0, 0, 0], { ...GOLD, power: 0.42 }, 7));
    });
    // 花瓣之間的圓窗，隔幾瓣才有一扇
    if (i % 4 === 2) g.in({ turn: (i / n) * 360 }, (p) => p.in({ at: [0, 39, 100.6], lean: 78 }, (q) => { q.cylinder(5, 5, 1.6, [0, 0, 0], { color: 0xb03828, light: 0xff6a40, power: 0.4, wash: 'even' }, 14); q.cylinder(3.7, 3.7, 2, [0, 0, 0], { color: 0xffe0a0, light: 0xffc870, power: 0.9, wash: 'even' }, 14); }));
  }
  g.cylinder(99, 99, 4, [0, 57, 0], { color: 0x2e8a68, light: 0x60e0a8, power: 0.4, wash: 'even' }, 40);
  g.cylinder(96, 96, 1.5, [0, 61, 0], SHADE, 40);
}

/** 八卦山大佛：深褐色的坐佛，雙腿結跏趺坐，雙手結定印，螺髮、垂耳、垂目 */
function buddha(g: Pen) {
  // 盤坐的雙腿與鋪在腿上的僧衣
  lump(g, [72, 20, 48], [0, 76, 8], BRONZE, 20);
  for (const s of [-1, 1]) {
    lump(g, [36, 18.5, 38], [s * 61, 78, 20], BRONZE, 18);
    limb(g, [[s * 86, 75, 26], [s * 58, 73, 52], [s * 22, 72, 64], [-s * 12, 71, 62]], [14, 15.5, 14, 10], BRONZE, 14);
    // 膝上一道道的衣紋
    for (let i = 0; i < 5; i++) limb(g, [[s * (91 - i * 13), 84 + i * 1.6, 12 + i * 5], [s * (88 - i * 15), 88 - i * 0.4, 32 + i * 5], [s * (72 - i * 15), 74, 60 + i * 2.2]], [1.2, 2.2, 1.2], FOLD, 5);
  }
  // 垂在座前的僧衣下襬
  lump(g, [34, 13, 9], [0, 70, 63], BRONZE, 16);
  for (let i = 0; i < 6; i++) limb(g, [[-15 + i * 6, 81, 68], [-20 + i * 8, 70, 72.5], [-24 + i * 9.6, 60, 70]], [0.8, 1.5, 1], FOLD, 5);
  // 身軀，腰略收、胸寬肩圓
  g.in({ scale: [1, 1, 0.66] }, (p) => p.lathe([[56, 72], [51, 88], [49, 104], [51.5, 122], [56, 138], [59, 150], [59.5, 160], [55, 168], [42, 174], [28, 178], [18, 182]], [0, 0, 0], BRONZE, 26));
  for (const s of [-1, 1]) {
    lump(g, [18, 17, 20], [s * 50, 154, 0], BRONZE, 18);
    limb(g, [[s * 52, 156, 0], [s * 55, 136, 2], [s * 57, 112, 8], [s * 51, 97, 26], [s * 33, 91, 46], [s * 15, 90, 57]], [15, 15, 15.5, 14.5, 11.5, 8], BRONZE, 16);
    // 寬袖垂到腿上
    limb(g, [[s * 57, 118, 6], [s * 63, 98, 8], [s * 65, 82, 14]], [13, 13.5, 10], BRONZE, 12);
    // 手臂與袖口的衣褶
    for (let i = 0; i < 6; i++) limb(g, [[s * (46 + i * 1.2), 157 - i * 9, 19 - i * 0.2], [s * (58 + i * 0.8), 149 - i * 9.4, 15.5], [s * (67 + i * 0.6), 144 - i * 9.6, 3]], [0.9, 1.9, 0.9], FOLD, 5);
    limb(g, [[s * 38, 100, 40], [s * 32, 88, 54], [s * 30, 80, 50]], [2.4, 3, 2.4], FOLD, 6);
  }
  // 敞開的衣領
  g.in({ at: [0, 0, 0] }, (p) => {
    for (const s of [-1, 1]) {
      limb(p, [[s * 15, 183, 12], [s * 25, 170, 29], [s * 25, 148, 39.5], [s * 17, 124, 38], [s * 4, 106, 36]], [3, 4, 4.2, 4, 2.8], FOLD, 8);
      for (let i = 0; i < 4; i++) limb(p, [[s * (31 + i * 6), 170 - i * 3, 26 - i * 3], [s * (32 + i * 5), 144 - i * 3, 37 - i * 3.4], [s * (20 + i * 6), 112 - i * 2, 36 - i * 2]], [1, 1.9, 0.9], FOLD, 5);
    }
    limb(p, [[-22, 126, 38], [0, 119, 41], [22, 126, 38]], [1.6, 2.6, 1.6], FOLD, 6);
    lump(p, [3.6, 1.6, 1.4], [0, 112, 38], FOLD, 8);
  });
  // 禪定印：右手疊在左手上，兩拇指相觸
  lump(g, [19, 5, 10], [0, 87, 62], BRONZE, 14);
  lump(g, [16, 4.4, 9], [1, 92, 61], FOLD, 14);
  for (const s of [-1, 1]) limb(g, [[s * 13, 94, 62], [s * 8, 99, 64], [0.6 * s, 101, 64.5]], [2.6, 2.4, 1.8], FOLD, 7);
  // 頸部三道紋
  g.cylinder(16.5, 14.5, 17, [0, 179, 1], BRONZE, 18);
  for (const y of [183, 187.4, 191.4]) g.in({ at: [0, y, 1], lean: 90 }, (p) => p.mesh(new THREE.TorusGeometry(15.2, 0.9, 5, 22), FOLD));
  head(g);
}

function head(g: Pen) {
  g.in({ at: [0, 216, 3], scale: 1.27 }, (p) => {
    const skin: Look = { ...BRONZE, color: 0x58443e, power: 0.085 };
    // 臉型圓滿：額頭、雙頰與下巴各用一個橢球疊出來
    lump(p, [21.5, 25.5, 21], [0, 0, 0], skin, 24);
    lump(p, [20.4, 16.5, 19.4], [0, -7.6, 1.6], skin, 24);
    lump(p, [12, 8, 11], [0, -17, 8.6], skin, 18);
    for (const s of [-1, 1]) {
      // 眉、低垂的眼與眼瞼
      limb(p, [[s * 2.6, 4.6, 21], [s * 7, 8, 20.2], [s * 12.4, 7.6, 17.4], [s * 16.2, 4.4, 13.4]], [0.8, 1.2, 1.1, 0.6], FOLD, 6);
      lump(p, [5.8, 2.9, 3.2], [s * 8.4, 2, 17.6], skin, 12);
      limb(p, [[s * 3.4, 0.4, 20.2], [s * 8.4, -0.9, 20.7], [s * 13.6, 0.6, 17.2]], [0.5, 0.85, 0.5], SHADE, 5);
      // 垂到肩上的長耳
      limb(p, [[s * 21.6, 8, 0.5], [s * 24.6, 5, 0], [s * 24.2, -6, 1], [s * 23.6, -17, 2.4], [s * 22.6, -23.6, 3]], [2.2, 3.7, 3, 3.3, 1.6], skin, 8);
      limb(p, [[s * 25.6, 5, 2.6], [s * 25, -5, 3.4], [s * 24.4, -17, 5]], [0.7, 0.9, 0.7], FOLD, 5);
    }
    // 鼻樑與鼻翼
    limb(p, [[0, 5.4, 20.4], [0, -1, 22.6], [0, -6.4, 24.6]], [1.4, 1.8, 2.5], skin, 8);
    for (const s of [-1, 1]) lump(p, [1.6, 1.4, 1.9], [s * 2.3, -6.7, 21.8], skin, 8);
    // 嘴唇，嘴角微微上揚
    limb(p, [[-6, -11.2, 19], [-2.6, -11.6, 21.4], [0, -12.2, 21.8], [2.6, -11.6, 21.4], [6, -11.2, 19]], [0.5, 1.2, 1, 1.2, 0.5], FOLD, 6);
    limb(p, [[-4.6, -13.4, 19.4], [0, -14.6, 21.2], [4.6, -13.4, 19.4]], [0.6, 1.6, 0.6], skin, 6);
    limb(p, [[-5.8, -12.4, 19.2], [0, -13, 21.6], [5.8, -12.4, 19.2]], [0.4, 0.5, 0.4], SHADE, 4);
    lump(p, [1.5, 1.5, 1.1], [0, 11, 20.2], { color: 0xffe0a0, light: 0xffd070, power: 1.2, wash: 'even' }, 10); // 白毫
    // 螺髮：髮際線以上排滿小圓粒，頭頂再隆起肉髻
    const hair: Look = { color: 0x3a302c, light: 0xffc490, power: 0.07, wash: 'even' };
    lump(p, [22.4, 24, 22], [0, 5, -2.6], hair, 24);
    lump(p, [13, 6.4, 13], [0, 25.6, -3], hair, 16);
    const curl: Look = { ...hair, color: 0x5a4a40, power: 0.15 };
    const dots = 190;
    for (let i = 0; i < dots; i++) {
      const y = 1 - (i / dots) * 1.05;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      if (z > 0.35 && y < 0.5 - Math.abs(x) * 0.25) continue; // 臉的範圍不長頭髮
      if (y > 0.93 || z < -0.4) continue;
      p.mesh(new THREE.IcosahedronGeometry(2.1, 0), curl, [x * 22.6, 5 + y * 24.2, -2.6 + z * 22.2]);
    }
    for (let i = 0; i < 48; i++) {
      const y = 1 - (i / 48) * 0.85;
      const r = Math.sqrt(1 - y * y);
      p.mesh(new THREE.IcosahedronGeometry(1.9, 0), curl, [Math.cos(i * 2.39996) * r * 13.2, 25.6 + y * 6.6, -3 + Math.sin(i * 2.39996) * r * 13.2]);
    }
    lump(p, [2.6, 2.6, 2], [0, 21.6, 14.4], { color: 0xffd080, light: 0xffc060, power: 0.9, wash: 'even' }, 10); // 髻前的寶珠
  });
}

const ROOF: Look = { color: 0xc8742c, light: 0xff9a3c, power: 0.34, wash: 'even' };
const RED: Look = { color: 0xb83426, light: 0xff6a3c, power: 0.6 };
const RAIL: Look = { color: 0xf0ece4, light: 0xffe6c4, power: 0.5, wash: 'even' };

/** 大佛後方的大佛殿：三層朱柱、白欄杆、橘黃琉璃瓦，兩側各有一座八角亭 */
function hall(g: Pen) {
  g.box([176, 8, 66], [0, 0, 0], { color: 0xb8b0a4, light: 0xffd8a0, power: 0.35 });
  for (let f = 0; f < 3; f++) {
    const y = 8 + f * 22;
    g.box([140, 20, 42], [0, y, -4], { color: 0x8a3428, light: 0xffa050, power: 0.3, windows: { color: 0xffcf80, on: 0.75, size: [10, 14], power: 0.8 } });
    for (let i = 0; i <= 10; i++) g.cylinder(1.5, 1.5, 20, [-75 + i * 15, y, 24], RED, 6);
    g.box([156, 2, 56], [0, y + 20, 0], RAIL);
    if (f) g.box([154, 4, 1], [0, y + 1, 27], RAIL);
  }
  g.eaves(172, 9, 70, [0, 74, 0], ROOF, { ridge: 0.86, lift: 5 });
  g.box([110, 9, 30], [0, 80, -2], { ...RED, windows: { color: 0xffcf80, on: 0.6, size: [9, 9] } });
  g.eaves(128, 20, 48, [0, 88, -2], ROOF, { ridge: 0.72, lift: 5 });
  g.box([92, 2.4, 2.4], [0, 107, -2], { ...GOLD, power: 0.8 });
  for (const x of [-79, 79]) {
    g.cylinder(11, 11, 15, [x, 74, 10], RED, 8);
    g.cylinder(18, 3, 11, [x, 88, 10], ROOF, 8);
    g.ball(2.4, [x, 101, 10], GOLD, 8);
  }
}

/** 彰化扇形車庫：十二股道排成扇形，每一股前面都露出橘色火車頭 */
function roundhouse(g: Pen) {
  const wall: Look = { color: 0xb8a47c, light: 0xffc880, power: 0.42 };
  const r = 118;
  const n = 12;
  g.cylinder(136, 136, 1.6, [0, 0, 0], { color: 0x4a4640, light: 0xffb870, power: 0.1, wash: 'even' }, 36);
  g.cylinder(136, 136, 16, [0, -16, 0], { color: 0x6a645c, light: 0xffc890, power: 0.12, wash: 'even' }, 36);
  // 轉車盤
  g.mesh(new THREE.TorusGeometry(34, 1.2, 5, 40).rotateX(Math.PI / 2), { color: 0xd8d0c0, light: 0xffe0b0, power: 0.8, wash: 'even' }, [0, 3, 0]);
  g.in({ turn: 24 }, (p) => { p.box([9, 3, 68], [0, 2, 0], { color: 0x4a78a8, light: 0x90c8ff, power: 0.4, wash: 'even' }); loco(p, 5, -14); });
  for (let i = 0; i < n; i++) {
    const a = 78 - (i * 156) / (n - 1);
    g.in({ turn: a }, (p) => {
      for (const x of [-2.6, 2.6]) p.bar([x, 2.4, -36], [x, 2.4, -r], 0.7, { color: 0xc8c8cc, light: 0xffd8a8, power: 0.65, wash: 'even' }, 3);
      p.in({ at: [0, 0, -r] }, (q) => {
        const w = 27;
        for (const x of [-w / 2, w / 2]) q.box([3, 23, 4], [x, 0, 0], wall);
        q.box([w, 3.4, 5], [0, 19.6, 0], { ...wall, power: 0.6 });
        q.box([w, 5.4, 2], [0, 23, 0], { color: 0x7a98a0, light: 0xffe2a8, power: 0.55, wash: 'even', windows: { color: 0xfff0c8, on: 0.8, size: [3.6, 5.6] } });
        q.box([w + 6, 2.2, 56], [0, 28.4, -24], { color: 0x9a8c70, light: 0xffc880, power: 0.3, wash: 'even' });
        q.box([w + 14, 28, 2], [0, 0, -50], { color: 0x6a5434, light: 0xffb860, power: 0.55, wash: 'even' }); // 庫內的燈光
        q.box([w + 14, 16, 58], [0, -16, -25], { ...wall, power: 0.12, wash: 'even' }); // 地基
        if (i === 0 || i === n - 1) for (const x of [-w / 2, w / 2]) q.box([2, 28, 50], [x, 0, -25], wall); // 兩端的山牆
        // 屋頂的方形煙囪
        q.box([5.6, 11, 5.6], [0, 30.6, -18], wall);
        q.box([8.4, 2, 8.4], [0, 41.6, -18], { ...wall, power: 0.5 });
        q.cylinder(5.4, 2, 2.6, [0, 43.6, -18], wall, 4);
        if (i % 5 !== 3) loco(q, 2, -3);
      });
    });
  }
  g.lamps(Array.from({ length: n }, (_, i): Vec3 => { const a = ((78 - (i * 156) / (n - 1)) * Math.PI) / 180; return [-Math.sin(a) * (r - 4), 21, -Math.cos(a) * (r - 4)]; }), 0xffd890, 4);
}

/** 橘色柴電機車的車頭，朝 +z。z 是車頭最前端 */
function loco(g: Pen, y: number, z: number) {
  const orange: Look = { color: 0xf0682a, light: 0xff8038, power: 0.65, wash: 'even' };
  g.box([10, 11, 34], [0, y + 2, z - 17], orange);
  g.extrude([[-5, y + 13], [5, y + 13], [3.4, y + 16], [-3.4, y + 16]], 32, [0, 0, z - 17], { color: 0xc8ccd0, light: 0xffe0b8, power: 0.3, wash: 'even' });
  g.extrude([[-5, y + 8], [0, y + 6], [5, y + 8], [5, y + 9.4], [0, y + 7.4], [-5, y + 9.4]], 0.6, [0, 0, z + 0.3], { color: 0xffffff, light: 0xffffff, power: 0.8, wash: 'even' });
  for (const x of [-2.6, 2.6]) g.box([3.8, 2.8, 0.6], [x, y + 9.8, z + 0.2], { color: 0x203040, light: 0x90c0e0, power: 0.35, wash: 'even' });
  for (let i = 0; i < 5; i++) g.extrude([[-5 + i * 2, y], [-4 + i * 2, y], [-3 + i * 2, y + 3], [-4 + i * 2, y + 3]], 0.7, [0, 0, z + 0.4], { color: i % 2 ? 0x201c18 : 0xffd030, light: i % 2 ? 0x000000 : 0xffc820, power: 0.6, wash: 'even' });
  g.lamps([[0, y + 14, z + 1]], 0xfff2cc, 2.4);
}

/** 登山口的三拱牌樓：白框、紫紅牆面、深褐屋簷中間高兩側低 */
function gateway(g: Pen) {
  const white: Look = { color: 0xf0ece4, light: 0xffe6c8, power: 0.5 };
  const tile: Look = { color: 0x5a3a2c, light: 0xffc890, power: 0.09, wash: 'even' };
  const arch = (w: number, h: number, x: number) => {
    g.in({ at: [x, 0, 0] }, (p) => {
      p.arcade(w, h, 12, 1, [0, 0, 0], white, { open: 0.6, rise: 0.66 });
      p.arcade(w * 0.84, h * 0.86, 13, 1, [0, 0, 0], { color: 0x7a3048, light: 0xff7a70, power: 0.4 }, { open: 0.76, rise: 0.79 });
      p.eaves(w * 1.16, h * 0.16, 26, [0, h, 0], tile, { ridge: 0.74, lift: 4 });
    });
  };
  arch(54, 74, 0);
  for (const s of [-1, 1]) { arch(38, 54, s * 46); g.box([5, 58, 14], [s * 67, 0, 0], white); }
}

/** 石獅：側身蹲踞、鬃毛捲曲，前腳踩著石球 */
function lion(g: Pen) {
  const stone: Look = { color: 0xa09688, light: 0xffd8a8, power: 0.19 };
  const mane: Look = { ...stone, color: 0x8a8074, power: 0.12 };
  g.box([24, 6, 46], [0, 0, -4], stone);
  g.ball(8, [0, 13, 12], stone, 10);
  limb(g, [[0, 26, 0], [0, 20, -10], [0, 14, -20]], [8.5, 8, 9.5], stone, 9); // 由胸到臀往後斜的身軀
  for (const s of [-1, 1]) {
    limb(g, [[s * 6, 24, 2], [s * 6.4, 20, 8], [s * 4.4, 19, 14]], [3.6, 3, 2.8], stone, 7);
    limb(g, [[s * 7, 13, -19], [s * 8.6, 8, -12], [s * 8, 7, -7]], [4.6, 3.4, 3], stone, 7);
  }
  limb(g, [[0, 18, -28], [0, 27, -31], [0, 33, -27]], [2.6, 3.4, 1.8], mane, 7); // 尾巴
  lump(g, [8, 8, 7.6], [0, 33, 5], stone, 11);
  lump(g, [5.4, 4, 5], [0, 30, 10.4], stone, 9); // 寬扁的口鼻
  for (let i = 0; i < 11; i++) { const a = -0.5 + (i / 10) * 4.14; g.mesh(new THREE.IcosahedronGeometry(3.6, 0), mane, [Math.cos(a) * 9, 33 + Math.sin(a) * 8.4, 0.5]); }
}

export default city({
  sky: { horizon: 0x313b68 },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x2b323a });
    k.hills({ r: 2300, height: 260, seed: 23, color: 0x27355e });
    // 八卦台地：平緩而長的稜線
    k.hills({ r: 1160, ridge: [[-62, 0], [-50, 46], [-36, 78], [-20, 104], [-6, 118], [8, 122], [14, 96], [19, 30], [21, 0]], color: 0x24403a, depth: 260, lights: 60, rough: 0.05 });
    // 大佛廣場：兩層平臺與中央的長石階
    const paving: Look = { color: 0x9a9288, light: 0xffd2a0, power: 0.26 };
    k.at({ bearing: -2, r: 1000, y: 4 }, (g) => {
      g.box([420, 13, 270], [0, 0, 0], paving);
      g.box([330, 13, 210], [0, 13, -30], paving);
      for (let i = 0; i < 12; i++) g.box([118, 2.2, 7], [0, i * 2.2, 146 - i * 5.4], { ...paving, power: 0.34 });
      for (const s of [-1, 1]) {
        g.in({ at: [s * 118, 26, 84], turn: s > 0 ? -48 : 48, scale: 1.3 }, lion);
        g.string([s * 62, 8, 146], [s * 62, 32, 84], 8, 0xffd8a0, 3);
        g.string([s * 72, 19, 136], [s * 208, 19, 136], 9, 0xffcf90, 3);
        for (let i = 0; i < 16; i++) g.box([2, 7, 2], [s * (72 + i * 9), 13, 134], RAIL);
        g.box([138, 1.6, 2.4], [s * 140, 20, 134], RAIL);
      }
      // 殿前的銅香爐
      g.lathe([[8, 0], [5, 4], [4, 10], [9, 15], [10, 20], [7, 23], [7, 26], [11, 28], [3, 36], [0, 40]], [0, 26, 66], { color: 0x4c6a58, light: 0xffd090, power: 0.4 }, 12);
      g.in({ at: [0, 32, -26], scale: 0.99 }, (p) => { lotus(p); buddha(p); });
      g.lamps([[-112, 30, 60], [112, 30, 60], [-60, 30, 72], [60, 30, 72]], 0xffdca0, 6);
    });
    k.at({ bearing: -19.5, r: 1120, y: 24, turn: 8, scale: 1.2 }, hall);
    k.at({ bearing: 12.5, r: 1130, y: 24, turn: -6, scale: 1.2 }, (g) => {
      // 三層的八角塔
      for (let f = 0; f < 3; f++) {
        g.cylinder(18 - f * 3, 18 - f * 3, 18, [0, f * 25, 0], { ...RED, windows: { color: 0xffd890, on: 0.8, size: [7, 10], power: 0.8 } }, 8);
        g.cylinder(20 - f * 3, 20 - f * 3, 3, [0, f * 25, 0], RAIL, 8);
        g.cylinder(27 - f * 3.4, 15 - f * 3, 7, [0, f * 25 + 18, 0], ROOF, 8);
      }
      g.cylinder(12, 1, 12, [0, 75, 0], ROOF, 8);
      g.lathe([[2.4, 0], [3.4, 4], [1.6, 7], [2.6, 10], [0, 16]], [0, 86, 0], GOLD, 10);
    });
    // 整座微微往前傾，從低處才看得到轉車盤與放射狀的鐵軌
    k.at({ bearing: 35, r: 1085, y: 25, scale: 1.42 }, (g) => g.in({ lean: 5 }, roundhouse));
    k.at({ bearing: -37, r: 960, y: 5, turn: 6, scale: 1.3 }, gateway);
    // 市區：中南部的透天厝，樓不高
    const homes = { colors: [0x7c746c, 0x8a7c70, 0x6a6a70], windows: { color: 0xffd8a0, on: 0.46, size: [5, 5] as const } };
    k.blocks({ from: -100, to: -24, count: 70, r: [900, 1200], height: [16, 58], bias: 2.6, width: [18, 30], ...homes, clear: [[-44, -30], [-28, -12]] });
    k.blocks({ from: 51, to: 100, count: 52, r: [900, 1200], height: [16, 64], bias: 2.4, width: [18, 30], ...homes });
    k.blocks({ from: 100, to: 260, count: 70, height: [14, 60], bias: 2.4, width: [18, 32], ...homes });
    k.blocks({ from: 22, to: 47, count: 12, r: [1330, 1400], height: [26, 74], ...homes });
    k.trees({ from: -30, to: 20, count: 80, r: [1140, 1230], size: [20, 34], color: 0x2a4c3c });
    for (const [a, b] of [[-14, -9.5], [5.5, 10]] as const) k.trees({ from: a, to: b, count: 22, r: [935, 1040], size: [24, 38], y: 16, color: 0x4a6a3c, light: 0xffc880, power: 0.2 });
    k.trees({ from: -15.5, to: 11.5, count: 16, r: [884, 900], kind: 'palm', size: [26, 36], color: 0x3a6a44, light: 0xffd090, power: 0.28, clear: [[-7, 3]] });
    k.trees({ count: 44, clear: [[0, 52], [314, 360]] });
    k.quay({ step: 2.4 });
  },
});
