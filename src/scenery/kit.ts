import * as THREE from 'three';
import { seeded } from '../engine/shapes';

/**
 * 搭建城市背景的工具。
 *
 * 位置用「方位」與「距離」表示，中心是放煙火的水面：
 *   方位 0 在煙火正後方，是鏡頭最常看的方向；正值往右，180 在觀眾背後。
 * at() 裡面換成地標自己的座標：x 往右、y 往上、z 朝向觀眾，原點在地面。
 * 所有形狀的 y 都是底部的高度。單位是公尺。
 */
export type Vec3 = readonly [number, number, number];
export type Point = readonly [number, number];

export interface Look {
  /** 材料本身的顏色 */
  color?: number;
  /** 打在上面的燈光顏色。不寫就沒有打燈 */
  light?: number;
  /** 燈光強度。大面積 0.2–0.6，小面積的燈條可以到 2 */
  power?: number;
  /** 燈光方向：up 由下往上照（預設），down 由上往下，even 整面一樣亮 */
  wash?: 'up' | 'down' | 'even';
  windows?: Windows;
}
export interface Windows {
  color?: number;
  /** 亮著的比例，0–1 */
  on?: number;
  /** 每扇窗佔的寬與高 */
  size?: Point;
  power?: number;
}
interface Place {
  bearing: number;
  r: number;
  y?: number;
  /** 額外旋轉的角度 */
  turn?: number;
  scale?: number;
}
type Arc = { from?: number; to?: number };

const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const v3 = (p: Vec3) => new THREE.Vector3(...p);

/** 自由飛行最遠到 850，自動運鏡則會退到觀眾背後更遠的地方。陸地從這裡開始，鏡頭就不會撞進建築 */
export const shoreline = (bearing: number) => {
  const behind = (1 - Math.cos(bearing * RAD)) / 2;
  return 870 + 260 * THREE.MathUtils.smoothstep(behind, 0.4, 0.8);
};

export interface Built {
  mesh: THREE.BufferGeometry;
  lamps: THREE.BufferGeometry;
}

/** 收集一座城市的所有三角形與燈，最後合成兩個 geometry，一次畫完 */
class Store {
  pos: number[] = [];
  normal: number[] = [];
  color: number[] = [];
  glow: number[] = [];
  pane: number[] = [];
  win: number[] = [];
  lamp = { pos: [] as number[], color: [] as number[], size: [] as number[] };
}

const rgb = (hex: number) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255] as const;
/** 強度存成 0–255，對應 0–4 */
const level = (v: number) => Math.min(255, Math.max(0, Math.round(v * 63.75)));

export class Pen {
  constructor(
    protected store: Store,
    protected matrix: THREE.Matrix4,
    readonly random: () => number,
  ) {}

  /** 移動、旋轉或縮放後再畫，用來重複同一個零件。turn 是繞垂直軸的角度，tilt 是在正面方向上的傾斜 */
  in(o: { at?: Vec3; turn?: number; tilt?: number; lean?: number; scale?: number | Vec3 }, draw: (g: Pen) => void) {
    const s = o.scale ?? 1;
    const m = new THREE.Matrix4().compose(
      v3(o.at ?? [0, 0, 0]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler((o.lean ?? 0) * RAD, (o.turn ?? 0) * RAD, (o.tilt ?? 0) * RAD, 'YXZ')),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : v3(s),
    );
    draw(new Pen(this.store, this.matrix.clone().multiply(m), this.random));
  }

