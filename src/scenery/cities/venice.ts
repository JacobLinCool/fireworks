import * as THREE from 'three';
import { city, shoreline, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const WHITE: Look = { color: 0xf0e6d6, light: 0xffe6c4, power: 0.55 };
const BRICK: Look = { color: 0xa8704e, light: 0xffb482, power: 0.4 };
const TILE: Look = { color: 0x8c4630, light: 0xff8a50, power: 0.1, wash: 'even' };
const LEAD: Look = { color: 0xa4aeb6, light: 0xd6e2ea, power: 0.4 };
const GOLD: Look = { color: 0xffd070, light: 0xffc850, power: 1.1, wash: 'even' };

/** 尖拱窗的輪廓，底邊中心在原點 */
const ogive = (w: number, h: number): Point[] => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.62], [w * 0.3, h * 0.82], [0, h], [-w * 0.3, h * 0.82], [-w / 2, h * 0.62]];

/** 只有正面的薄片。遠處看不出厚度的窗戶與花飾用它，省三角形 */
const pane = (g: Pen, outline: Point[], at: Vec3, look: Look) => g.mesh(new THREE.ShapeGeometry(new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)))), look, at);
const rect = (w: number, h: number): Point[] => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];

/** 總督宮：下層尖拱廊、上層密一倍的拱廊與四葉洞，最上面是粉白菱格的實牆 */
function dogePalace(g: Pen) {
  const w = 71.5;
  const pink: Look = { color: 0xf0c8b0, light: 0xffc4a0, power: 0.5 };
  const wall: Look = { color: 0xf2dccb, light: 0xffdcc0, power: 0.5 };
  g.box([w - 9, 22, 60], [0, 0, -36], { ...wall, power: 0.3 });
  g.box([w, 2, 7], [0, 0, -2.4], WHITE);
  for (const side of [0, 1])
    g.in(side ? { at: [-w / 2, 0, -w / 2 - 0.3], turn: -90 } : {}, (s) => {
      // 拱廊後面的暖光
      s.box([w - 3, 13, 0.6], [0, 1, -4.6], { color: 0xc07a40, light: 0xffa448, power: 0.62, wash: 'even' });
      s.arcade(w, 7.4, 1.4, 17, [0, 0.6, 0], WHITE, { open: 0.74, rise: 0.9, pointed: true });
      s.box([w + 0.6, 0.6, 2.4], [0, 7.8, 0], WHITE);
      s.arcade(w, 4.8, 1, side ? 17 : 34, [0, 8.4, 0], WHITE, { open: 0.66, rise: 0.92, pointed: true });
      const n = 34;
      for (let i = 0; !side && i <= n; i++) {
        const x = -w / 2 + (i * w) / n;
        s.cylinder(0.2, 0.2, 3.2, [x, 8.6, 0.6], WHITE, 4);
        if (i < n) s.mesh(new THREE.CircleGeometry(0.62, 8), { color: 0x8a5230, light: 0xffa448, power: 0.5, wash: 'even' }, [x + w / n / 2, 14, 0.7]);
      }
      s.box([w, 1.9, 1], [0, 13.1, 0], WHITE);
      s.box([w + 0.8, 0.6, 2], [0, 15, 0], WHITE);
      s.box([w, 9.6, 1.4], [0, 15.5, 0], wall);
      // 菱格
      const pos: number[] = [];
      const [dx, dy] = [w / 40, 9.2 / 7];
      for (let i = 0; i < 40; i++)
        for (let j = 0; j < 7; j++) {
          const [x, y] = [-w / 2 + (i + 0.5) * dx, 15.7 + (j + 0.5) * dy];
          for (const [a, b] of [[-1, 0], [0, -1], [1, 0], [-1, 0], [1, 0], [0, 1]] as const) pos.push(x + a * dx * 0.36, y + b * dy * 0.36, 0.78);
        }
      s.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: 0xd8957a, light: 0xffb090, power: 0.45 });
      for (const x of [-29, -18.5, -8.5, 8.5, 18.5, 29]) {
        s.extrude(ogive(4.4, 6.2), 0.5, [x, 16.3, 0.9], WHITE);
        s.extrude(ogive(3.2, 5.2), 0.5, [x, 16.6, 1.1], { color: 0x6a4028, light: 0xffb860, power: 0.6, wash: 'even' });
      }
      // 中央陽台與頂上的雕像
      s.box([6.4, 0.8, 3], [0, 16, 1.5], WHITE);
      s.extrude(ogive(5.6, 10.5), 1, [0, 16.6, 1], WHITE);
      s.extrude(ogive(3.4, 6), 0.6, [0, 17, 1.6], { color: 0x6a4028, light: 0xffb860, power: 0.8, wash: 'even' });
      for (const x of [-3.4, 3.4]) s.cylinder(0.6, 0.1, 13, [x, 16.6, 1.2], WHITE, 6);
      s.cylinder(0.7, 0.2, 3.6, [0, 26.6, 0.8], WHITE, 6);
      s.box([w + 0.6, 0.5, 2], [0, 25, 0], pink);
      // 屋頂邊緣的白色花飾
      for (let i = 0; !side && i <= 44; i++) pane(s, [[-0.55, 0], [0.55, 0], [0.4, 1], [0, 2.3], [-0.4, 1]], [-w / 2 + (i * w) / 44, 25.4, 0.4], WHITE);
      for (const x of [-w / 2, w / 2]) s.cylinder(0.9, 0.1, 5.4, [x, 25, 0], WHITE, 6);
    });
  // 屋頂是淺灰的鉛板，四面緩坡
  g.in({ at: [0, 25, -36], scale: [w - 3, 1, 62] }, (s) => s.cylinder(0.7071, 0.52, 6, [0, 0, 0], { ...LEAD, color: 0xb8bcc0, light: 0xe8e4dc, power: 0.36 }, 4));
}

