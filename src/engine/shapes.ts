import type { Layer } from '../../shared/recipe';

/** 固定種子的亂數：同一份配方在每個人的畫面上都長得一樣。 */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Point = [number, number, number];
const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** 沿著折線等距取點，讓圖案的星距均勻 */
function along(path: [number, number][], count: number, closed: boolean): Point[] {
  const pts = closed ? [...path, path[0]!] : path;
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]));
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  const out: Point[] = [];
  let seg = 0;
  let walked = 0;
  for (let i = 0; i < count; i++) {
    const target = (i / (closed ? count : Math.max(1, count - 1))) * total;
    while (seg < lengths.length - 1 && walked + lengths[seg]! < target) walked += lengths[seg++]!;
    const k = lengths[seg] ? (target - walked) / lengths[seg]! : 0;
    const a = pts[seg]!;
    const b = pts[seg + 1] ?? a;
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0]);
  }
  return out;
}

const heart: [number, number][] = Array.from({ length: 80 }, (_, i) => {
  const t = (i / 80) * TAU;
  return [
    (16 * Math.sin(t) ** 3) / 17,
    (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 17,
  ];
});
const star: [number, number][] = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 0.42 : 1;
  const a = (i / 10) * TAU + Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
});

/** 回傳每顆星的終點方向，長度 1 代表剛好飛到綻放半徑。 */
export function distribute(layer: Layer, count: number, random: () => number): Point[] {
  const ring = (n: number): Point[] =>
    Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU), 0, Math.sin((i / n) * TAU)]);
  const sphere = (n: number, spread = 0.12): Point[] =>
    Array.from({ length: n }, (_, i) => {
      const y = 1 - ((i + 0.5) / n) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * GOLDEN;
      const k = 1 - random() * spread;
      return [Math.cos(a) * r * k, y * k, Math.sin(a) * r * k];
    });

  switch (layer.shape) {
    case 'sphere':
      return sphere(count);
    case 'ring':
      return ring(count);
    case 'saturn': {
      const body = Math.round(count * 0.6);
      return [...sphere(body).map(([x, y, z]): Point => [x * 0.55, y * 0.55, z * 0.55]), ...ring(count - body)];
    }
    case 'heart':
      return along(heart, count, true);
    case 'star':
      return along(star, count, true);
    case 'spiral':
      return Array.from({ length: count }, (_, i) => {
        const k = (i + 1) / count;
        const a = k * TAU * 2.2 + (i % 3) * (TAU / 3);
        return [Math.cos(a) * k, (random() - 0.5) * 0.06, Math.sin(a) * k];
      });
    case 'fountain':
      return Array.from({ length: count }, () => {
        const a = random() * TAU;
        const r = Math.sqrt(random()) * 0.55;
        const k = 0.55 + random() * 0.45;
        return [Math.cos(a) * r * k, Math.sqrt(1 - r * r) * k, Math.sin(a) * r * k];
      });
    case 'draw': {
      // 80 個手繪點均勻分配給所有的星，多出來的星在原點附近稍微散開
      const p = layer.points ?? [50, 50, 50, 50];
      const n = p.length / 2;
      return Array.from({ length: count }, (_, i) => {
        const j = i % n;
        const jitter = i < n ? 0 : 0.05;
        return [
          (p[j * 2]! - 50) / 50 + (random() - 0.5) * jitter,
          (50 - p[j * 2 + 1]!) / 50 + (random() - 0.5) * jitter,
          (random() - 0.5) * jitter,
        ];
      });
    }
  }
}

/** 套用傾斜。平面圖案繞垂直軸轉；環狀圖案朝岸邊立起，並微微側傾。 */
export function tilt(points: Point[], layer: Layer): Point[] {
  const a = (layer.tilt / 180) * Math.PI;
  if (!a) return points;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const flat = layer.shape === 'heart' || layer.shape === 'star' || layer.shape === 'draw';
  if (flat) return points.map(([x, y, z]) => [x * c + z * s, y, z * c - x * s]);
  const lean = Math.min(a, Math.PI / 2) * 0.45;
  const lc = Math.cos(lean);
  const ls = Math.sin(lean);
  return points.map(([x, y, z]) => {
    const up = y * c + z * s;
    return [x * lc - up * ls, x * ls + up * lc, z * c - y * s];
  });
}
