import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const LIMESTONE: Look = { color: 0xb3a48c, light: 0xffc88c, power: 0.16, windows: { color: 0xffd9a0, on: 0.5, size: [3.4, 4.4], power: 0.75 } };

/** 直條紋的石牆：窗戶之間一根根往上的石柱，是裝飾藝術大樓的特徵 */
function ribbed(g: Pen, w: number, h: number, d: number, y: number, wall: Look, rib: Look, step = 6) {
  g.box([w, h, d], [0, y, 0], wall);
  const row = (span: number, turn: number, out: number) => {
    const n = Math.max(2, Math.round(span / step));
    g.in({ turn }, (s) => {
      for (let i = 0; i <= n; i++) s.box([1.5, h, 1.4], [-span / 2 + (span * i) / n, y, out], rib);
    });
  };
  for (const t of [0, 180]) row(w, t, d / 2);
  for (const t of [90, 270]) row(d, t, w / 2);
}

/** 帝國大廈：五層基座、逐段退縮的塔身，頂端打彩燈，再接觀景桅杆與天線 */
function empireState(g: Pen) {
  const rib: Look = { color: 0xc9b99c, light: 0xffce94, power: 0.3 };
  const lit = (light: number, power: number): Look => ({ color: 0xe2dccf, light, power, windows: { color: 0xfff2d8, on: 0.45, size: [3.4, 4.4], power: 0.5 } });
  const trim = (light: number, power: number): Look => ({ color: 0xffffff, light, power, wash: 'even' });
  g.box([129, 24, 58], [0, 0, 0], { ...LIMESTONE, power: 0.4 });
  g.box([131, 2, 60], [0, 24, 0], rib);
  ribbed(g, 104, 62, 53, 24, LIMESTONE, rib);
  ribbed(g, 86, 28, 50, 86, LIMESTONE, rib);
  ribbed(g, 64, 166, 40, 114, LIMESTONE, rib);
  ribbed(g, 46, 172, 47, 114, LIMESTONE, rib);
  // 72 樓以上打燈：由下往上藍、白、紅
  ribbed(g, 56, 26, 36, 280, lit(0x4a78ff, 0.8), trim(0x5a86ff, 0.65));
  ribbed(g, 42, 20, 43, 286, lit(0x4a78ff, 0.85), trim(0x6a92ff, 0.7));
  ribbed(g, 46, 16, 32, 306, lit(0xf4f4ff, 0.5), trim(0xffffff, 0.5));
  ribbed(g, 36, 16, 37, 306, lit(0xf4f4ff, 0.5), trim(0xffffff, 0.5));
  g.box([39, 3, 34], [0, 322, 0], trim(0xffffff, 0.6));
  g.box([26, 7, 26], [0, 325, 0], lit(0xfff0e0, 0.7));
  g.box([19, 6, 19], [0, 332, 0], lit(0xfff0e0, 0.8));
  // 桅杆：玻璃圓筒與四片翼狀扶壁
  g.cylinder(6.6, 5.4, 34, [0, 338, 0], { color: 0xffffff, light: 0xff3a34, power: 1.1, wash: 'even' }, 12);
  for (const turn of [0, 90]) g.in({ turn }, (s) => s.extrude([[-10.5, 0], [10.5, 0], [8.6, 14], [7.6, 28], [6.8, 33], [-6.8, 33], [-7.6, 28], [-8.6, 14]], 3, [0, 337, 0], { color: 0xd8d8e0, light: 0xffb0a0, power: 0.6 }));
  g.cylinder(8, 8, 2.5, [0, 370, 0], trim(0xffd8c8, 0.9), 12);
  g.lathe([[6.4, 0], [6.2, 4], [4.2, 9], [2, 12], [1.6, 20]], [0, 372, 0], { color: 0xffffff, light: 0xff4038, power: 1, wash: 'even' }, 12);
  g.cylinder(1.5, 1.1, 26, [0, 390, 0], { color: 0xb0b4c0, light: 0xff6a5a, power: 0.7, wash: 'even' }, 6);
  for (const y of [394, 400, 406]) g.box([4.4, 1.4, 4.4], [0, y, 0], { color: 0x9098a8, light: 0xff6a5a, power: 0.5 });
  g.cylinder(0.9, 0.35, 28, [0, 415, 0], { color: 0xc0c4d0, light: 0xffc0b0, power: 0.8, wash: 'even' }, 6);
  g.lamps([[0, 443, 0]], 0xff3b2a, 9, true);
}