/** 聖馬可鐘樓：紅磚塔身、白石鐘室、綠色方錐頂與金色天使 */
function campanile(g: Pen) {
  g.box([14, 3, 14], [0, 0, 0], WHITE);
  g.box([12, 49, 12], [0, 0, 0], BRICK);
  for (const turn of [0, 90, 180, 270])
    g.in({ turn }, (s) => {
      for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) s.box([1.1, 45, 0.8], [x, 2, 6.2], { ...BRICK, power: 0.62 });
      for (const x of [-4, -1.35, 1.35, 4]) s.extrude([[-0.8, 0], [0.8, 0], [0.6, 0.6], [0, 0.9], [-0.6, 0.6]], 0.5, [x, 46.4, 6.2], { ...BRICK, power: 0.62 });
      s.arcade(12.4, 9, 1, 4, [0, 51, 5.8], WHITE, { open: 0.66, rise: 0.84 });
      s.box([10.6, 5.4, 0.8], [0, 64.8, 5.7], { ...BRICK, power: 0.55 });
      s.extrude([[-2.6, 0], [2.6, 0], [2.2, 1.6], [0.8, 2.6], [0, 3.6], [-0.8, 2.6], [-2.2, 1.6]], 0.5, [0, 65.6, 6.3], { ...WHITE, power: 0.8 });
    });
  g.box([13.4, 1.6, 13.4], [0, 49.2, 0], WHITE);
  g.box([9, 9, 9], [0, 51, 0], { color: 0xc88a50, light: 0xffb860, power: 0.6, wash: 'even' });
  g.box([13.4, 1.6, 13.4], [0, 60, 0], WHITE);
  g.box([14.4, 0.9, 14.4], [0, 61.6, 0], WHITE);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    g.box([0.4, 1.8, 0.4], [-6.4 + i * 1.6, 62.5, s * 6.4], WHITE);
    g.box([0.4, 1.8, 0.4], [s * 6.4, 62.5, -6.4 + i * 1.6], WHITE);
  }
  g.box([13.4, 0.4, 13.4], [0, 64.2, 0], WHITE);
  g.box([11, 7.4, 11], [0, 63.4, 0], WHITE);
  g.box([12.4, 1, 12.4], [0, 70.8, 0], WHITE);
  g.cylinder(8, 0.5, 21.4, [0, 71.8, 0], { color: 0x6fae8c, light: 0x8ff0b8, power: 0.5 }, 4);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) g.bar([x * 5.7, 71.8, z * 5.7], [0, 93.4, 0], 0.32, WHITE);
  g.ball(0.8, [0, 93.8, 0], GOLD, 8);
  g.cylinder(0.9, 0.3, 4.2, [0, 94.4, 0], GOLD, 6);
  g.extrude([[0, 0], [1.9, 2.2], [1.6, 3], [0, 1.6], [-1.6, 3], [-1.9, 2.2]], 0.3, [0, 95, 0], GOLD);
}

