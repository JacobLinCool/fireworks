import * as THREE from 'three';
import { city, type Kit, type Look, type Pen, type Point, type Vec3 } from '../kit';

const TRAV: Look = { color: 0xdcc29a, light: 0xffc070, power: 0.42 };
const EDGE: Look = { color: 0xecd4a8, light: 0xffc880, power: 0.62 };
const GLOW: Look = { color: 0xe09c44, light: 0xffaa40, power: 0.72, wash: 'even' };
const LEAD: Look = { color: 0xa8acae, light: 0xe0e0dc, power: 0.4 };
const TILE = 0x7c4430;

/** 一格有拱洞的牆：只做正面與洞的內緣，比兩面都做省一半以上 */
function archBay(g: Pen, w: number, h: number, look: Look, open = 0.6, rise = 0.78) {
  const half = (w * open) / 2;
  const spring = h * rise - half;
  const arc = Array.from({ length: 7 }, (_, i): Point => [Math.cos((i / 6) * Math.PI) * half, spring + Math.sin((i / 6) * Math.PI) * half]);
  const outline: Point[] = [[half, 0], [w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0], [-half, 0], ...arc.slice().reverse()];
  g.mesh(new THREE.ShapeGeometry(new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)))), look);
  const pos: number[] = [];
  const edge: Point[] = [[half, 0], ...arc, [-half, 0]];
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1]!, edge[i]!];
    pos.push(...a, 0, ...b, 0, ...a, -3, ...a, -3, ...b, 0, ...b, -3);
  }
  g.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { ...GLOW, power: 0.6 });
}

/** 競技場：外圈三層拱廊加頂層實牆，只留下左側；右邊露出較矮的內圈 */
function colosseum(g: Pen) {
  const n = 80;
  const ring = (rx: number, rz: number, i: number, draw: (s: Pen, w: number) => void) => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * rx, Math.sin(a) * rz];
    const w = ((Math.PI * 2) / n) * Math.hypot(Math.sin(a) * rx, Math.cos(a) * rz) * 1.02;
    g.in({ at: [x, 0, z], turn: (Math.atan2(Math.cos(a) / rx, Math.sin(a) / rz) * 180) / Math.PI }, (s) => draw(s, w));
  };
  const H = [11.5, 12, 11.8, 13.6] as const;
  // 外圈：從正面偏左繞到左後方。越上面的樓層，缺口越往左退
  const last = [19.3, 20.3, 21.8, 22.8];
  const end = [54, 52, 50, 48];
  for (let i = 19; i < 54; i++) {
    const front = i < 46;
    let y = 0;
    for (let f = 0; f < 4; f++) {
      const h = H[f]!;
      if (i >= last[f]! && i < end[f]!)
        ring(94, 78, i, (s, w) =>
          s.in({ at: [0, y, 0] }, (p) => {
            if (f < 3) {
              archBay(p, w, h, { ...TRAV, power: 0.46 - f * 0.05 }, 0.6, 0.76);
              if (front) p.cylinder(0.75, 0.65, h - 1.2, [-w / 2, 0, 0.3], EDGE, 5);
            } else {
              p.box([w, h, 2.4], [0, 0, -1.2], { ...TRAV, power: 0.4 });
              if (front) {
                p.box([0.8, h - 1, 0.6], [-w / 2, 0, 0.2], EDGE);
                if (i % 2) p.box([1.8, 2.4, 0.3], [0, 4, 0.1], { color: 0x3a2818 });
                p.box([1, 0.9, 1.4], [-w / 4, 9, 0.5], EDGE);
                p.box([1, 0.9, 1.4], [w / 4, 9, 0.5], EDGE);
              }
            }
            p.box([w, 1.1, 1.7], [0, h - 1.1, 0.2], EDGE);
          }),
        );
      y += h;
    }
  }
  // 斷口的斜磚牆，由頂層一階階斜到地面
  ring(92.8, 76.8, 20.7, (s) => s.extrude([[-14, 0], [7, 0], [5.4, 10], [2.6, 14], [1.4, 23], [-3.6, 27], [-5, 35.4], [-10, 40], [-13, 47.6]], 3, [0, 0, 0], { ...TRAV, color: 0xc8a47c, power: 0.4 }));
  // 內圈：兩層拱廊，第三層只剩殘牆，高低不齊
  for (let i = 0; i < n; i++) {
    const seen = i < 44 || i > 74;
    ring(82, 66, i, (s, w) => {
      if (!seen) {
        s.box([w, 26, 1.5], [0, 0, 0], { ...TRAV, power: 0.35 });
        return;
      }
      archBay(s, w, 11.5, { ...TRAV, color: 0xc89a70, power: 0.44 }, 0.62, 0.78);
      s.box([w, 0.9, 1.4], [0, 11, 0.2], EDGE);
      s.in({ at: [0, 11.9, 0] }, (p) => archBay(p, w, 11.6, { ...TRAV, color: 0xc89a70, power: 0.36 }, 0.6, 0.76));
      s.box([w, 0.9, 1.4], [0, 23.4, 0.2], EDGE);
      const top = 3.5 + Math.abs(Math.sin(i * 1.7) + Math.sin(i * 0.61)) * 2.2;
      s.box([w * 1.02, top, 2.2], [0, 24.2, -1.2], { ...TRAV, color: 0xc49c74, power: 0.34 });
      if (i % 3 === 0) s.box([w * 0.5, 0.2, 0.4], [0, 25, 0.1], { color: 0x3a2818 });
    });
  }
  // 拱洞後面的暖光與階梯看臺
  const oval = (rx: number, rz: number, y: number, h: number, look: Look, out = 0) => g.in({ at: [0, y, 0], scale: [1, 1, rz / rx] }, (s) => s.mesh(new THREE.CylinderGeometry(rx + out, rx, h, 48, 1, true).translate(0, h / 2, 0), look));
  oval(76, 61, 0, 25, { ...GLOW, power: 0.7 });
  oval(48, 33, 4, 20, { color: 0x9a7450, light: 0xffa050, power: 0.3 }, 28);
  // 外圈樓層裡的光，只在外圈還在的那一側
  for (let i = 22; i < 52; i++) ring(89.5, 73.5, i, (s, w) => s.box([w * 1.06, 34, 0.4], [0, 0, 0], { ...GLOW, power: 0.62 }));
  g.in({ scale: [1, 1, 0.84] }, (s) => s.cylinder(112, 112, 0.8, [0, -0.6, 0], { color: 0x6a5a48, light: 0xffb060, power: 0.16, wash: 'even' }, 40));
}