/** 克萊斯勒大樓：不鏽鋼冠是七層往上縮小的拱，拱緣排著三角形的燈窗 */
function chrysler(g: Pen) {
  const brick: Look = { color: 0xa9a7a4, light: 0xffdcb0, power: 0.18, windows: { color: 0xffe0ae, on: 0.45, size: [3.2, 4.2], power: 0.7 } };
  const dark: Look = { color: 0x5c5f68 };
  const steel: Look = { color: 0xb9c4d4, light: 0xdfe8ff, power: 0.22, wash: 'even' };
  g.box([62, 58, 58], [0, 0, 0], brick);
  g.box([50, 34, 46], [0, 58, 0], brick);
  g.box([34, 112, 34], [0, 92, 0], brick);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (const x of [-16.4, 16.4]) s.box([1.6, 112, 1.2], [x, 92, 17], dark);
      s.box([14, 118, 3], [0, 92, 16.5], brick);
      for (const x of [-7.4, 7.4]) s.box([0.8, 118, 1], [x, 92, 18.4], steel);
    });
  g.box([37, 4, 37], [0, 196, 0], steel);
  // 四角的鷹頭
  for (const turn of [45, 135, 225, 315]) g.in({ turn }, (s) => s.extrude([[0, 0], [5, 1.5], [7, 3.4], [4, 4.6], [0, 5]], 2.4, [25, 197, 0], steel));
  const arch = (half: number, foot: number, top: number): Point[] => [
    [-half, 0],
    [half, 0],
    ...Array.from({ length: 13 }, (_, k): Point => {
      const a = (k / 12) * Math.PI;
      return [Math.cos(a) * half, foot + Math.sin(a) ** 0.92 * top];
    }),
  ];
  const tiers = [[17, 4, 18, 200], [15, 5, 19, 210], [12.8, 5, 19, 221], [10.6, 5, 18, 232], [8.4, 5, 16, 243], [6.2, 5, 14, 253], [4.2, 4, 12, 262]] as const;
  for (const [half, foot, top, y] of tiers) {
    for (const turn of [0, 90]) g.in({ turn }, (s) => s.extrude(arch(half, foot, top), half * 2, [0, y, 0], steel));
    const n = half > 12 ? 7 : half > 7 ? 5 : 3;
    for (const turn of [0, 90, 180, 270])
      g.in({ turn, at: [0, y, 0] }, (s) => {
        for (let k = 0; k < n; k++) {
          const a = Math.PI * (0.12 + (0.76 * k) / (n - 1));
          const [cx, cy] = [Math.cos(a) * half * 0.8, foot + Math.sin(a) * top * 0.74];
          const e = Math.min(2.6, half * 0.2);
          s.in({ at: [cx, cy, half + 0.4], tilt: (a / Math.PI) * 180 - 90 }, (t) => t.extrude([[-e, -e], [e, -e], [0, e * 1.5]], 0.5, [0, 0, 0], { color: 0xffffff, light: 0xfff0c4, power: 1.5, wash: 'even' }));
        }
      });
  }
  g.lathe([[4, 0], [2.4, 10], [1.3, 24], [0.4, 48]], [0, 274, 0], { color: 0xe0e6f0, light: 0xf2f6ff, power: 0.9, wash: 'even' }, 8);
}