/** 聖馬可大殿：五座灰藍圓頂，頂上有小燈亭 */
function basilica(g: Pen) {
  g.box([52, 21, 46], [0, 0, 0], { ...WHITE, power: 0.35 });
  g.arcade(52, 14, 2, 5, [0, 0, 24], { ...WHITE, color: 0xf0d8a8 }, { open: 0.74, rise: 0.9 });
  g.box([48, 12, 0.6], [0, 1, 21.5], { color: 0xc08a40, light: 0xffb850, power: 0.7, wash: 'even' });
  for (const [x, z, k] of [[0, 14, 1], [0, -10, 1.15], [-18, 0, 0.9], [18, 0, 0.9]] as const)
    g.in({ at: [x, 20, z], scale: k }, (s) => {
      s.cylinder(7.4, 7.4, 4, [0, 0, 0], WHITE, 20);
      s.lathe([[7.8, 4], [8.4, 7], [8, 11], [6, 15], [3, 17.4], [1.2, 18.6], [1, 19.4]], [0, 0, 0], LEAD, 20);
      s.cylinder(1, 1, 2, [0, 19, 0], WHITE, 8);
      s.lathe([[1.3, 0], [1.8, 1], [1.2, 2.4], [0.1, 3.4]], [0, 21, 0], LEAD, 8);
      s.box([0.25, 3.4, 0.25], [0, 24, 0], GOLD);
      s.box([1.6, 0.25, 0.25], [0, 26, 0], GOLD);
    });
}

/** 圖書館與監獄這種兩層拱廊的長樓 */
function arcadeHouse(g: Pen, w: number, look: Look, n: number, lit = 0.5) {
  g.box([w - 2, 15, 26], [0, 0, -14], { ...look, power: 0.25 });
  g.box([w - 2, 14, 0.5], [0, 0.4, -0.9], { color: 0x9a6636, light: 0xffa850, power: lit, wash: 'even' });
  g.arcade(w, 7.4, 1, n, [0, 0, 0], look, { open: 0.6, rise: 0.78 });
  g.box([w + 0.8, 0.7, 2], [0, 7.4, 0], look);
  g.arcade(w, 7, 1, n, [0, 8, 0], look, { open: 0.52, rise: 0.78, base: 1 });
  g.box([w + 1, 0.9, 2.2], [0, 15, 0], look);
}

function sanMarco(g: Pen) {
  g.in({ at: [24, 0, 0] }, dogePalace);
  g.in({ at: [-24, 0, -64] }, basilica);
  g.in({ at: [-40, 0, -34] }, campanile);
  g.in({ at: [-59, 0, 0] }, (s) => {
    s.in({ at: [-20, 0, 0] }, (e) => arcadeHouse(e, 44, WHITE, 11));
    for (let i = 0; i <= 11; i++) s.cylinder(0.4, 0.15, 3, [-42 + i * 4, 15.9, 0], WHITE, 5);
  });
  // 小廣場口的兩根圓柱
  for (const x of [-31, -19]) {
    g.box([3, 1.4, 3], [x, 0, 3], WHITE);
    g.cylinder(0.95, 0.8, 13, [x, 1.4, 3], { ...WHITE, color: 0xd8b8a8 }, 10);
    g.box([2.4, 1, 2.4], [x, 14.4, 3], WHITE);
    g.box([x < -25 ? 0.9 : 3, x < -25 ? 3 : 1.5, 0.9], [x, 15.4, 3], { ...GOLD, power: 0.6 });
  }
  // 嘆息橋與舊監獄
  g.in({ at: [83, 0, -2] }, (s) => arcadeHouse(s, 28, { color: 0xc8bca8, light: 0xffd8a8, power: 0.35 }, 7, 0.3));
  g.arcade(8, 9, 4, 1, [64.5, 8, -10], WHITE, { open: 0.8, rise: 0.3 });
  g.box([130, 2, 12], [10, -1.6, 4], { color: 0xb8a890, light: 0xffc890, power: 0.3 });
}