/** 君士坦丁凱旋門：一大兩小三個拱 */
function triumphArch(g: Pen) {
  for (const [x, w, open, rise] of [[0, 10, 0.66, 0.82], [-7.8, 5.8, 0.58, 0.54], [7.8, 5.8, 0.58, 0.54]] as const) g.arcade(w, 14, 7, 1, [x, 0, 0], EDGE, { open, rise });
  g.box([22.6, 1.2, 8.4], [0, 14, 0], EDGE);
  g.box([21, 5.6, 7], [0, 15.2, 0], TRAV);
  g.box([22.4, 0.9, 8.2], [0, 20.8, 0], EDGE);
  for (const x of [-10.2, -5.2, 5.2, 10.2]) {
    g.cylinder(0.55, 0.48, 10.5, [x, 3, 4.6], EDGE, 8);
    g.box([1.5, 3, 1.8], [x, 0, 4.4], EDGE);
    g.box([1, 4.4, 1], [x, 15.4, 4], EDGE);
  }
}

/** 聖伯多祿大殿：巨柱立面、屋頂聖像與米開朗基羅的大圓頂，前方是弧形柱廊 */
function stPeter(g: Pen) {
  const wall: Look = { color: 0xd8c4a0, light: 0xffc27a, power: 0.4 };
  const bright: Look = { color: 0xf0e0c0, light: 0xffd49a, power: 0.6 };
  g.box([114, 34, 16], [0, 0, 0], wall);
  g.box([90, 40, 130], [0, 0, -72], { ...wall, power: 0.25 });
  for (const x of [-52, -43, -31, -20.5, 20.5, 31, 43, 52]) g.box([3, 29, 1.6], [x, 1, 8.4], bright);
  for (const x of [-14.5, -5.4, 5.4, 14.5, -25.6, 25.6]) g.cylinder(1.6, 1.4, 28, [x, 1.6, 9.8], bright, 10);
  g.box([116, 3.4, 18], [0, 30.6, 0.6], bright);
  g.extrude([[-17.5, 0], [17.5, 0], [0, 7]], 5, [0, 34, 8], bright);
  g.box([112, 9.6, 15], [0, 34, 0], wall);
  g.box([114, 1.2, 17], [0, 43.6, 0], bright);
  // 門廊與窗
  for (const x of [-37, -10, 0, 10, 37]) {
    const big = Math.abs(x) > 20;
    g.extrude(big ? [[-3.4, 0], [3.4, 0], [3.4, 11], [2.2, 14], [0, 15], [-2.2, 14], [-3.4, 11]] : [[-2.8, 0], [2.8, 0], [2.8, 12], [-2.8, 12]], 0.5, [x, 1, 8.2], { ...GLOW, power: 0.6 });
  }
  for (const x of [-47.5, -37, -25.6 + 5, -10, 0, 10, 20.6, 37, 47.5]) {
    g.box([3.4, 6, 0.5], [x, 19, 8.2], { ...GLOW, color: 0x8a5a30, power: 0.4 });
    g.box([5, 1, 1.2], [x, 25.6, 8.4], bright);
    g.box([3.2, 4.4, 0.5], [x, 37, 7.7], { color: 0x5a4430 });
  }
  // 十三尊聖像與兩端的時鐘
  for (let i = 0; i < 13; i++) {
    const x = -45 + i * 7.5;
    g.cylinder(0.95, 0.6, 4.4, [x, 44.8, 6], bright, 6);
    g.ball(0.6, [x, 49.8, 6], bright, 6);
  }
  for (const s of [-1, 1]) {
    g.in({ at: [s * 51, 47.6, 6.6], lean: 90 }, (c) => c.cylinder(2.7, 2.7, 1, [0, 0, 0], { color: 0xfff0d0, light: 0xffe8c0, power: 0.7, wash: 'even' }, 16));
    g.box([8.6, 2, 3], [s * 51, 44.4, 6], bright);
    g.extrude([[-3.6, 0], [3.6, 0], [0, 3.4]], 2, [s * 51, 50, 6], bright);
  }
  // 大圓頂：雙柱環繞的鼓座、十六道肋、燈亭
  g.in({ at: [0, 0, -78] }, (s) => {
    const r = 27;
    s.cylinder(r + 3, r + 3, 14, [0, 40, 0], wall, 32);
    s.cylinder(r - 2, r - 2, 18, [0, 54, 0], { ...GLOW, color: 0xc89860, power: 0.32 }, 32);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      s.in({ turn: i * 22.5 + 11.25 }, (e) => {
        e.box([4.6, 15.5, 4.4], [0, 54, r - 0.6], wall);
        for (const x of [-1.5, 1.5]) e.cylinder(0.85, 0.75, 14.5, [x, 54, r + 2], bright, 6);
        e.box([5.6, 1.8, 6], [0, 69, r], bright);
      });
      const line = ([[r, 0], [r * 0.985, 6], [r * 0.92, 13], [r * 0.79, 20.5], [r * 0.6, 27], [r * 0.36, 32], [r * 0.2, 34]] as const).map(([p, y]): Vec3 => [Math.cos(a) * (p + 0.3), 77 + y, Math.sin(a) * (p + 0.3)]);
      s.tube(line, 0.75, { ...LEAD, color: 0xd8dce0, power: 0.62 }, { sides: 3 });
      // 圓頂上三圈老虎窗
      for (const [k, y] of [[0.965, 85], [0.83, 95.6]] as const) {
        const b = a + Math.PI / 16;
        s.in({ at: [Math.cos(b) * r * k, y, Math.sin(b) * r * k], turn: 90 - (b * 180) / Math.PI }, (w) => w.box([1.6, 2.2, 2], [0, 0, 0], { ...GLOW, power: 0.5 }));
      }
    }
    s.cylinder(r + 1.6, r + 1.6, 1.6, [0, 70.6, 0], bright, 32);
    s.cylinder(r, r, 5, [0, 72, 0], wall, 32);
    s.lathe([[r, 0], [r * 0.985, 6], [r * 0.92, 13], [r * 0.79, 20.5], [r * 0.6, 27], [r * 0.36, 32], [r * 0.2, 34]], [0, 77, 0], LEAD, 32);
    s.cylinder(5.8, 5.8, 1.4, [0, 110.6, 0], bright, 16);
    s.cylinder(3, 3, 9, [0, 112, 0], GLOW, 12);
    for (let i = 0; i < 10; i++) s.cylinder(0.5, 0.5, 9, [Math.cos(i * 0.628) * 4.2, 112, Math.sin(i * 0.628) * 4.2], bright, 5);
    s.lathe([[5, 0], [4.6, 1.4], [2.4, 4], [1, 9], [0.5, 10]], [0, 121, 0], bright, 12);
    s.ball(1.4, [0, 132, 0], { ...GLOW, color: 0xffd070, power: 1 }, 8);
    s.box([0.6, 5, 0.6], [0, 133, 0], bright);
    s.box([3, 0.6, 0.6], [0, 136, 0], bright);
  });
  for (const x of [-32, 32]) g.in({ at: [x, 40, -44] }, (s) => {
    s.cylinder(9, 9, 7, [0, 0, 0], wall, 8);
    s.cylinder(7.4, 7.4, 8, [0, 7, 0], wall, 12);
    for (let i = 0; i < 8; i++) s.cylinder(0.7, 0.6, 8, [Math.cos(i * 0.785) * 8, 7, Math.sin(i * 0.785) * 8], bright, 5);
    s.lathe([[8.6, 0], [8.2, 3], [6.2, 7], [3, 9.6], [1.6, 10.2], [1.6, 13], [0.2, 16]], [0, 15, 0], LEAD, 16);
  });
  // 弧形柱廊與方尖碑
  for (const s of [-1, 1]) {
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * 2.5 - 1.45;
      const [x, z] = [s * (62 + Math.cos(a) * 50), 50 + Math.sin(a) * 30];
      const turn = (Math.atan2(s * Math.cos(a) * 30, Math.sin(a) * 50) * 180) / Math.PI;
      g.in({ at: [x, 0, z], turn }, (e) => {
        for (const d of [-2.6, 2.6]) e.cylinder(0.95, 0.85, 13, [0, 0, d], bright, 6);
        e.box([6.4, 2.4, 7.4], [0, 13, 0], bright);
        if (i % 2) e.cylinder(0.7, 0.4, 3.4, [0, 15.4, 2], bright, 5);
      });
    }
    g.box([5, 13, 14], [s * 60, 0, 13], { ...wall, power: 0.3 });
  }
  g.cylinder(2, 1.2, 26, [0, 6, 56], bright, 4);
  g.box([6, 6, 6], [0, 0, 56], bright);
  g.lamps([[0, 35, 56]], 0xffd890, 3);
}

