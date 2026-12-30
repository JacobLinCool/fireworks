import { cleanName, HEIGHT_RANGE, LIMITS, parseRecipe, RANGES, SHAPES, type Layer, type RangeKey, type Recipe, type Shape } from './recipe';

/**
 * 煙火設定檔：給人和 AI agent 編輯的 JSON。
 * 與內部格式的差別是顏色寫成 #rrggbb、手繪點寫成 [x, y]，並附上編輯說明。
 */
export const FORMAT = 'fireworks-recipe';

const DEFAULTS: Omit<Layer, 'shape' | 'colors' | 'points'> = {
  count: 160, radius: 45, life: 2, fall: 0.5, trail: 0.35, size: 1, glitter: 0, strobe: 0, split: false, delay: 0, tilt: 0,
};

const MEANING: Record<RangeKey, string> = {
  count: 'number of stars (the burning points of light)',
  radius: 'burst radius in meters. A medium firework is about 45',
  life: 'burn time in seconds. A peony is about 2, a willow 4 or more',
  fall: 'how much the stars drop. 0 does not fall at all, 1 is normal gravity. Keep pictures at 0.3 or below or they lose their shape',
  trail: 'trail length in seconds. 0.1 or below looks like dots, 0.4 like lines, 1 or above like a long golden willow',
  size: 'size multiplier of each star',
  glitter: 'amount of gold dust shed along the way',
  strobe: 'blinking strength, visible in the second half of the burn',
  delay: 'seconds to wait after the shell opens. Use it to open a small burst first and a big one later',
  tilt: 'degrees. For ring, saturn and spiral, 0 is flat (seen from the shore as a line) and 90 faces the audience. For heart, star and draw, 0 faces the audience and 90 is edge-on, which hides the picture',
};

const SHAPE_MEANING: Record<Shape, string> = {
  sphere: 'a ball, the classic peony or chrysanthemum',
  ring: 'a single ring, remember to set tilt',
  saturn: 'a small ball with a ring around it',
  heart: 'heart outline',
  star: 'five-pointed star outline',
  spiral: 'three spiral arms, tilt of 60 or more recommended',
  fountain: 'shoots upward like a palm tree, looks best with a low count (20–40) and a large size',
  draw: 'your own picture, also needs points',
};