  /** 任何 three.js 的 geometry。其他形狀最後都會走到這裡 */
  mesh(geometry: THREE.BufferGeometry, look: Look = {}, at: Vec3 = [0, 0, 0]) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < p.count; i++) {
      low = Math.min(low, p.getY(i));
      high = Math.max(high, p.getY(i));
    }
    const m = this.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(...at));
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const flip = m.determinant() < 0;
    const s = this.store;
    const color = rgb(look.color ?? 0x5a6078);
    const light = rgb(look.light ?? 0);
    const power = look.light === undefined ? 0 : (look.power ?? 0.45);
    const w = look.windows;
    const pane = rgb(w?.color ?? 0xffc987);
    const seed = this.random() * 50;
    const v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) {
      const i = flip ? k - (k % 3) + (2 - (k % 3)) : k;
      const t = high > low ? (p.getY(i) - low) / (high - low) : 0.5;
      const wash = look.wash === 'even' ? 1 : look.wash === 'down' ? 0.25 + 0.75 * t : 1 - 0.75 * t;
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      s.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      s.normal.push(v.x * 127, v.y * 127, v.z * 127);
      s.color.push(...color, 255);
      s.glow.push(...light, level(power * wash));
      s.pane.push(...pane, level(w ? (w.power ?? 0.8) : 0));
      s.win.push(w ? (w.on ?? 0.4) : 0, w?.size?.[0] ?? 5, w?.size?.[1] ?? 4.5, seed);
    }
  }

  box([w, h, d]: Vec3, at: Vec3 = [0, 0, 0], look?: Look) {
    this.mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), look, at);
  }

  /** 圓柱或多角柱。sides 4 是方錐（邊與正面平行），頂端半徑 0 就是尖錐 */
  cylinder(bottom: number, top: number, h: number, at: Vec3 = [0, 0, 0], look?: Look, sides = 16) {
    const g = new THREE.CylinderGeometry(top, bottom, h, sides, 1).translate(0, h / 2, 0);
    if (sides === 4) g.rotateY(Math.PI / 4);
    this.mesh(sides <= 8 ? flat(g) : g, look, at);
  }

  /** 旋轉成形：輪廓是 [半徑, 高度]，由下往上。塔、圓頂、花瓶狀的建築都適合 */
  lathe(profile: Point[], at: Vec3 = [0, 0, 0], look?: Look, sides = 24) {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), sides);
    if (sides === 4) g.rotateY(Math.PI / 4);
    this.mesh(sides <= 8 ? flat(g) : g, look, at);
  }

  /** 半球圓頂。h 是高度，不寫就等於半徑 */
  dome(r: number, at: Vec3 = [0, 0, 0], look?: Look, h = r, sides = 20) {
    this.mesh(new THREE.SphereGeometry(r, sides, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / r, 1), look, at);
  }

  /** at 是球心 */
  ball(r: number, at: Vec3, look?: Look, sides = 14) {
    this.mesh(new THREE.SphereGeometry(r, sides, Math.ceil(sides * 0.6)), look, at);
  }

  /** 正面輪廓往後拉出厚度。outline 是 [x, y]，holes 是挖空的洞。前後以 at 的 z 為中心 */
  extrude(outline: Point[], depth: number, at: Vec3 = [0, 0, 0], look?: Look, holes: Point[][] = []) {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
    shape.holes.push(...holes.map((h) => new THREE.Path(h.map((p) => new THREE.Vector2(...p)))));
    this.mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2), look, at);
  }

  /** 沿著一串點的管子：拱、纜索、彎曲的屋脊。smooth 會把點連成曲線 */
  tube(points: Vec3[], radius: number, look?: Look, o: { smooth?: boolean; sides?: number; segments?: number; closed?: boolean } = {}) {
    if (o.smooth) {
      const c = new THREE.CatmullRomCurve3(points.map(v3), o.closed);
      this.mesh(new THREE.TubeGeometry(c, o.segments ?? points.length * 4, radius, o.sides ?? 5, o.closed), look);
      return;
    }
    const all = o.closed ? [...points, points[0]!] : points;
    for (let i = 1; i < all.length; i++) this.bar(all[i - 1]!, all[i]!, radius, look, o.sides ?? 4);
  }

  /** 兩點之間的一根桿子 */
  bar(a: Vec3, b: Vec3, radius: number, look?: Look, sides = 4) {
    const from = v3(a);
    const dir = v3(b).sub(from);
    const length = dir.length();
    if (length < 1e-6) return;
    const g = new THREE.CylinderGeometry(radius, radius, length, sides, 1, true).translate(0, length / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize())).translate(...a);
    this.mesh(g, look);
  }

  /** 桁架：兩根主桿之間的交叉支撐。鐵塔的邊、鋼橋都用它 */
  truss(a: [Vec3, Vec3], b: [Vec3, Vec3], panels: number, radius: number, look?: Look) {
    const mix = ([p, q]: [Vec3, Vec3], t: number): Vec3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    this.bar(...a, radius, look);
    this.bar(...b, radius, look);
    for (let i = 0; i < panels; i++) {
      const [s, e] = [i / panels, (i + 1) / panels];
      this.bar(mix(a, s), mix(b, e), radius * 0.6, look, 3);
      this.bar(mix(b, s), mix(a, e), radius * 0.6, look, 3);
      this.bar(mix(a, e), mix(b, e), radius * 0.6, look, 3);
    }
  }

  /** 雙斜屋頂，屋脊沿著 x。w、d 含屋簷 */
  gable(w: number, h: number, d: number, at: Vec3 = [0, 0, 0], look?: Look) {
    this.in({ at, turn: 90 }, (g) => g.extrude([[-d / 2, 0], [d / 2, 0], [0, h]], w, [0, 0, 0], look));
  }

  /**
   * 東亞的四坡屋頂：斜面往內凹，四角翹起。w、d 含屋簷。
   * ridge 是屋脊長度佔寬度的比例，0 就是尖頂；lift 是屋角翹起的高度。
   */
  eaves(w: number, h: number, d: number, at: Vec3 = [0, 0, 0], look?: Look, o: { ridge?: number; lift?: number; curve?: number } = {}) {
    const ridge = o.ridge ?? 0.55;
    const lift = o.lift ?? h * 0.18;
    const steps = 5;
    const side = 6;
    const pos: number[] = [];
    // 每一圈由外往內縮，高度依凹曲線上升
    const ring = (t: number) => {
      const x = (w / 2) * (1 - t) + (w / 2) * ridge * t;
      const z = (d / 2) * (1 - t);
      const y = h * t ** (o.curve ?? 1.5);
      const pts: THREE.Vector3[] = [];
      const corners: Point[] = [[-x, z], [x, z], [x, -z], [-x, -z]];
      corners.forEach((c, i) => {
        const e = corners[(i + 1) % 4]!;
        for (let k = 0; k < side; k++) {
          const s = k / side;
          pts.push(new THREE.Vector3(c[0] + (e[0] - c[0]) * s, y + lift * (1 - t) ** 2 * Math.abs(s * 2 - 1) ** 3, c[1] + (e[1] - c[1]) * s));
        }
      });
      return pts;
    };
    const tri = (...p: THREE.Vector3[]) => p.forEach((q) => pos.push(q.x, q.y, q.z));
    let outer = ring(0);
    const thick = Math.max(0.4, h * 0.06);
    const n = outer.length;
    for (let i = 0; i < n; i++) {
      const [a, b] = [outer[i]!, outer[(i + 1) % n]!];
      const [c, e] = [a.clone().setY(a.y - thick), b.clone().setY(b.y - thick)];
      tri(c, e, a, a, e, b);
      tri(e, c, new THREE.Vector3(0, 0, 0));
    }
    for (let j = 1; j <= steps; j++) {
      const inner = ring(j / steps);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        tri(outer[i]!, outer[k]!, inner[i]!, inner[i]!, outer[k]!, inner[k]!);
      }
      outer = inner;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.mesh(g, look, at);
  }

  /** 有一排拱洞的牆。拱洞真的挖空，看得到後面 */
  arcade(w: number, h: number, d: number, count: number, at: Vec3 = [0, 0, 0], look?: Look, o: { open?: number; rise?: number; pointed?: boolean; base?: number } = {}) {
    const span = w / count;
    const half = (span * (o.open ?? 0.62)) / 2;
    const top = h * (o.rise ?? 0.8);
    const base = o.base ?? 0;
    const spring = Math.max(base + 0.1, top - half * (o.pointed ? 1.5 : 1));
    const holes = Array.from({ length: count }, (_, i): Point[] => {
      const cx = -w / 2 + span * (i + 0.5);
      const arch = Array.from({ length: 9 }, (_, k): Point => {
        const a = (k / 8) * Math.PI;
        const y = o.pointed ? 1 - Math.abs(Math.cos(a)) ** 1.6 : Math.sin(a);
        return [cx + Math.cos(a) * half, spring + y * (top - spring)];
      });
      // 洞不能碰到牆的底邊，否則無法切出三角形
      return [[cx - half, base + 0.02], [cx + half, base + 0.02], ...arch];
    });
    this.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], d, at, look, holes);
  }

  /** 摩天輪，面向觀眾。at 是最低點 */
  wheel(r: number, at: Vec3, look: Look, o: { cabins?: number; lamp?: number; spokes?: number } = {}) {
    const n = o.cabins ?? 28;
    const hub: Vec3 = [at[0], at[1] + r * 1.12, at[2]];
    const rim = (a: number, k = 1): Vec3 => [hub[0] + Math.cos(a) * r * k, hub[1] + Math.sin(a) * r * k, hub[2]];
    const ring = Array.from({ length: 48 }, (_, i) => rim((i / 48) * Math.PI * 2));
    this.tube(ring, r * 0.014, look, { closed: true });
    const spokes = o.spokes ?? n;
    for (let i = 0; i < spokes; i++) this.bar(hub, rim((i / spokes) * Math.PI * 2), r * 0.004, look, 3);
    for (const x of [-0.45, 0.45]) for (const z of [-0.12, 0.12]) this.bar([hub[0] + x * r, at[1], hub[2] + z * r * 2], [hub[0], hub[1], hub[2] + z * r], r * 0.022, look);
    for (let i = 0; i < n; i++) this.ball(r * 0.035, rim((i / n) * Math.PI * 2, 1.05), look, 6);
    this.lamps(ring, o.lamp ?? 0xffffff, r * 0.045);
  }

  /** 燈：一個個光點。blink 用在航空警示燈 */
  lamps(points: readonly Vec3[], color = 0xffd9a0, size = 2.5, blink = false) {
    const c = rgb(color);
    const v = new THREE.Vector3();
    for (const p of points) {
      v.set(...p).applyMatrix4(this.matrix);
      this.store.lamp.pos.push(v.x, v.y, v.z);
      this.store.lamp.color.push(...c, 255);
      this.store.lamp.size.push(size, blink ? 1 + this.random() * 6 : 0);
    }
  }

  /** 兩點之間的一串燈，sag 是中間垂下的深度 */
  string(a: Vec3, b: Vec3, count: number, color?: number, size?: number, sag = 0) {
    this.lamps(
      Array.from({ length: count }, (_, i): Vec3 => {
        const t = count > 1 ? i / (count - 1) : 0.5;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      }),
      color,
      size,
    );
  }
}

