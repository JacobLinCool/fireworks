import * as THREE from 'three';
import { city, type Look, type Pen, type Vec3 } from '../kit';

const SAIL: Look = { color: 0xf4efe2, light: 0xf2f0ff, power: 0.62 };

/** 雪梨歌劇院的一片貝殼：兩面球面三角形在上緣的脊線相接，開口朝前 */
function shell(g: Pen, x: number, z: number, w: number, h: number, l: number, lean = 0.35) {
  const n = 10;
  const pos: number[] = [];
  const point = (side: number, u: number, v: number) => {
    // u 從後端到開口，v 從底部到脊線
    const ridge = Math.sin((u * Math.PI) / 2) ** 0.8;
    const half = (w / 2) * Math.sin((u * Math.PI) / 2) ** 0.7 * Math.cos((v * Math.PI) / 2) ** 0.8;
    return new THREE.Vector3(side * half, h * ridge * Math.sin((v * Math.PI) / 2), -l * (1 - u) + l * lean * v * u * u);
  };
  for (const side of [-1, 1])
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const [a, b, c, d] = [point(side, i / n, j / n), point(side, (i + 1) / n, j / n), point(side, i / n, (j + 1) / n), point(side, (i + 1) / n, (j + 1) / n)];
        for (const p of side > 0 ? [a, c, b, b, c, d] : [a, b, c, c, b, d]) pos.push(p.x, p.y, p.z);
      }
  const s = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.mesh(s, SAIL, [x, 0, z]);
  // 開口裡的玻璃牆，透出廳內的暖光
  const glass = Array.from({ length: 11 }, (_, i) => point(i < 6 ? -1 : 1, 0.9, i < 6 ? i / 5 : (10 - i) / 5));
  g.extrude(glass.map((p) => [p.x * 0.94, p.y * 0.94] as const), 1, [x, 0, z - l * 0.1], { color: 0x7a5530, light: 0xffb35a, power: 0.75, wash: 'up' });
}

function operaHouse(g: Pen) {
  const base: Look = { color: 0xb59a86, light: 0xffc79a, power: 0.35 };
  g.box([250, 16, 130], [0, 0, 0], base);
  g.box([225, 9, 108], [0, 16, 0], base);
  // 兩座音樂廳並排，每座三片朝前、一片朝後
  for (const [dx, dz, k] of [[-40, 0, 1], [52, 6, 0.84]] as const)
    g.in({ at: [dx, 25, dz], turn: 68, scale: k }, (s) => {
      shell(s, 0, 74, 58, 58, 52);
      shell(s, 0, 36, 70, 82, 62);
      shell(s, 0, -8, 66, 68, 60);
      s.in({ at: [0, 0, -62], turn: 180 }, (b) => shell(b, 0, 14, 56, 46, 44));
    });
  g.in({ at: [-108, 25, 38], turn: 68, scale: 0.42 }, (s) => {
    shell(s, 0, 36, 70, 72, 62);
    s.in({ at: [0, 0, -36], turn: 180 }, (b) => shell(b, 0, 14, 60, 50, 50));
  });
}

/** 雪梨港灣大橋：兩道弧形桁架與四座石塔 */
function harbourBridge(g: Pen) {
  const steel: Look = { color: 0x7d8494, light: 0xbfd0ff, power: 0.38, wash: 'even' };
  const stone: Look = { color: 0xb3a48e, light: 0xffcf96, power: 0.55 };
  const span = 250;
  const n = 22;
  const low = (t: number) => 14 + 100 * (1 - (t * 2 - 1) ** 2);
  const high = (t: number) => 46 + 90 * (1 - (t * 2 - 1) ** 2);
  for (const z of [-14, 14]) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      const at = (t: number, y: number): Vec3 => [(t - 0.5) * 2 * span, y, z];
      g.bar(at(a, low(a)), at(b, low(b)), 2, steel);
      g.bar(at(a, high(a)), at(b, high(b)), 2, steel);
      g.bar(at(a, low(a)), at(a, high(a)), 1.1, steel, 3);
      g.bar(at(a, high(a)), at(b, low(b)), 1, steel, 3);
      if (low(a) > 48) g.bar(at(a, 48), at(a, low(a)), 0.7, steel, 3);
    }
    g.lamps(Array.from({ length: 45 }, (_, i): Vec3 => [(i / 44 - 0.5) * 2 * span, high(i / 44) + 2, z]), 0xffe9c0, 3);
  }
  g.box([span * 2 + 260, 5, 36], [0, 44, 0], { color: 0x5c6272, light: 0xffc27a, power: 0.4, wash: 'even' });
  g.string([-span - 120, 53, 18], [span + 120, 53, 18], 46, 0xffc987, 2.6);
  for (const x of [-span - 12, span + 12]) for (const z of [-24, 24]) g.cylinder(15, 12, 92, [x, 0, z], stone, 4);
}

export default city({
  sky: { horizon: 0x2a4270 },
  echo: 'skyline',
  build(k) {
    k.land({ from: -120, to: -18, color: 0x27303f });
    k.land({ from: 40, to: 240, color: 0x27303f });
    k.hills({ from: -60, to: 70, r: 1900, height: 90, seed: 8, color: 0x1f2c52, lights: 160 });
    k.at({ bearing: -5, r: 1040, turn: 8, scale: 1.5 }, operaHouse);
    k.at({ bearing: 25, r: 1180, turn: -8 }, harbourBridge);
    // 環形碼頭後方的市中心
    k.blocks({ from: -72, to: -20, count: 46, r: [930, 1250], height: [60, 230], bias: 1.2, windows: { color: 0xffe6c0, on: 0.5 }, beacon: true });
    k.at({ bearing: -42, r: 1130 }, (g) => {
      g.cylinder(5, 5, 235, [0, 0, 0], { color: 0xb59a60, light: 0xffc860, power: 0.4 }, 10);
      g.lathe([[6, 0], [19, 9], [19, 20], [15, 25], [8, 34], [3, 38]], [0, 225, 0], { color: 0xd8b060, light: 0xffc050, power: 0.8, wash: 'even' });
      g.cylinder(1.6, 0.4, 44, [0, 262, 0], { color: 0xe8e0d0, light: 0xffffff, power: 0.7 }, 6);
      g.lamps([[0, 308, 0]], 0xff3b2a, 8, true);
    });
    k.blocks({ from: 48, to: 100, count: 40, height: [18, 90] });
    k.blocks({ from: 100, to: 240, count: 60, height: [16, 60] });
    k.trees({ from: -120, to: -24, count: 50 });
    k.trees({ from: 42, to: 240, count: 90 });
    k.quay({ from: -120, to: -19 });
    k.quay({ from: 42, to: 240 });
  },
});