/** 編輯說明只維護英文版；agent 看得懂，並會用使用者的語言回答 */
export function instructions(): string[] {
  const range = (k: RangeKey) => `${RANGES[k][0]}–${RANGES[k][1]}`;
  return [
    'This is a firework file from the game Fireworks. Edit only name and recipe, then output the complete, valid JSON (no comments) so the user can import it in the studio. Keep format and version unchanged. instruction is ignored on import, so you may keep or drop it. Talk to the user in their own language.',
    '',
    '## Structure',
    `name: the name of the firework, up to ${LIMITS.nameLength} characters, in any language.`,
    `recipe.height: burst height in meters, ${HEIGHT_RANGE[0]}–${HEIGHT_RANGE[1]}. Bigger bursts must open higher: make height at least 40 more than the largest radius.`,
    'recipe.tail: color of the rising tail.',
    `recipe.layers: 1 to ${LIMITS.layers} layers. Each layer is its own group of stars. All layers open from the same center and together form the firework. The count of all layers combined must not exceed ${LIMITS.stars}.`,
    '',
    '## Fields of a layer',
    `shape: one of ${SHAPES.map((s) => `${s} (${SHAPE_MEANING[s]})`).join('; ')}.`,
    'colors: [opening color, fading color] as "#rrggbb". Stars change from the first to the second while burning. The sky is dark blue, so use bright, saturated colors. Dark colors cannot be seen.',
    ...(Object.keys(RANGES) as RangeKey[]).map((k) => `${k}: ${range(k)}. ${MEANING[k][0]!.toUpperCase()}${MEANING[k].slice(1)}.`),
    'split: true or false. At about 40% of the burn, every star splits into four. Good for a crossette.',
    'Numbers outside the range are moved to the nearest allowed value. Numbers left out use their default.',
    '',
    '## Drawing a picture (shape is "draw")',
    `points: [[x, y], ...], 2 to ${LIMITS.drawPoints} points. Coordinates are whole numbers from 0 to 100. The top left is [0, 0], the bottom right is [100, 100], and y grows downward. [50, 50] is the center of the firework.`,
    'Each point is the position of one star. Points are not joined by lines. To draw a line, place a point every 3 to 6 units along it, evenly spaced.',
    'Decide on the outline first, then share out the points by the length of each part. Keep the picture simple with few lines, and fill the range 10–90. Fine details blur together. Separate strokes can simply follow each other in the list. Calculate coordinates with code instead of guessing.',
    'Example, a circle: for i in 0..39: x = round(50 + 40*cos(2πi/40)), y = round(50 + 40*sin(2πi/40)).',
    'count must be at least the number of points, or the last points will be missing. Twice the number of points looks brighter and fuller. If split is true, multiply count by 3 as well.',
    'Good settings: fall 0–0.25, trail 0.05–0.15, size 1.2–1.6, tilt 0, radius 50 or more.',
    'For a picture in several colors, use several draw layers, one per color, with the same radius, fall and life so that they line up.',
    '',
    '## Building complex fireworks',
    'Flower with a heart of another color: outer sphere (radius 55, count 220) and inner sphere (radius 20, count 60, trail 0.1, contrasting color).',
    'Golden willow: sphere, life 4.4, fall 0.85, trail 1.3, glitter 0.35, size 0.8, gold.',
    'Palm tree: fountain, count 26, size 2, trail 1.1, glitter 0.8.',
    'Crossette: sphere, count 210, split true, life 2.7.',
    'Opening in stages: give the layers different delays (such as 0, 0.4, 0.8) and growing radii, like a flower opening petal by petal.',
    'Twinkling afterglow: the main layer burns out normally, and a second layer has the same radius but a longer life, strobe 1 and trail 0.05.',
    'Framed picture: put a draw or heart layer in the middle and add a ring with tilt 90 and a radius about 30% larger.',
    'Give each layer one job, and make layers clearly different in radius, color or timing. Layers stacked at the same radius turn into a white blob.',
    '',
    '## Check before output',
    `Total count is at most ${LIMITS.stars}; at most ${LIMITS.layers} layers; shapes are spelled correctly; colors are "#rrggbb"; every draw layer has points and a large enough count.`,
  ];
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** 一個欄位一行、座標不逐一換行，讓人也讀得下去 */
export function exportFile(name: string, recipe: Recipe): string {
  const layers = recipe.layers.map(({ colors, points, ...rest }) => ({
    ...rest,
    colors: colors.map(hex),
    ...(rest.shape === 'draw' && points
      ? { points: Array.from({ length: points.length / 2 }, (_, i) => [points[i * 2], points[i * 2 + 1]]) }
      : {}),
  }));
  const file = {
    format: FORMAT,
    version: 1,
    instruction: instructions(),
    name,
    recipe: { height: recipe.height, tail: hex(recipe.tail), layers },
  };
  return JSON.stringify(file, null, 2).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]');
}

/** 只回報種類與位置（例如 layers[0].radius），由介面翻譯成玩家的語言 */
export type Issue = {
  code: 'json' | 'format' | 'version' | 'missing' | 'invalid' | 'layers' | 'shape' | 'color' | 'number' | 'points' | 'stars' | 'clamped' | 'moved' | 'cut' | 'few';
  at?: string;
  n?: number;
  max?: number;
  from?: number;
  to?: number;
  options?: string;
};
export type Imported = { ok: true; name: string; recipe: Recipe; notes: Issue[] } | { ok: false; error: Issue };

