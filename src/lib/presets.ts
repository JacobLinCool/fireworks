import type { Layer, Recipe } from '../../shared/recipe';
import type { Launch } from '../engine/timeline';
import { duration, riseTime } from '../engine/timing';
import { seeded } from '../engine/shapes';
import type { Cue } from '../../shared/show';

/** 煙火的顏色來自金屬鹽的焰色 */
export const SALTS = [
  { id: 'strontium', hex: 0xff2a1f },
  { id: 'calcium', hex: 0xff7a1c },
  { id: 'sodium', hex: 0xffc21f },
  { id: 'charcoal', hex: 0xe8963c },
  { id: 'barium', hex: 0x2fe06a },
  { id: 'cyan', hex: 0x1fc7d9 },
  { id: 'copper', hex: 0x2f62ff },
  { id: 'potassium', hex: 0xa044ff },
  { id: 'lithium', hex: 0xff4d8d },
  { id: 'magnesium', hex: 0xf2f4ff },
] as const;
const C = Object.fromEntries(SALTS.map((s) => [s.id, s.hex])) as Record<(typeof SALTS)[number]['id'], number>;

export const layer = (over: Partial<Layer> = {}): Layer => ({
  shape: 'sphere', count: 160, radius: 45, life: 2, fall: 0.5, trail: 0.35, size: 1,
  glitter: 0, strobe: 0, split: false, delay: 0, tilt: 0, colors: [C.strontium, C.sodium], ...over,
});
const recipe = (height: number, ...layers: Layer[]): Recipe => ({ v: 1, height, tail: C.charcoal, layers });

export const PRESETS = [
  { id: 'peony', recipe: recipe(130,
    layer({ count: 220, radius: 52, colors: [C.strontium, C.lithium] }),
    layer({ count: 60, radius: 22, trail: 0.15, colors: [C.sodium, C.magnesium] })) },
  { id: 'willow', recipe: recipe(165,
    layer({ count: 150, radius: 58, life: 4.4, fall: 0.85, trail: 1.3, size: 0.8, glitter: 0.35, colors: [C.sodium, C.charcoal] })) },
  { id: 'saturn', recipe: recipe(135,
    layer({ count: 140, radius: 24, trail: 0.1, colors: [C.copper, C.cyan] }),
    layer({ shape: 'ring', count: 90, radius: 56, tilt: 24, trail: 0.45, colors: [C.magnesium, C.potassium] })) },
  { id: 'palm', recipe: recipe(120,
    layer({ shape: 'fountain', count: 26, radius: 62, life: 2.6, fall: 0.9, trail: 1.1, size: 2.1, glitter: 0.8, colors: [C.sodium, C.charcoal] })) },
  { id: 'heart', recipe: recipe(125,
    layer({ shape: 'heart', count: 110, radius: 46, trail: 0.1, fall: 0.25, size: 1.3, colors: [C.lithium, C.strontium] }),
    layer({ shape: 'heart', count: 60, radius: 26, trail: 0.1, fall: 0.25, delay: 0.25, colors: [C.magnesium, C.lithium] })) },
  { id: 'crossette', recipe: recipe(155,
    layer({ count: 210, radius: 50, life: 2.7, trail: 0.3, split: true, colors: [C.calcium, C.cyan] })) },
  { id: 'galaxy', recipe: recipe(145,
    layer({ shape: 'spiral', count: 230, radius: 62, tilt: 68, life: 2.8, trail: 0.4, fall: 0.2, colors: [C.magnesium, C.copper] }),
    layer({ count: 50, radius: 14, trail: 0.1, colors: [C.sodium, C.calcium] })) },
  { id: 'strobe', recipe: recipe(150,
    layer({ count: 190, radius: 55, life: 3.4, fall: 0.35, trail: 0.05, strobe: 1, size: 1.1, colors: [C.barium, C.magnesium] }),
    layer({ count: 80, radius: 30, life: 1.4, colors: [C.barium, C.sodium] })) },
] as const;

export function randomRecipe(): Recipe {
  const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
  const between = (a: number, b: number, step = 0.05) => +(Math.round((a + Math.random() * (b - a)) / step) * step).toFixed(2);
  const shapes = ['sphere', 'sphere', 'sphere', 'ring', 'saturn', 'spiral', 'fountain', 'star', 'heart'] as const;
  const n = pick([1, 2, 2, 3]);
  return {
    v: 1,
    height: Math.round(between(100, 180, 1)),
    tail: pick(SALTS).hex,
    layers: Array.from({ length: n }, (_, i) => {
      const willow = Math.random() < 0.25;
      return layer({
        shape: pick(shapes),
        count: Math.round(between(60, 240, 10)),
        radius: Math.round(between(25, 65, 1) * (1 - i * 0.25)),
        life: willow ? between(3, 4.5, 0.1) : between(1.4, 2.8, 0.1),
        fall: willow ? between(0.7, 1) : between(0.15, 0.6),
        trail: willow ? between(0.8, 1.4) : between(0.05, 0.6),
        size: between(0.7, 1.6, 0.1),
        glitter: Math.random() < 0.35 ? between(0.2, 0.8) : 0,
        strobe: Math.random() < 0.2 ? between(0.5, 1) : 0,
        split: Math.random() < 0.18,
        delay: i ? pick([0, 0, 0.25, 0.5]) : 0,
        tilt: pick([0, 0, 20, 35, 60]),
        colors: [pick(SALTS).hex, pick(SALTS).hex],
      });
    }),
  };
}

/** 自動編排：開場獨奏、左右對稱、扇形推進、滿場收尾。回傳開花時間對齊的發射表。 */
export function compose(recipes: Recipe[], seed = 1): Cue[] {
  if (!recipes.length) return [];
  const random = seeded(seed);
  const cues: Cue[] = [];
  const n = recipes.length;
  const at = (seconds: number, i: number, x: number, z: number) => {
    const k = i % n;
    // 不同高度的煙火升空時間不同，往前推才能同時開花
    cues.push([Math.max(0, Math.round((seconds + 3.4 - riseTime(recipes[k]!)) * 1000)), k, Math.round(x), Math.round(z)]);
  };
  let t = 0;
  for (let i = 0; i < Math.min(4, Math.max(2, n)); i++, t += 2.6) at(t, i, (random() - 0.5) * 120, (random() - 0.5) * 60);
  for (let i = 0; i < 5; i++, t += 1.9) {
    const x = 60 + i * 26;
    at(t, i, -x, -20);
    at(t, i, x, -20);
  }
  for (let round = 0; round < 2; round++, t += 1.6) {
    for (let i = 0; i < 7; i++, t += 0.28) {
      const k = round ? 6 - i : i;
      at(t, round + 1, (k - 3) * 62, -40 + Math.abs(k - 3) * 22);
    }
  }
  t += 0.8;
  for (let i = 0; i < 22; i++, t += 0.24) at(t, Math.floor(random() * n), (random() - 0.5) * 380, (random() - 0.5) * 200);
  t += 0.8;
  const big = recipes.reduce((best, r, i) => (duration(r) > duration(recipes[best]!) ? i : best), 0);
  for (let i = -2; i <= 2; i++) at(t, big, i * 82, -30);
  return cues.sort((a, b) => a[0] - b[0]);
}

export const toLaunches = (cues: Cue[], recipes: (Recipe | undefined)[]): Launch[] =>
  cues.flatMap(([t, i, x, z]) => (recipes[i] ? [{ t: t / 1000, recipe: recipes[i], x, z }] : []));
