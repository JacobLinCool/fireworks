/**
 * 煙火配方（Recipe）：一顆煙火的完整描述，前後端共用。
 * 伺服器用 parseRecipe 重建物件，未知欄位會被丟掉、數值會被夾在合法範圍內，
 * 所以資料庫裡的配方一定可以直接餵給渲染引擎。
 */
export const SHAPES = ['sphere', 'ring', 'saturn', 'heart', 'star', 'spiral', 'fountain', 'draw'] as const;
export type Shape = (typeof SHAPES)[number];

export interface Layer {
  shape: Shape;
  /** 星的數量 */
  count: number;
  /** 綻放半徑（公尺） */
  radius: number;
  /** 燃燒秒數 */
  life: number;
  /** 下墜程度，1 為一般重力 */
  fall: number;
  /** 拖尾長度（秒） */
  trail: number;
  /** 星的大小 */
  size: number;
  /** 沿途灑落的火花量 */
  glitter: number;
  /** 閃爍強度 */
  strobe: number;
  /** 二次分裂 */
  split: boolean;
  /** 開花後延遲幾秒 */
  delay: number;
  /** 圖形傾斜角度 */
  tilt: number;
  /** 起始色與結束色，0xRRGGBB */
  colors: [number, number];
  /** 手繪圖形：x,y 交錯，0–100 的整數 */
  points?: number[];
}

export interface Recipe {
  v: 1;
  /** 開花高度（公尺） */
  height: number;
  /** 升空尾焰顏色 */
  tail: number;
  layers: Layer[];
}

export const LIMITS = {
  fireworks: 10,
  claims: 100,
  layers: 4,
  stars: 900,
  drawPoints: 80,
  cues: 300,
  showMs: 5 * 60 * 1000,
  field: 260,
  nameLength: 24,
} as const;

export const RANGES = {
  count: [8, 400, 1],
  radius: [8, 100, 1],
  life: [0.6, 5, 0.1],
  fall: [0, 1.5, 0.05],
  trail: [0, 1.5, 0.05],
  size: [0.4, 2.5, 0.1],
  glitter: [0, 1, 0.05],
  strobe: [0, 1, 0.05],
  delay: [0, 2.5, 0.05],
  tilt: [0, 180, 1],
} as const satisfies Partial<Record<keyof Layer, readonly [number, number, number]>>;
export type RangeKey = keyof typeof RANGES;
export const HEIGHT_RANGE = [50, 220, 1] as const;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function num(v: unknown, [min, max, step]: readonly [number, number, number]): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('not a number');
  const snapped = Math.round(v / step) * step;
  return +Math.min(max, Math.max(min, snapped)).toFixed(3);
}

const color = (v: unknown) => num(v, [0, 0xffffff, 1]);

function parseLayer(v: unknown): Layer {
  if (!isObj(v)) throw new Error('layer');
  if (!SHAPES.includes(v.shape as Shape)) throw new Error('shape');
  if (!Array.isArray(v.colors) || v.colors.length !== 2) throw new Error('colors');
  const shape = v.shape as Shape;
  const layer: Layer = {
    shape,
    count: num(v.count, RANGES.count),
    radius: num(v.radius, RANGES.radius),
    life: num(v.life, RANGES.life),
    fall: num(v.fall, RANGES.fall),
    trail: num(v.trail, RANGES.trail),
    size: num(v.size, RANGES.size),
    glitter: num(v.glitter, RANGES.glitter),
    strobe: num(v.strobe, RANGES.strobe),
    split: v.split === true,
    delay: num(v.delay, RANGES.delay),
    tilt: num(v.tilt, RANGES.tilt),
    colors: [color(v.colors[0]), color(v.colors[1])],
  };
  if (shape === 'draw') {
    if (!Array.isArray(v.points) || v.points.length < 4 || v.points.length % 2) throw new Error('points');
    layer.points = v.points.slice(0, LIMITS.drawPoints * 2).map((p) => num(p, [0, 100, 1]));
  }
  return layer;
}

export function parseRecipe(v: unknown): Recipe | null {
  try {
    if (!isObj(v) || v.v !== 1 || !Array.isArray(v.layers)) return null;
    if (v.layers.length < 1 || v.layers.length > LIMITS.layers) return null;
    const layers = v.layers.map(parseLayer);
    if (layers.reduce((n, l) => n + l.count, 0) > LIMITS.stars) return null;
    return { v: 1, height: num(v.height, HEIGHT_RANGE), tail: color(v.tail), layers };
  } catch {
    return null;
  }
}

/** 整理名稱：去掉控制字元與多餘空白，超過長度就截斷。空字串代表不合法。 */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  const flat = v.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, '').replace(/\s+/g, ' ').trim();
  return [...flat].slice(0, LIMITS.nameLength).join('').trim();
}