/** 安康聖母教堂：八角堂、鼓座旁成對的大渦卷、大圓頂，後面還有小圓頂與兩座鐘塔 */
function salute(g: Pen) {
  const wall: Look = { ...WHITE, power: 0.42 };
  const bright: Look = { ...WHITE, power: 0.72 };
  for (let i = 0; i < 4; i++) g.cylinder(29 - i * 1.6, 29 - i * 1.6, 1, [0, i, 0], WHITE, 8);
  g.in({ turn: 22.5 }, (o) => {
    o.cylinder(21, 21, 22, [0, 4, 0], wall, 8);
    o.cylinder(22.6, 22.6, 1.4, [0, 26, 0], bright, 8);
    o.cylinder(14.6, 14.6, 14, [0, 27, 0], wall, 8);
    o.cylinder(16, 16, 1.4, [0, 41, 0], bright, 8);
  });
  for (let i = 0; i < 8; i++)
    g.in({ turn: i * 45 }, (s) => {
      // 每一面都是一座小神殿的立面
      s.box([11, 17, 2], [0, 4, 19.6], wall);
      for (const x of [-4.6, -2.6, 2.6, 4.6]) s.cylinder(0.7, 0.6, 15, [x, 4, 21], bright, 6);
      s.extrude([[-6.4, 0], [6.4, 0], [0, 4]], 3, [0, 20.6, 20], bright);
      s.extrude([[-2, 0], [2, 0], [2, 8], [1.4, 9.6], [0, 10.4], [-1.4, 9.6], [-2, 8]], 0.6, [0, 5, 20.8], { color: 0x8a5a30, light: 0xffb050, power: 0.7, wash: 'even' });
      s.extrude([[-1.6, 0], [1.6, 0], [1.6, 6], [0, 7.6], [-1.6, 6]], 0.6, [0, 30, 13.8], { color: 0x7a5030, light: 0xffc070, power: 0.6, wash: 'even' });
      s.cylinder(0.6, 0.2, 5, [0, 24, 20.4], bright, 6);
    });
  // 朝水面的一面是凱旋門式的主立面，比其他幾面高大
  g.in({ turn: -45 }, (s) => {
    s.box([19, 21, 3], [0, 4, 20.6], wall);
    for (const x of [-8.4, -5.4, 5.4, 8.4]) s.cylinder(0.95, 0.8, 18.6, [x, 4, 22.6], bright, 8);
    s.box([20.4, 1.8, 4.6], [0, 22.6, 21.4], bright);
    s.extrude([[-10.6, 0], [10.6, 0], [0, 6]], 4, [0, 24.4, 21.4], bright);
    s.extrude([[-3.4, 0], [3.4, 0], [3.4, 11], [2.4, 13.4], [0, 14.4], [-2.4, 13.4], [-3.4, 11]], 0.6, [0, 4, 22.3], { color: 0x8a5a30, light: 0xffb050, power: 0.7, wash: 'even' });
    for (const [x, y] of [[-9.6, 24.4], [0, 30.4], [9.6, 24.4]] as const) s.cylinder(0.8, 0.3, 4.4, [x, y, 21.4], bright, 6);
  });
  // 渦卷：在八個角上，每處一對
  for (let i = 0; i < 8; i++)
    for (const off of [-6, 6])
      g.in({ turn: i * 45 + 22.5 + off }, (s) =>
        s.in({ at: [0, 28.4, 18.2], turn: 90 }, (v) => {
          for (const [r, z] of [[4.2, 1.8], [2.6, 2.4], [1.1, 3]] as const) v.in({ at: [0, 3.6, 0], lean: 90 }, (c) => c.cylinder(r, r, z, [0, -z / 2, 0], r === 2.6 ? { ...wall, power: 0.25 } : bright, 14));
          v.extrude([[-2, 0], [3.8, 4], [4.6, 11.6], [2.8, 11.6], [0.4, 7], [-3.8, 4]], 1.6, [0, 0, 0], bright);
        }),
      );
  g.lathe([[15, 0], [15, 2], [14.4, 7], [12.4, 12.4], [9, 16.6], [5, 19.2], [3.4, 19.8]], [0, 42.4, 0], LEAD, 32);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.tube(([[15.2, 2], [14.6, 7], [12.6, 12.4], [9.2, 16.8], [5, 19.4]] as const).map(([r, y]): Vec3 => [Math.cos(a) * r, 42.4 + y, Math.sin(a) * r]), 0.3, { ...LEAD, power: 0.7 }, { sides: 3 });
  }
  g.lathe([[3.8, 0], [3.8, 0.8], [2.4, 1], [2.4, 6], [3, 6.6], [2.4, 8], [0.7, 10.4], [0.3, 14]], [0, 62, 0], bright, 10);
  g.lamps([[0, 77, 0]], 0xffe0a0, 3);
  // 後方的聖壇
  g.in({ at: [0, 0, -34] }, (s) => {
    s.box([34, 27, 26], [0, 0, 0], { ...wall, power: 0.3 });
    s.cylinder(10, 10, 9, [0, 27, 0], wall, 16);
    s.lathe([[10.6, 0], [10.4, 3], [8.4, 8], [4.6, 11.4], [1.4, 12.6], [1.4, 16], [0.2, 19]], [0, 36, 0], LEAD, 24);
    for (const x of [-15, 15]) {
      s.box([6, 46, 6], [x, 0, -10], wall);
      s.lathe([[3.6, 0], [3.8, 2], [2.4, 5], [0.8, 7], [0.1, 10]], [x, 46, -10], LEAD, 10);
    }
  });
}

