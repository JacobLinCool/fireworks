import type { Recipe } from '../../shared/recipe';

// 不依賴 three.js，介面可以在引擎載入前就使用
export const riseTime = (r: Recipe) => 1.1 + r.height / 95;
const layerEnd = (l: Recipe['layers'][number]) => l.delay + l.life * 1.15 + Math.max(l.trail, l.glitter > 0 ? 1.3 : 0);
/** 從發射到完全熄滅的秒數，包含最後的餘煙 */
export const duration = (r: Recipe) => riseTime(r) + Math.max(...r.layers.map(layerEnd), 3) + 0.2;