function flat(g: THREE.BufferGeometry) {
  const out = g.toNonIndexed();
  out.computeVertexNormals();
  return out;
}

/** 整座城市。除了 Pen 的形狀，還有沿著岸邊分布的地形與街景 */
export class Kit extends Pen {
  constructor(seed: number) {
    super(new Store(), new THREE.Matrix4(), seeded(seed));
  }

  private spot(bearing: number, r: number, y = 0): Vec3 {
    return [Math.sin(bearing * RAD) * r, y, -Math.cos(bearing * RAD) * r];
  }

  /** 在某個方位放一個地標，正面朝向觀眾 */
  at(o: Place, draw: (g: Pen) => void) {
    const m = new THREE.Matrix4().compose(
      v3(this.spot(o.bearing, o.r, o.y ?? 0)),
      new THREE.Quaternion().setFromAxisAngle(UP, (-o.bearing + (o.turn ?? 0)) * RAD),
      new THREE.Vector3().setScalar(o.scale ?? 1),
    );
    draw(new Pen(this.store, m, this.random));
  }

  /** 陸地與岸壁，從 r 一直延伸到遠處。沒有鋪陸地的方位就是開闊的水面 */
  land(o: Arc & { r?: number | ((bearing: number) => number); height?: number; color?: number; light?: number; power?: number } = {}) {
    const { from = 0, to = 360, r = shoreline, height = 5, color = 0x2b3145 } = o;
    const edge = typeof r === 'number' ? () => r : r;
    const n = Math.ceil((to - from) / 3);
    const top: number[] = [];
    const wall: number[] = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      const [p, q, s, t] = [this.spot(a, edge(a), height), this.spot(b, edge(b), height), this.spot(a, 3000, height), this.spot(b, 3000, height)];
      top.push(...p, ...q, ...s, ...s, ...q, ...t);
      wall.push(p[0], -2, p[2], q[0], -2, q[2], ...p, ...p, q[0], -2, q[2], ...q);
    }
    const make = (pos: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.mesh(make(top), { color });
    this.mesh(make(wall), { color, light: o.light, power: o.power, wash: 'even' });
  }