/** 里阿爾托橋：單一大石拱，橋面兩側是往中央升高的拱廊 */
function rialto(g: Pen) {
  const stone: Look = { ...WHITE, power: 0.42 };
  const n = 16;
  const half = 25;
  const deck = (x: number) => 3.4 + 7.4 * (1 - Math.abs(x) / half) ** 0.92;
  const arch = Array.from({ length: n + 1 }, (_, i): Point => {
    const x = -15 + (30 * i) / n;
    return [x, Math.sqrt(Math.max(0, 1 - (x / 15.01) ** 2)) * 7.6 + 0.2];
  });
  g.extrude([[-half, -2], [-15, -2], ...arch, [15, -2], [half, -2], [half, deck(half)], [0, deck(0)], [-half, deck(-half)]], 20, [0, 0, -8], stone);
  g.tube(arch.map(([x, y]): Vec3 => [x, y, 2.2]), 0.6, { ...stone, power: 0.7 });
  for (const z of [2.2, -5]) {
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = s * (4.7 + i * 3);
        const y = deck(x) - 0.8;
        g.arcade(3, 5.2, 0.8, 1, [x, y, z], stone, { open: 0.72, rise: 0.86 });
        g.box([2.3, 4.2, 0.3], [x, y + 0.4, z - 1.8], { color: 0xb07038, light: 0xffa850, power: 0.65, wash: 'even' });
        g.box([3.1, 0.5, 1.6], [x, y + 5.2, z], stone);
        g.in({ at: [x, y + 5.6, z - 2], tilt: -s * 17 }, (r) => r.box([3.2, 0.4, 5], [0, 0, 0], TILE));
      }
    // 橋頂的大拱門
    g.arcade(6.2, 8.4, 1.4, 1, [0, deck(0) - 0.8, z], stone, { open: 0.62, rise: 0.84 });
    g.extrude([[-3.8, 0], [3.8, 0], [0, 2.4]], 2, [0, deck(0) + 7.6, z], stone);
  }
  g.lamps(Array.from({ length: 15 }, (_, i): Vec3 => [-21 + i * 3, deck(-21 + i * 3) - 0.4, 3]), 0xffd090, 2.2);
}