/** 世貿一號：方形基座往上轉四十五度，四角切成八個細長的三角面 */
function worldTrade(g: Pen) {
  const glass: Look = { color: 0x6f93b4, light: 0x7fb4ff, power: 0.16, windows: { color: 0xe4f0ff, on: 0.5, size: [7, 4.6], power: 0.55 } };
  const b = 31;
  const t = 31;
  const low: Vec3[] = [[-b, 0, b], [b, 0, b], [b, 0, -b], [-b, 0, -b]];
  const top: Vec3[] = [[0, 360, t], [t, 360, 0], [0, 360, -t], [-t, 360, 0]];
  g.box([62, 57, 62], [0, 0, 0], { color: 0x9fb8cc, light: 0xbfe0ff, power: 0.28, windows: { color: 0xd8ecff, on: 0.9, size: [3, 7], power: 0.34 } });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const face = (p: Vec3[], look: Look) => g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)), look, [0, 57, 0]);
    face([low[i]!, low[j]!, top[i]!], glass);
    face([low[j]!, top[j]!, top[i]!], { ...glass, color: 0x9dbbd4, power: 0.32 });
    g.bar([low[i]![0], 57, low[i]![2]], [top[i]![0], 417, top[i]![2]], 0.7, { color: 0xffffff, light: 0xcfe6ff, power: 0.7, wash: 'even' });
    g.bar([low[j]![0], 57, low[j]![2]], [top[i]![0], 417, top[i]![2]], 0.7, { color: 0xffffff, light: 0xcfe6ff, power: 0.7, wash: 'even' });
  }
  g.in({ turn: 45 }, (s) => s.box([44, 5, 44], [0, 415, 0], { color: 0xffffff, light: 0xe8f4ff, power: 1, wash: 'even' }));
  g.cylinder(17, 17, 5, [0, 423, 0], { color: 0xb0b8c8, light: 0xd0e4ff, power: 0.7, wash: 'even' }, 16);
  g.cylinder(2.6, 0.8, 113, [0, 428, 0], { color: 0xd0d8e8, light: 0xdfeaff, power: 1, wash: 'even' }, 8);
  g.lamps([[0, 543, 0]], 0xff3b2a, 9, true);
}

/** 布魯克林大橋：兩座石塔各有兩個尖拱，主纜之外還有從塔頂放射的斜索 */
function brooklynBridge(g: Pen) {
  const stone: Look = { color: 0xb59c80, light: 0xffc68a, power: 0.6 };
  const wire: Look = { color: 0xb8bccb, light: 0xd8e2ff, power: 0.35, wash: 'even' };
  const deck: Look = { color: 0x7d6e62, light: 0xffc07a, power: 0.35, wash: 'even' };
  const half = 128;
  const end = 238;
  g.box([end * 2, 4.5, 29], [0, 36, 0], deck);
  for (const z of [-14, 14]) g.box([end * 2, 5, 0.9], [0, 40, z], { color: 0x8a7a6c, light: 0xffc88a, power: 0.35, wash: 'even' });
  for (const x of [-half, half]) {
    g.box([17, 14, 60], [x, 0, 0], stone);
    g.in({ at: [x, 12, 0], turn: 90 }, (s) => {
      s.arcade(50, 78, 8, 2, [0, 0, 0], { ...stone, power: 0.45 }, { open: 0.74, rise: 0.86, pointed: true, base: 27 });
      for (const cx of [-25, 0, 25]) s.box([5, 80, 9.6], [cx, 0, 0], { ...stone, power: 0.75 });
      s.box([57, 4, 14], [0, 76, 0], stone);
      s.box([60, 3, 17], [0, 81, 0], { ...stone, power: 0.8 });
    });
    g.lamps([[x, 101, 0]], 0xff3b2a, 5, true);
  }
  const top = 94;
  const cable = (x: number) => {
    const a = Math.abs(x);
    return a <= half ? 44 + (top - 44) * (a / half) ** 2 : top - (top - 40) * ((a - half) / (end - half)) ** 0.9;
  };
  for (const z of [-12.5, 12.5]) {
    const line = Array.from({ length: 37 }, (_, i): Vec3 => {
      const x = -end + (i * end) / 18;
      return [x, cable(x), z];
    });
    g.tube(line, 0.95, wire);
    for (let x = -end + 9; x < end; x += 9) if (Math.abs(Math.abs(x) - half) > 9) g.bar([x, 40, z], [x, cable(x), z], 0.3, wire, 3);
    for (const t of [-half, half]) for (const s of [-1, 1]) for (let k = 1; k <= 9; k++) g.bar([t, top - 2, z], [t + s * k * 9.5, 40, z], 0.32, wire, 3);
    g.lamps(line, 0xe6eeff, 2.6);
    g.string([-end, 46, z], [end, 46, z], 40, 0xffc27a, 2.4);
  }
  // 橋頭的石造錨碇
  for (const s of [-1, 1]) g.box([30, 38, 34], [s * (end - 8), -4, 0], { ...stone, power: 0.4 });
  for (let x = half + 30; x < end - 20; x += 24) for (const s of [-1, 1]) for (const z of [-10, 10]) g.box([4.5, 36, 4.5], [s * x, 0, z], { ...stone, power: 0.35 });
}