/** 聖天使堡：方形城基、圓柱主體、最上面的方樓與展翅的天使 */
function angelCastle(g: Pen) {
  const wall: Look = { color: 0xc8904e, light: 0xffa03c, power: 0.5 };
  g.box([88, 13, 84], [0, 0, 0], { ...wall, power: 0.36 });
  for (const [x, z] of [[-44, 42], [44, 42], [-44, -42], [44, -42]] as const) {
    g.cylinder(11, 10.4, 15, [x, 0, z], wall, 8);
    g.cylinder(11.6, 11.6, 1.4, [x, 15, z], EDGE, 8);
  }
  g.box([90, 1.4, 86], [0, 13, 0], EDGE);
  g.cylinder(33, 32, 20, [0, 12, 0], wall, 36);
  g.cylinder(33.4, 33.4, 1.6, [0, 31, 0], EDGE, 36);
  for (let i = 0; i < 40; i++) g.in({ turn: i * 9 }, (s) => {
    s.box([1.6, 3.4, 2], [0, 28.4, 33], EDGE);
    if (i % 2) s.box([3.2, 2.6, 1.2], [0, 34, 32.6], wall);
  });
  g.cylinder(33, 33, 2.4, [0, 32.4, 0], wall, 36);
  g.box([32, 13, 30], [0, 33, 0], wall);
  for (const x of [-10, -3.4, 3.4, 10]) g.box([2.6, 5, 0.5], [x, 37, 15.2], GLOW);
  g.box([34, 1.2, 32], [0, 46, 0], EDGE);
  g.box([20, 8, 18], [0, 47, 0], wall);
  g.box([21.6, 1, 19.6], [0, 55, 0], EDGE);
  g.box([6, 4, 5], [0, 56, 0], EDGE);
  const bronze: Look = { color: 0xb8c8b0, light: 0xf0f4d8, power: 0.85 };
  g.cylinder(1.6, 0.7, 6.4, [0, 60, 0], bronze, 7);
  g.ball(0.8, [0, 67, 0], bronze, 6);
  g.extrude([[0, 0], [2.4, 1.8], [5.4, 5.6], [2.2, 3.8], [0, 2.4], [-2.2, 3.8], [-5.4, 5.6], [-2.4, 1.8]], 0.5, [0, 62.6, -0.8], bronze);
}