/** 聖喬治馬焦雷教堂：白色神廟立面、圓頂與紅磚鐘塔 */
function sanGiorgio(g: Pen) {
  g.box([30, 22, 60], [0, 0, -31], { color: 0xb87050, light: 0xffa870, power: 0.3 });
  g.box([44, 13, 50], [0, 0, -31], { color: 0xb87050, light: 0xffa870, power: 0.3 });
  g.extrude([[-23, 0], [23, 0], [23, 11], [12, 17], [-12, 17], [-23, 11]], 1.4, [0, 0, 0], WHITE);
  g.box([22, 21, 2], [0, 0, 0.4], WHITE);
  for (const x of [-9, -4.4, 4.4, 9]) g.cylinder(1.2, 1, 19, [x, 2, 1.8], { ...WHITE, power: 0.8 }, 8);
  g.box([24, 1.6, 3], [0, 21, 0.6], WHITE);
  g.extrude([[-12.4, 0], [12.4, 0], [0, 6]], 3, [0, 22.6, 0.6], { ...WHITE, power: 0.7 });
  g.box([4, 9, 0.5], [0, 2, 1.7], { color: 0x5a3820, light: 0xffa850, power: 0.7 });
  g.cylinder(8, 8, 8, [0, 22, -36], WHITE, 20);
  g.lathe([[8.6, 0], [8.4, 3], [6.4, 7.4], [3, 10], [1.4, 10.6], [1.4, 14], [0.2, 17]], [0, 30, -36], LEAD, 24);
  g.in({ at: [26, 0, -42] }, (s) => {
    s.box([8, 42, 8], [0, 0, 0], BRICK);
    s.box([8.8, 1, 8.8], [0, 42, 0], WHITE);
    for (const turn of [0, 90]) s.in({ turn }, (e) => e.arcade(8, 8, 7.8, 2, [0, 43, 0], WHITE, { open: 0.6 }));
    s.box([9, 1, 9], [0, 51, 0], WHITE);
    s.lathe([[4, 0], [3.8, 3], [0.2, 14]], [0, 52, 0], { color: 0x7aa890, light: 0x90e8c0, power: 0.4 }, 12);
  });
}

/** 水中直接立起的宮殿：中央一組尖拱窗、兩側單窗、水門與紅瓦頂 */
function palazzo(k: Kit, bearing: number, w: number, r: number) {
  const rand = k.random;
  const colors = [0xc08058, 0xd8a468, 0xe0c098, 0xb8705c, 0xd8b0a4, 0xe8dcc8, 0xc89868];
  const lights = [0xffac74, 0xffbc78, 0xffd4a8, 0xff9c80, 0xffc0ac, 0xffe4c4, 0xffb878];
  const i = Math.floor(rand() * colors.length);
  const h = 32 + rand() * 18;
  const floors = 3;
  const lit: Look = { color: 0xe09848, light: 0xffc060, power: 0.85, wash: 'even' };
  const dark: Look = { color: 0x3a2a26 };
  k.at({ bearing, r, y: -1 }, (g) => {
    g.box([w, h, 26], [0, 0, -13], { color: colors[i], light: lights[i], power: 0.2 + rand() * 0.16 });
    g.box([w + 0.4, 3, 0.8], [0, 0, 0.2], { ...WHITE, power: 0.35 });
    g.cylinder(w * 0.74, w * 0.3, 6, [0, h, -13], TILE, 4);
    pane(g, ogive(4.6, 8), [0, 1, 0.5], { ...lit, power: 0.6 });
    for (let f = 1; f < floors; f++) {
      const y = 2 + (f * (h - 4)) / floors;
      const wh = (h / floors) * 0.66;
      pane(g, rect(w, 0.6), [0, y - 1.2, 0.2], { ...WHITE, power: 0.4 });
      const on = rand() < 0.75;
      for (let c = 0; c < 4; c++) pane(g, ogive(2.2, wh), [-4.2 + c * 2.8, y, 0.3], on ? lit : dark);
      for (let c = 0; c < 5; c++) pane(g, rect(0.6, wh * 0.7), [-5.6 + c * 2.8, y, 0.5], WHITE);
      g.box([12, 1.5, 1.6], [0, y - 1.4, 0.8], { ...WHITE, power: 0.45 });
      for (const s of [-1, 1]) for (const x of w > 28 ? [0.32, 0.44] : [0.38]) pane(g, ogive(2.2, wh), [s * w * x, y, 0.3], rand() < 0.45 ? lit : dark);
    }
    // 威尼斯特有的喇叭口煙囪
    const cx = (rand() - 0.5) * w * 0.7;
    g.cylinder(0.9, 0.9, 6, [cx, h + 1, -5], { color: colors[i] }, 6);
    g.cylinder(0.9, 1.9, 2.6, [cx, h + 7, -5], { color: colors[i] }, 6);
  });
}