/** 自由女神像：星形堡壘、石造基座與銅綠色的長袍像 */
function liberty(g: Pen) {
  const granite: Look = { color: 0xb8a88c, light: 0xffd49a, power: 0.55 };
  const copper: Look = { color: 0x86c2ab, light: 0xb4f4da, power: 0.34, wash: 'even' };
  const star = Array.from({ length: 22 }, (_, i): Point => {
    const a = (i / 22) * Math.PI * 2;
    const r = i % 2 ? 24 : 32;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  g.in({ at: [0, 4.5, 0], lean: -90 }, (s) => s.extrude(star, 9, [0, 0, 0], { ...granite, power: 0.3, wash: 'even' }));
  g.cylinder(24, 21, 7, [0, 9, 0], granite, 4);
  g.cylinder(17, 14.5, 9, [0, 16, 0], granite, 4);
  g.cylinder(13.4, 12, 20, [0, 25, 0], granite, 4);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (const x of [-3.6, 0, 3.6]) s.box([2.2, 9, 0.6], [x, 32, 9.1], { color: 0x5a4020, light: 0xffc060, power: 0.9, wash: 'even' });
    });
  g.cylinder(14.4, 14.4, 2, [0, 45, 0], granite, 4);
  g.cylinder(11.6, 11, 3, [0, 47, 0], granite, 4);
  // 長袍：斷面有皺褶的一圈圈輪廓，往上收到肩膀
  const rows: [number, number, number][] = [[0, 6.4, 5.6], [3, 6.2, 5.2], [10, 5.6, 4.6], [17, 5.2, 4.2], [21, 4.9, 3.9], [25, 5.3, 3.8], [28, 5.4, 3.4], [30, 4.2, 2.8], [31.4, 1.7, 1.7]];
  const sides = 36;
  const ring = ([y, rx, rz]: [number, number, number]) =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * Math.PI * 2;
      const fold = 1 + (y < 26 ? 0.085 : 0.03) * Math.sin(a * 11 + y * 0.09) + 0.05 * Math.sin(a * 4 - y * 0.22);
      return [Math.cos(a) * rx * fold, y, Math.sin(a) * rz * fold];
    });
  const pos: number[] = [];
  for (let j = 1; j < rows.length; j++) {
    const [a, b] = [ring(rows[j - 1]!), ring(rows[j]!)];
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      pos.push(...a[i]!, ...b[i]!, ...a[k]!, ...a[k]!, ...b[i]!, ...b[k]!);
    }
  }
  g.in({ at: [0, 50, 0] }, (s) => {
    s.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { ...copper, wash: 'up', power: 0.5 });
    // 從左肩斜披到右腰的布
    s.tube([[4.6, 28.5, 2.6], [1, 25, 4.6], [-3, 20, 4.4], [-4.8, 15, 3]], 1, copper, { smooth: true });
    s.tube([[4.8, 26, 3], [2, 20, 4.8], [-2, 13, 5], [-4.6, 8, 3.8]], 0.8, copper, { smooth: true });
    s.cylinder(1.5, 1.4, 3, [0, 30.6, 0.2], copper, 8);
    s.mesh(new THREE.SphereGeometry(2.1, 12, 9).scale(0.92, 1.25, 1), copper, [0, 35, 0.3]);
    s.box([0.7, 1.4, 0.9], [0, 34.4, 2.2], copper);
    s.lathe([[2.3, 0], [2.7, 1.3], [2.3, 1.6]], [0, 35.9, 0.2], { ...copper, light: 0xfff0c0, power: 0.7 }, 14);
    for (let i = 0; i < 7; i++) {
      const a = ((i - 3) / 3) * 1.25;
      s.bar([Math.sin(a) * 2.4, 36.8 + Math.cos(a) * 0.6, 0.6], [Math.sin(a) * 5.8, 36.8 + Math.cos(a) * 4.6, 1], 0.32, { ...copper, light: 0xf0ffe8, power: 0.6 }, 4);
    }
    // 高舉的右手與火炬
    s.tube([[-3.8, 28.4, 0], [-5.6, 32, 0.4], [-6.2, 37, 0.4], [-6.6, 42, 0.4]], 1.25, copper, { sides: 7, smooth: true });
    s.cylinder(2.3, 1.6, 5, [-4.8, 26.6, 0], copper, 8);
    s.cylinder(0.6, 1.1, 3.4, [-6.7, 42, 0.4], copper, 8);
    s.cylinder(1.9, 1.9, 0.8, [-6.7, 45.2, 0.4], copper, 10);
    s.lathe([[1.1, 0], [1.4, 1.2], [0.8, 2.6], [0, 4]], [-6.7, 46, 0.4], { color: 0xffd060, light: 0xffb83a, power: 2.2, wash: 'even' }, 8);
    s.lamps([[-6.7, 47.6, 0.6]], 0xffc050, 16);
    // 左手抱著的石板
    s.tube([[4.4, 28, 0.4], [6.2, 23.5, 1.6], [5.4, 21.4, 4]], 1.3, copper, { sides: 6, smooth: true });
    s.in({ at: [6, 21, 3.4], tilt: -16, turn: -28 }, (t) => t.box([4.2, 7.4, 1], [0, 0, 0], { ...copper, power: 0.45 }));
  });
}