/** 聖天使橋：石拱橋，兩側欄杆上各有一排天使像 */
function angelBridge(g: Pen) {
  const w = 190;
  const stone: Look = { ...TRAV, color: 0xe0ccaa, power: 0.5 };
  const n = 5;
  const span = w / n;
  const holes = Array.from({ length: n }, (_, i): Point[] => {
    const c = -w / 2 + span * (i + 0.5);
    return Array.from({ length: 11 }, (_, k): Point => [c + Math.cos((k / 10) * Math.PI) * span * 0.4, 0.4 + Math.sin((k / 10) * Math.PI) * 14.5]);
  });
  g.extrude([[-w / 2, -3], [w / 2, -3], [w / 2, 19], [-w / 2, 19]], 18, [0, 0, 0], stone, holes);
  for (const h of holes) g.tube(h.map(([x, y]): Vec3 => [x, y, 9.2]), 0.8, EDGE);
  for (let i = 1; i < n; i++) {
    g.cylinder(4.4, 3.6, 11, [-w / 2 + span * i, -2, 10], EDGE, 6);
    g.box([4, 1.2, 1], [-w / 2 + span * i, 15, 9.2], EDGE);
  }
  g.box([w + 4, 1.4, 20], [0, 19, 0], EDGE);
  for (let i = 0; i < 10; i++) {
    const x = -w / 2 + (i + 0.5) * (w / 10);
    g.box([3, 5, 3], [x, 20, 8.4], EDGE);
    g.cylinder(1.5, 0.6, 7, [x, 25, 8.4], { ...EDGE, power: 0.85 }, 6);
    g.ball(0.8, [x, 32.6, 8.4], EDGE, 6);
    g.extrude([[0, 0], [2.6, 3.6], [1, 2.8], [0, 1.8], [-1, 2.8], [-2.6, 3.6]], 0.4, [x, 28, 7.4], EDGE);
  }
  g.string([-w / 2, 23, 10], [w / 2, 23, 10], 20, 0xffcf8c, 3);
}

