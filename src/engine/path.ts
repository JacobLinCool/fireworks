/**
 * 平滑路徑：一條軸（方位、高度、距離……）的控制點，間隔固定。
 *
 * 像航拍一樣，好看的移動只有靜止、等速，以及兩者之間緩慢的加減速。
 * 所以在「接近目標」與「加速度、加速度的變化都很小」之間取平衡，一次解出整段路徑。
 */
export const STEP = 0.5;

interface Goal {
  target: number[];
  /** 每個時間點多重視目標。0 代表不管，由前後的移動自然帶過 */
  weight: number[];
  /** 不能低於的值，例如容納整朵煙火需要的距離 */
  floor?: number[];
  /** 開頭已經決定的點，用來和正在走的路徑無縫接上 */
  fixed: number[];
  /** 大約幾秒內的起伏會被抹平 */
  seconds: number;
}

/** 對稱帶狀矩陣（寬度 3）的 LDLᵀ 解法，計算量和路徑長度成正比 */
function solve(a: Float64Array[], b: Float64Array): number[] {
  const n = b.length;
  const [d, l1, l2, l3] = a.map((r) => Float64Array.from(r)) as [Float64Array, Float64Array, Float64Array, Float64Array];
  const L = [d, l1, l2, l3];
  for (let i = 0; i < n; i++) {
    for (let k = Math.max(0, i - 3); k <= i; k++) {
      let s = a[i - k]![k]!;
      for (let j = Math.max(0, i - 3); j < k; j++) s -= L[i - j]![j]! * L[k - j]![j]! * d[j]!;
      L[i - k]![k] = k === i ? s : s / d[k]!;
    }
  }
  const x = Float64Array.from(b);
  for (let i = 0; i < n; i++) for (let j = Math.max(0, i - 3); j < i; j++) x[i]! -= L[i - j]![j]! * x[j]!;
  for (let i = 0; i < n; i++) x[i]! /= d[i]!;
  for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= Math.min(n - 1, i + 3); j++) x[i]! -= L[j - i]![i]! * x[j]!;
  return Array.from(x);
}

export function smoothPath({ target, weight, floor, fixed, seconds }: Goal): number[] {
  const n = target.length;
  const s = seconds / STEP;
  const penalties = [
    { k: [1, -2, 1], w: s ** 4 },
    { k: [-1, 3, -3, 1], w: 0.4 * s ** 6 },
  ];
  const base = [0, 1, 2, 3].map(() => new Float64Array(n));
  for (const { k, w } of penalties) {
    for (let i = 0; i + k.length <= n; i++) {
      for (let p = 0; p < k.length; p++) for (let q = 0; q <= p; q++) base[p - q]![i + q]! += w * k[p]! * k[q]!;
    }
  }
  const HOLD = 1e7 * s ** 6;
  let x: number[] = target;
  for (let round = 0; round < (floor ? 14 : 1); round++) {
    const a = base.map((r) => Float64Array.from(r));
    const b = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const add = (w: number, v: number) => {
        a[0]![i]! += w;
        b[i]! += w * v;
      };
      add(weight[i]! + 1e-3, target[i]!);
      if (i < fixed.length) add(HOLD, fixed[i]!);
      else if (floor && round && x[i]! < floor[i]!) add(60 * s ** 2, floor[i]!);
    }
    x = solve(a, b);
  }
  return x;
}

/** 三次 B-spline：位置、速度、加速度都連續 */
export function sample(points: number[], at: number): number {
  const k = Math.min(points.length - 4, Math.max(0, Math.floor(at)));
  const u = Math.min(1, Math.max(0, at - k));
  const [a, b, c, d] = [points[k]!, points[k + 1]!, points[k + 2]!, points[k + 3]!];
  const u2 = u * u;
  const u3 = u2 * u;
  return ((1 - u) ** 3 * a + (3 * u3 - 6 * u2 + 4) * b + (-3 * u3 + 3 * u2 + 3 * u + 1) * c + u3 * d) / 6;
}