/** 曼哈頓的高樓：有的是退縮的石造樓，有的是細長的玻璃塔 */
function skyline(k: Kit, from: number, to: number, count: number, r: Point, height: Point, clear: Point[] = []) {
  const rand = k.random;
  const stone = [0x9a8a76, 0x8a7a6c, 0xa39a8c, 0x7a5e50];
  const glass = [0x3f5670, 0x4c6a80, 0x38485e];
  for (let i = 0; i < count; i++) {
    const bearing = from + ((to - from) * (i + 0.25 + rand() * 0.5)) / count;
    const far = r[0] + (r[1] - r[0]) * rand();
    const w = 26 + rand() * 22;
    const margin = (w / far) * 34;
    const h = height[0] + (height[1] - height[0]) * rand() ** 1.3;
    const kind = rand();
    if (clear.some(([a, b]) => bearing + margin > a && bearing - margin < b)) continue;
    k.at({ bearing, r: far, y: 4, turn: (rand() - 0.5) * 12 }, (g) => {
      if (kind < 0.6) {
        const look: Look = { color: stone[Math.floor(rand() * 4)]!, light: 0xffc890, power: 0.1, windows: { color: 0xffd49a, on: 0.3 + rand() * 0.25, size: [4, 4.6], power: 0.8 } };
        g.box([w * 1.25, h * 0.45, w], [0, 0, 0], look);
        g.box([w, h * 0.3, w * 0.8], [0, h * 0.45, 0], look);
        g.box([w * 0.66, h * 0.17, w * 0.6], [0, h * 0.75, 0], look);
        const crown: Look = { color: 0xd8c8a8, light: [0xffc070, 0xfff0d0, 0x8fe0c0][Math.floor(rand() * 3)]!, power: 0.75 };
        if (kind < 0.2) g.cylinder(w * 0.4, 0, h * 0.16, [0, h * 0.92, 0], crown, 4);
        else if (kind < 0.4) g.box([w * 0.4, h * 0.08, w * 0.4], [0, h * 0.92, 0], crown);
        else for (const x of [-w * 0.18, w * 0.16]) { // 屋頂的木造水塔
          g.cylinder(2.6, 2.6, 5, [x, h * 0.92 + 3, 0], { color: 0x6a4a34 }, 8);
          g.cylinder(3, 0, 2.4, [x, h * 0.92 + 8, 0], { color: 0x4a3830 }, 8);
        }
      } else {
        const look: Look = { color: glass[Math.floor(rand() * 3)]!, windows: { color: [0xe8f2ff, 0xffe2b8][Math.floor(rand() * 2)]!, on: 0.35 + rand() * 0.3, size: [4.4, 4.4], power: 0.6 } };
        const slim = kind > 0.92 ? 0.6 : 0.85;
        g.box([w * slim, h * (kind > 0.92 ? 1.3 : 1), w * slim], [0, 0, 0], look);
        if (h > 130) g.lamps([[0, h * (kind > 0.92 ? 1.3 : 1) + 3, 0]], 0xff3b2a, 5, true);
      }
    });
  }
}

