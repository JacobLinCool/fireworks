import type { Recipe } from '../../shared/recipe';
import { distribute, seeded, tilt } from '../engine/shapes';

/** 平版印刷的底色。每顆煙火依內容固定配一色 */
const GROUNDS = ['#1d2f6f', '#0f4a55', '#5a1f3d', '#3a2468', '#7a2a1c'];

export interface Plate {
  ground: string;
  marks: { d: string; color: string; width: number }[];
}

const cache = new WeakMap<Recipe, Plate>();
const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** 把配方畫成型錄圖版。每層合併成兩條 path，一次顯示上百張也很輕。 */
export function plate(recipe: Recipe): Plate {
  const hit = cache.get(recipe);
  if (hit) return hit;
  const f = (v: number) => v.toFixed(1);
  // 先算出所有星的落點，再縮放置中，不對稱的形狀（例如噴泉）才不會偏掉
  const drawn = recipe.layers.map((layer) => {
    const outline = ['heart', 'star', 'draw'].includes(layer.shape);
    const n = Math.min(layer.count, outline ? 54 : layer.shape === 'fountain' ? 22 : 46);
    const drop = layer.fall * layer.life * layer.life * 1.7;
    const stars = tilt(distribute(layer, n, seeded(5)), layer).map(([x, y, z]) => ({
      x: x * layer.radius,
      y: -(y * 0.92 + z * 0.38) * layer.radius,
      drop,
    }));
    return { layer, outline, stars };
  });
  const xs = drawn.flatMap((d) => d.stars.map((p) => p.x));
  const ys = [0, ...drawn.flatMap((d) => d.stars.map((p) => p.y + p.drop))];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = 82 / Math.max(right - left, bottom - top, 1);
  const px = (x: number) => 50 + (x - (left + right) / 2) * scale;
  const py = (y: number) => 50 + (y - (top + bottom) / 2) * scale;

  const marks: Plate['marks'] = [];
  for (const { layer, outline, stars } of drawn) {
    const start = 1 - Math.min(0.85, 0.12 + layer.trail * 0.7);
    let lines = '';
    let dots = '';
    for (const p of stars) {
      const end = `${f(px(p.x))} ${f(py(p.y + p.drop))}`;
      if (!outline) lines += `M${f(px(p.x * start))} ${f(py(p.y * start))}Q${f(px(p.x * 0.9))} ${f(py(p.y * 0.95))} ${end}`;
      dots += `M${end}h0`;
    }
    if (lines) marks.push({ d: lines, color: css(layer.colors[0]), width: 0.9 * layer.size + 0.3 });
    marks.push({ d: dots, color: css(layer.colors[1]), width: (outline ? 3 : 2.3) * Math.sqrt(layer.size) });
  }
  const key = recipe.layers.reduce((s, l) => s + l.colors[0] + l.count * 7 + l.radius * 13, recipe.height);
  const result = { ground: GROUNDS[key % GROUNDS.length]!, marks };
  cache.set(recipe, result);
  return result;
}