class Problem extends Error {
  constructor(public issue: Issue) {
    super(issue.code);
  }
}
const fail = (code: Issue['code'], rest: Omit<Issue, 'code'> = {}): never => {
  throw new Problem({ code, ...rest });
};
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function color(v: unknown, at: string): number {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 0xffffff) return v;
  const digits = typeof v === 'string' ? v.trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i)?.[1] : undefined;
  if (!digits) return fail('color', { at });
  return parseInt(digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits, 16);
}

/** 讀取設定檔。問題會指出是哪一層的哪個欄位，方便使用者或 agent 修正。 */
export function importFile(text: string): Imported {
  const notes: Issue[] = [];
  try {
    // agent 常把 JSON 包在 ``` 裡
    const body = text.replace(/^\uFEFF/, '').trim().replace(/^```\w*\s*\n([\s\S]*?)\n```$/, '$1');
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      return fail('json');
    }
    if (!isObj(data) || (data.format !== undefined && data.format !== FORMAT)) return fail('format');
    if (data.version !== undefined && data.version !== 1) return fail('version');
    const r = data.recipe;
    if (!isObj(r)) return fail('missing', { at: 'recipe' });
    if (!Array.isArray(r.layers) || !r.layers.length) return fail('missing', { at: 'recipe.layers' });
    if (r.layers.length > LIMITS.layers) return fail('layers', { max: LIMITS.layers, n: r.layers.length });

    const number = (v: unknown, fallback: number, [min, max]: readonly [number, number, number], at: string): number => {
      if (v === undefined) return fallback;
      if (typeof v !== 'number' || !Number.isFinite(v)) return fail('number', { at });
      const to = Math.min(max, Math.max(min, v));
      if (to !== v) notes.push({ code: 'clamped', at, from: v, to });
      return to;
    };

    const layers = r.layers.map((l: unknown, i): Layer => {
      const at = `layers[${i}]`;
      if (!isObj(l)) return fail('invalid', { at });
      if (!SHAPES.includes(l.shape as Shape)) return fail('shape', { at: `${at}.shape`, options: SHAPES.join(', ') });
      if (!Array.isArray(l.colors) || l.colors.length !== 2) return fail('invalid', { at: `${at}.colors` });
      if (l.split !== undefined && typeof l.split !== 'boolean') return fail('invalid', { at: `${at}.split` });
      const layer: Layer = {
        ...DEFAULTS,
        shape: l.shape as Shape,
        split: l.split === true,
        colors: [color(l.colors[0], `${at}.colors[0]`), color(l.colors[1], `${at}.colors[1]`)],
      };
      for (const k of Object.keys(RANGES) as RangeKey[]) layer[k] = number(l[k], DEFAULTS[k], RANGES[k], `${at}.${k}`);
      if (layer.shape === 'draw') {
        const where = `${at}.points`;
        const flat: unknown[] = Array.isArray(l.points) ? l.points.flat() : [];
        if (flat.length < 4 || flat.length % 2 || !flat.every((n) => typeof n === 'number' && Number.isFinite(n))) return fail('points', { at: where });
        const points = flat as number[];
        if (points.some((n) => n < 0 || n > 100)) notes.push({ code: 'moved', at: where });
        if (points.length > LIMITS.drawPoints * 2) notes.push({ code: 'cut', at: where, max: LIMITS.drawPoints });
        layer.points = points.slice(0, LIMITS.drawPoints * 2);
        const needed = (layer.points.length / 2) * (layer.split ? 3 : 1);
        if (layer.count < needed) notes.push({ code: 'few', at: `${at}.count`, n: needed });
      }
      return layer;
    });
    const total = layers.reduce((n, l) => n + l.count, 0);
    if (total > LIMITS.stars) return fail('stars', { n: total, max: LIMITS.stars });

    const recipe = parseRecipe({
      v: 1,
      height: number(r.height, 130, HEIGHT_RANGE, 'height'),
      tail: r.tail === undefined ? 0xe8963c : color(r.tail, 'tail'),
      layers,
    });
    if (!recipe) return fail('invalid', { at: 'recipe' });
    return { ok: true, name: cleanName(data.name), recipe, notes };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, error: e.issue };
    throw e;
  }
}