export default city({
  sky: { horizon: 0x2e3f6a },
  echo: 'skyline',
  build(k) {
    // 河口在左前方：女神像在小島上，布魯克林大橋跨過河
    k.land({ from: -16, to: 252, color: 0x2a2f40 });
    k.land({ from: -45, to: -16, r: (b) => 1180 - (b + 45) * 3, color: 0x2a2f40 });
    k.land({ from: -108, to: -66, color: 0x2a2f40 });
    k.at({ bearing: -3, r: 1015, y: 4, scale: 0.9 }, empireState);
    k.at({ bearing: 13.5, r: 1000, y: 4, scale: 0.92 }, chrysler);
    k.at({ bearing: -38.5, r: 1360, y: 4, scale: 0.74 }, worldTrade);
    k.at({ bearing: -29.5, r: 1086, turn: 53, scale: 1.14 }, brooklynBridge);
    // 左端橋頭的小塊河岸
    k.at({ bearing: -39.2, r: 904 }, (g) => g.cylinder(46, 42, 6, [0, -2, 0], { color: 0x2c3a34, light: 0xffc88a, power: 0.12 }, 14));
    k.at({ bearing: -53, r: 945, turn: 6 }, (g) => g.cylinder(118, 110, 7, [0, -2, 0], { color: 0x2c3a34 }, 20));
    k.at({ bearing: -53, r: 945, y: 5, turn: 6, scale: 2 }, liberty);
    k.trees({ from: -59, to: -47, count: 26, r: [905, 1000], size: [10, 16], clear: [[-55.4, -50.6]] });
    skyline(k, -44, -15, 24, [1330, 1500], [90, 215], [[-40.9, -36.1]]);
    skyline(k, -13, 34, 26, [930, 1080], [50, 130], [[-8.5, 2.5], [10, 17]]);
    skyline(k, -13, 60, 40, [1150, 1320], [90, 230], [[-7, 1], [11, 16]]);
    skyline(k, 34, 90, 28, [930, 1100], [40, 125]);
    k.blocks({ from: -13, to: 74, count: 52, r: [1360, 1600], height: [120, 230], width: [30, 50], windows: { on: 0.35 }, beacon: true });
    k.blocks({ from: -108, to: -66, count: 24, height: [20, 70], colors: [0x6a4a40, 0x7a5a4a, 0x4a4a5a] });
    k.blocks({ from: 90, to: 252, count: 70, height: [18, 60], colors: [0x6a4238, 0x7a5044, 0x5a4a48] });
    k.trees({ from: -12, to: 90, count: 40, r: [882, 894] });
    k.trees({ from: 92, to: 250, count: 60 });
    k.quay({ from: -15, to: 250 });
    k.quay({ from: -107, to: -68 });
  },
});