/** 傘松：細高的樹幹，頂上是攤平的樹冠 */
function stonePines(k: Kit, from: number, to: number, count: number, r: Point, y = 4, size: Point = [26, 44]) {
  for (let i = 0; i < count; i++) {
    const h = size[0] + (size[1] - size[0]) * k.random();
    k.at({ bearing: from + ((to - from) * (i + k.random())) / count, r: r[0] + (r[1] - r[0]) * k.random(), y, turn: k.random() * 90 }, (g) => {
      g.cylinder(h * 0.028, h * 0.018, h * 0.78, [0, 0, 0], { color: 0x6a4c38, light: 0xffa050, power: 0.3 }, 5);
      for (const s of [-1, 1]) g.bar([0, h * 0.62, 0], [s * h * 0.2, h * 0.82, 0], h * 0.012, { color: 0x5a4030 }, 3);
      g.in({ at: [0, h * 0.86, 0], scale: [1, 0.36, 1] }, (s) => s.mesh(new THREE.SphereGeometry(h * 0.36, 8, 4), { color: 0x3c6244, light: 0xffb860, power: 0.13 }));
    });
  }
}

/** 城裡大小教堂的圓頂 */
function churchDome(g: Pen) {
  const wall: Look = { ...TRAV, power: 0.34 };
  g.box([34, 34, 40], [0, 0, 0], wall);
  g.extrude([[-18, 0], [18, 0], [0, 8]], 3, [0, 34, 19], EDGE);
  g.cylinder(13, 13, 14, [0, 38, -4], wall, 12);
  for (let i = 0; i < 8; i++) g.in({ turn: i * 45 }, (s) => s.box([2.6, 7, 0.6], [0, 41, 9.2], GLOW));
  g.cylinder(14.4, 14.4, 1.4, [0, 52, -4], EDGE, 16);
  g.lathe([[14, 0], [13.6, 5], [11, 11], [6.4, 15.4], [2.6, 17], [2.6, 21], [3, 22], [0.2, 28]], [0, 53, -4], LEAD, 20);
}