  /**
   * 山。不寫 ridge 就隨機起伏；ridge 是 [方位, 高度] 的稜線，用在有名的山形。
   * lights 是山坡上住家燈火的數量。
   */
  hills(o: Arc & { r: number; height?: number; seed?: number; color?: number; ridge?: Point[]; depth?: number; lights?: number; lamp?: number; rough?: number }) {
    const ridge = o.ridge;
    const from = o.from ?? ridge?.[0]![0] ?? 0;
    const to = o.to ?? ridge?.at(-1)![0] ?? 360;
    const high = o.height ?? 200;
    const depth = o.depth ?? high * 1.1;
    const random = seeded(o.seed ?? 5);
    const waves = Array.from({ length: 7 }, (_, i) => ({ f: Math.round(3 + i * i * 1.7), p: random() * 7, a: 1 / (1 + i) }));
    const closed = to - from >= 360;
    const noise = (b: number) => waves.reduce((s, w) => s + Math.sin(b * RAD * w.f + w.p) * w.a, 0);
    const height = (b: number) => {
      if (!ridge) {
        const fade = closed ? 1 : Math.min(1, (b - from) / 8, (to - b) / 8);
        return high * Math.max(0.12, 0.5 + noise(b) * 0.3) * THREE.MathUtils.smoothstep(fade, 0, 1);
      }
      const i = Math.max(1, ridge.findIndex((p) => p[0] >= b));
      const [p, q] = [ridge[i - 1]!, ridge[i] ?? ridge.at(-1)!];
      const t = q[0] > p[0] ? THREE.MathUtils.clamp((b - p[0]) / (q[0] - p[0]), 0, 1) : 1;
      const y = p[1] + (q[1] - p[1]) * t;
      return Math.max(0, y + noise(b * 4) * y * (o.rough ?? 0.03));
    };
    const n = Math.max(12, Math.ceil((to - from) * (ridge ? 3 : 1)));
    const rows = [0, 0.45, 1];
    const point = (b: number, t: number) => this.spot(b, o.r + depth * t, t ? height(b) * t ** 0.8 : -2);
    const pos: number[] = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      for (let j = 1; j < rows.length; j++) {
        const [p, q, s, t] = [point(a, rows[j - 1]!), point(b, rows[j - 1]!), point(a, rows[j]!), point(b, rows[j]!)];
        pos.push(...p, ...q, ...s, ...s, ...q, ...t);
      }
    }
    this.mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), { color: o.color ?? 0x24305c });
    if (o.lights) {
      this.lamps(
        Array.from({ length: o.lights }, () => {
          const p = point(from + random() * (to - from), 0.1 + random() ** 1.5 * 0.7);
          return [p[0] * 0.995, p[1] + 4, p[2] * 0.995] as const;
        }),
        o.lamp ?? 0xffc27a,
        3,
      );
    }
  }

  /** 一般街屋與大樓，讓地標周圍像一座城市。clear 是要空出來給地標的方位範圍 */
  blocks(
    o: Arc & {
      count: number;
      r?: Point;
      height?: Point;
      width?: Point;
      /** 大於 1 時矮房子較多，偶爾才有高樓 */
      bias?: number;
      colors?: number[];
      windows?: Windows;
      light?: number;
      power?: number;
      roof?: 'flat' | 'gable' | 'hip';
      roofColor?: number;
      clear?: Point[];
      /** 高樓頂端的紅色警示燈 */
      beacon?: boolean;
    },
  ) {
    const { from = 0, to = 360, height = [25, 90], width = [22, 46], bias = 1.8, colors = [0x3d455f, 0x4b5068, 0x343c56] } = o;
    const rand = this.random;
    const pick = ([a, b]: Point, t = rand()) => a + (b - a) * t;
    for (let i = 0; i < o.count; i++) {
      const bearing = from + ((to - from) * (i + 0.2 + rand() * 0.6)) / o.count;
      const back = rand();
      const w = pick(width);
      const d = pick(width) * 0.8;
      const near = shoreline(bearing) + d / 2 + 8;
      const r = o.r ? Math.max(pick(o.r, back), near) : near + back * 260;
      const margin = (w / 2 / r / RAD) * 1.1;
      if (o.clear?.some(([a, b]) => bearing + margin > a && bearing - margin < b)) continue;
      const h = pick(height, rand() ** bias);
      const look: Look = { color: colors[Math.floor(rand() * colors.length)]!, light: o.light, power: o.power, windows: { on: 0.25 + rand() * 0.35, ...o.windows } };
      this.at({ bearing, r, y: 4, turn: (rand() - 0.5) * 16 }, (g) => {
        g.box([w, h, d], [0, 0, 0], look);
        const roof: Look = { color: o.roofColor ?? 0x3a3038 };
        if (o.roof === 'gable') g.gable(w * 1.06, w * 0.35, d * 1.08, [0, h, 0], roof);
        else if (o.roof === 'hip') g.cylinder((w * 0.76), w * 0.2, w * 0.3, [0, h, 0], roof, 4);
        else if (h > 60) g.box([w * 0.4, h * 0.06, d * 0.4], [0, h, 0], { color: look.color });
        if (o.beacon && h > height[1] * 0.6) g.lamps([[0, h * 1.06 + 3, 0]], 0xff3b2a, 5, true);
      });
    }
  }

  /** 沿岸的一排路燈 */
  quay(o: Arc & { step?: number; r?: number; y?: number; color?: number; size?: number } = {}) {
    const { from = 0, to = 360, step = 2 } = o;
    const points: Vec3[] = [];
    for (let b = from; b <= to; b += step) points.push(this.spot(b, (o.r ?? shoreline(b)) + 6, o.y ?? 11));
    this.lamps(points, o.color ?? 0xffc987, o.size ?? 3);
  }

  trees(o: Arc & { count: number; r?: Point; size?: Point; color?: number; kind?: 'round' | 'pine' | 'palm' | 'cypress'; y?: number; clear?: Point[]; light?: number; power?: number }) {
    const { from = 0, to = 360, size = [9, 17], color = 0x1f3a35, kind = 'round' } = o;
    const rand = this.random;
    for (let i = 0; i < o.count; i++) {
      const bearing = from + rand() * (to - from);
      if (o.clear?.some(([a, b]) => bearing > a && bearing < b)) continue;
      const near = shoreline(bearing) + 14;
      const r = o.r ? o.r[0] + (o.r[1] - o.r[0]) * rand() : near + rand() * 40;
      const h = size[0] + (size[1] - size[0]) * rand();
      const look: Look = { color, light: o.light, power: o.power };
      const trunk: Look = { color: 0x4a3c34, light: o.light, power: o.power };
      this.at({ bearing, r, y: o.y ?? 4, turn: rand() * 90 }, (g) => {
        if (kind === 'palm') {
          g.cylinder(h * 0.035, h * 0.025, h, [0, 0, 0], trunk, 5);
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2;
            const [x, z] = [Math.cos(a) * h * 0.34, Math.sin(a) * h * 0.34];
            g.bar([0, h, 0], [x * 0.6, h * 1.08, z * 0.6], h * 0.03, look, 3);
            g.bar([x * 0.6, h * 1.08, z * 0.6], [x, h * 0.9, z], h * 0.022, look, 3);
          }
        } else if (kind === 'pine') {
          for (const k of [0, 1, 2]) g.cylinder(h * (0.26 - k * 0.06), 0, h * 0.5, [0, h * (0.12 + k * 0.22), 0], look, 6);
        } else if (kind === 'cypress') g.lathe([[0, 0], [h * 0.12, h * 0.2], [h * 0.1, h * 0.6], [0, h]], [0, 0, 0], look, 6);
        else {
          g.cylinder(h * 0.05, h * 0.04, h * 0.4, [0, 0, 0], trunk, 4);
          g.mesh(new THREE.IcosahedronGeometry(h * 0.38, 0), look, [0, h * 0.62, 0]);
        }
      });
    }
  }

  build(): Built {
    const s = this.store;
    const f = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
    const b = (a: number[], n: number) => new THREE.BufferAttribute(new Uint8Array(a), n, true);
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', f(s.pos, 3));
    mesh.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(s.normal), 3, true));
    mesh.setAttribute('aColor', b(s.color, 4));
    mesh.setAttribute('aGlow', b(s.glow, 4));
    mesh.setAttribute('aPane', b(s.pane, 4));
    mesh.setAttribute('aWin', f(s.win, 4));
    const lamps = new THREE.BufferGeometry();
    lamps.setAttribute('position', f(s.lamp.pos, 3));
    lamps.setAttribute('aColor', b(s.lamp.color, 4));
    lamps.setAttribute('aSize', f(s.lamp.size, 2));
    return { mesh, lamps };
  }
}

export interface City {
  /** 天空的顏色。不寫就用預設的深藍 */
  sky?: { horizon?: number; zenith?: number };
  /** 爆炸聲的回音：mountains 拖得很長，skyline 短而密，open 開闊沒有回音 */
  echo: 'mountains' | 'skyline' | 'open';
  build(k: Kit): void;
}
export const city = (c: City) => c;