/** 貢多拉：細長彎翹的黑船身，船首有梳狀鐵飾 */
function gondola(g: Pen) {
  const hull: Look = { color: 0x1c1c26, light: 0x6a78c0, power: 0.12, wash: 'even' };
  g.extrude([[-10, 3.4], [-8.4, 1], [-4, -0.4], [4, -0.4], [8.2, 1], [10.4, 4.6], [8.2, 2.4], [4, 1.1], [-4, 1.1], [-8.2, 2]], 2.4, [0, 0, 0], hull);
  g.box([6.4, 0.7, 2.6], [-0.5, 1, 0], { color: 0x3454b0, light: 0x4a70ff, power: 0.3, wash: 'even' });
  g.box([0.4, 3, 0.4], [10.3, 2.6, 0], { color: 0xdfe6f0, light: 0xe0ecff, power: 0.6, wash: 'even' });
  g.lamps([[9.6, 5.8, 0]], 0xffb060, 2);
}

export default city({
  sky: { horizon: 0x2b3a68 },
  echo: 'open',
  build(k) {
    const ground = { color: 0x3a3432, height: 2.2 };
    const edge = (b: number) => shoreline(b) + 8;
    k.land({ from: -24.6, to: 42, r: edge, ...ground });
    k.land({ from: 74, to: 325, r: edge, ...ground });
    k.land({ from: -38, to: -21, r: 1240, ...ground });
    k.at({ bearing: 57, r: 985 }, (g) => g.in({ scale: [1.35, 1, 0.72] }, (s) => s.cylinder(118, 114, 3.4, [0, -1.4, 0], { color: 0x3a3432, light: 0xffc890, power: 0.12 }, 28)));
    k.land({ from: 40, to: 76, r: 1700, ...ground }); // 潟湖對岸的麗都島

    k.at({ bearing: -1.5, r: 930, y: 1.5, scale: 3.05 }, sanMarco);
    k.at({ bearing: 28, r: 935, y: 1, turn: 38, scale: 2.05 }, salute);
    k.at({ bearing: -30, r: 905, y: -1, scale: 3.2 }, rialto);
    k.at({ bearing: 57, r: 925, y: 1.5, turn: -14, scale: 1.9 }, sanGiorgio);
    k.trees({ from: 50, to: 65, count: 12, r: [1010, 1060], y: 2, kind: 'cypress', size: [18, 30] });

    // 緊鄰水邊的宮殿一間接一間
    const row = (from: number, to: number) => {
      for (let b = from; b < to; ) {
        const w = 22 + k.random() * 14;
        const a = ((w / (shoreline(b) + 2)) * 180) / Math.PI;
        if (b + a < to) palazzo(k, b + a / 2, w, shoreline(b) + 2);
        b += a * 1.03;
      }
    };
    row(-94, -36);
    row(-24.2, -16);
    row(17, 23.6);
    row(32.4, 41.5);
    row(75, 90);
    // 大運河往後延伸，兩岸也是宮殿
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.at({ bearing: -30 + s * (5.2 - i * 0.55), r: 990 + i * 62, turn: -s * 78 }, (g) => g.box([44, 38, 20], [0, -1, 0], { color: 0xc88858, light: 0xffa860, power: 0.25, windows: { on: 0.6, size: [6, 10] } }));
    const houses = { colors: [0xb8674a, 0xc89058, 0xa85848, 0xd0a888, 0xb87858], light: 0xffa060, power: 0.1, roof: 'hip' as const, roofColor: 0x7a3c2a, windows: { color: 0xffcc80, on: 0.4, size: [5.5, 8] as const, power: 0.8 } };
    k.blocks({ from: -100, to: 42, count: 90, r: [940, 1080], height: [26, 46], width: [22, 38], clear: [[-36, -24.5], [-16, 16], [23.5, 32.5]], ...houses });
    k.blocks({ from: 14, to: 41, count: 22, r: [1090, 1190], height: [30, 48], width: [24, 38], ...houses });
    k.blocks({ from: -14, to: 14, count: 16, r: [1160, 1260], height: [26, 40], width: [26, 40], ...houses });
    k.blocks({ from: -38, to: -21, count: 14, r: [1250, 1330], height: [26, 44], ...houses });
    k.blocks({ from: 75, to: 260, count: 74, r: [900, 1250], height: [22, 42], width: [20, 36], ...houses });
    k.blocks({ from: 41, to: 75, count: 26, r: [1710, 1790], height: [12, 30], ...houses });
    // 遠處的教堂鐘塔
    for (const [b, r, h] of [[-19, 1090, 92], [-44, 1010, 104], [-62, 1060, 88], [-83, 1000, 110], [12, 1180, 86], [38, 1040, 96], [88, 990, 100]] as const)
      k.at({ bearing: b, r, y: 2 }, (g) => {
        g.box([13, h, 13], [0, 0, 0], BRICK);
        g.box([15, 2, 15], [0, h, 0], WHITE);
        for (const turn of [0, 90]) g.in({ turn }, (s) => s.arcade(13, 14, 12.6, 2, [0, h + 2, 0], WHITE, { open: 0.6 }));
        g.box([15, 2, 15], [0, h + 16, 0], WHITE);
        g.cylinder(9, 0.5, 20, [0, h + 18, 0], TILE, 4);
      });
    // 貢多拉與繫船的木樁，低矮
    const pole: Look = { color: 0x8a6a4a, light: 0xffb070, power: 0.3 };
    for (const [b, r, n] of [[-9, 800, 5], [5, 815, 6], [20, 790, 4], [-24, 800, 3], [-46, 810, 4], [40, 800, 3]] as const)
      for (let i = 0; i < n; i++) {
        k.at({ bearing: b + i * 0.75, r, turn: 70 + k.random() * 12, y: 0.4, scale: 1.5 }, gondola);
        k.at({ bearing: b + i * 0.75 + 0.36, r: r + 14 }, (g) => {
          g.cylinder(0.9, 0.8, 13, [0, -2, 0], pole, 6);
          g.cylinder(1, 1, 1.6, [0, 9.6, 0], { color: 0xe8e0d0, light: 0xffffff, power: 0.4 }, 6);
        });
      }
    k.at({ bearing: 12, r: 650, turn: 35, y: 0.4, scale: 1.5 }, gondola);
    k.at({ bearing: -14, r: 680, turn: -30, y: 0.4, scale: 1.5 }, gondola);
    // 航道上的三腳木樁
    for (const [b, r] of [[-20, 720], [16, 720], [32, 740], [48, 730], [-38, 740], [62, 760]] as const)
      k.at({ bearing: b, r }, (g) => {
        for (const a of [0, 2.1, 4.2]) g.bar([Math.cos(a) * 2.6, -2, Math.sin(a) * 2.6], [Math.cos(a) * 0.5, 10, Math.sin(a) * 0.5], 0.8, pole, 5);
        g.lamps([[0, 12, 0]], 0xffd890, 3.4);
      });
    k.quay({ from: -14, to: 15, r: 868, y: 9, step: 1.3, color: 0xffb8c8, size: 2.8 });
    k.quay({ from: 100, to: 260, y: 8 });
  },
});