export default city({
  sky: { horizon: 0x2e3764 },
  echo: 'open',
  build(k) {
    const ground = { color: 0x3a342e };
    k.land({ from: -16, to: 330.5, ...ground });
    k.land({ from: -31, to: -14, r: 1420, ...ground });
    k.hills({ r: 2100, height: 210, seed: 12, color: 0x2a2f4c });
    k.hills({ from: -100, to: -30, r: 1330, height: 90, seed: 3, color: 0x2c3a3a, lights: 60 });
    k.hills({ from: 44, to: 104, r: 1300, height: 84, seed: 21, color: 0x2c3a3a, lights: 60 });
    k.at({ bearing: 0, r: 1080, y: 7, turn: 2, scale: 2.35 }, (g) => g.in({ scale: [1, 1.2, 1] }, colosseum));
    k.at({ bearing: 15.6, r: 930, y: 5, turn: -22, scale: 2.4 }, triumphArch);
    k.at({ bearing: 31.5, r: 1045, y: 6, turn: -4, scale: 1.5 }, stPeter);
    k.at({ bearing: -36.5, r: 975, y: 4, turn: 6, scale: 1.75 }, angelCastle);
    k.at({ bearing: -22.4, r: 892 }, (g) => g.in({ scale: 1.12 }, angelBridge));

    const houses = { colors: [0xc88a54, 0xd8a070, 0xb8744c, 0xe0b888, 0xc89868, 0xb06848], light: 0xffa050, roof: 'hip' as const, roofColor: TILE, windows: { color: 0xffc878, on: 0.34, size: [6, 7.5] as const, power: 0.75 } };
    const clear: Point[] = [[-46, -14.8], [-13.5, 17.5], [20.5, 42.5]];
    k.blocks({ from: -100, to: 100, count: 88, r: [885, 960], height: [22, 36], width: [26, 46], power: 0.17, clear, ...houses });
    k.blocks({ from: -100, to: 100, count: 90, r: [985, 1090], height: [28, 46], width: [28, 50], power: 0.13, clear: [[-44, -15.5], [-12, 12], [21, 42]], ...houses });
    k.blocks({ from: -45, to: 46, count: 50, r: [1240, 1400], height: [34, 60], width: [32, 54], power: 0.1, clear: [[-30, -15]], ...houses });
    k.blocks({ from: -31, to: -14, count: 12, r: [1430, 1500], height: [30, 52], width: [30, 50], power: 0.13, ...houses });
    k.blocks({ from: 100, to: 260, count: 78, height: [20, 40], width: [26, 48], power: 0.1, ...houses });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.at({ bearing: -22.6 + s * (6.8 - i * 0.5), r: 990 + i * 66, y: 4, turn: s * -72 }, (g) => {
      g.box([52, 34, 24], [0, 0, 0], { color: [0xd8a070, 0xc88a54, 0xe0b888][i % 3]!, light: 0xffa050, power: 0.2, windows: houses.windows });
      g.in({ at: [0, 34, 0], scale: [2.1, 1, 1] }, (t) => t.cylinder(18, 4, 8, [0, 0, 0], { color: TILE }, 4));
    });
    for (const [b, r, s] of [[-54, 1000, 1.3], [-68, 960, 1.05], [-84, 1010, 1.3], [18.6, 1120, 1.2], [50, 985, 1.3], [63, 1030, 1.05], [80, 980, 1.35]] as const) k.at({ bearing: b, r, y: 5, scale: s }, churchDome);
    stonePines(k, -13, -7.6, 5, [905, 940]);
    stonePines(k, 7.4, 11.6, 4, [905, 935]);
    stonePines(k, 17.5, 21.5, 4, [890, 930]);
    stonePines(k, -100, -46, 11, [884, 900]);
    stonePines(k, 43, 100, 12, [884, 900]);
    // 丘頂上成排的傘松剪影
    stonePines(k, -92, -42, 14, [1395, 1415], 44, [38, 54]);
    stonePines(k, 50, 98, 14, [1360, 1380], 40, [38, 54]);
    k.trees({ from: -8, to: 8, count: 18, r: [884, 896], size: [7, 11], light: 0xffb060, power: 0.1 });
    k.trees({ from: 100, to: 260, count: 16 });
    k.quay({ from: -15.5, to: 330 });
  },
});
