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
  count: '星的數量',
  radius: '綻放半徑，公尺。畫面上一朵中型煙火約 45',
  life: '燃燒秒數。牡丹約 2，垂柳約 4 以上',
  fall: '下墜程度。0 完全不墜，1 為一般重力。圖案類建議 0.3 以下，才不會變形',
  trail: '拖尾長度，秒。0.1 以下是光點，0.4 是線條，1 以上是長長的金柳',
  size: '每顆星的大小倍率',
  glitter: '沿途灑落的金粉量',
  strobe: '閃爍強度，後半段開始明滅',
  delay: '比第一層晚幾秒綻放。用來做「先開小花，再開大花」的層次',
  tilt: '角度。ring、saturn、spiral：0 是水平（從岸邊看是一條線），90 是正面朝向觀眾。heart、star、draw：0 是正面朝向觀眾，90 會變成側面，看不出圖案',
};

const SHAPE_MEANING: Record<Shape, string> = {
  sphere: '圓球，最經典的牡丹或菊花',
  ring: '單一圓環，記得給 tilt',
  saturn: '小圓球加外環',
  heart: '愛心輪廓',
  star: '五角星輪廓',
  spiral: '三臂漩渦，建議 tilt 60 以上',
  fountain: '往上噴的椰子樹形，count 少（20–40）、size 大才好看',
  draw: '自訂圖案，要另外提供 points',
};

export function instructions(): string[] {
  const range = (k: RangeKey) => `${RANGES[k][0]}–${RANGES[k][1]}`;
  return [
    '這是「放煙火」遊戲的煙火設定檔。請只修改 name 與 recipe，改完後輸出完整、合法的 JSON（不要加註解），讓使用者匯入工坊。format 與 version 請保持原樣；instruction 可以保留也可以刪除，匯入時會忽略。',
    '',
    '## 結構',
    `name：煙火名稱，最多 ${LIMITS.nameLength} 個字。`,
    `recipe.height：開花高度，公尺，${HEIGHT_RANGE[0]}–${HEIGHT_RANGE[1]}。半徑越大就要開得越高，建議 height 至少比最大的 radius 多 40。`,
    'recipe.tail：升空尾焰的顏色。',
    `recipe.layers：1 到 ${LIMITS.layers} 層。每層是一組獨立的星，都從同一個中心綻放，疊在一起就是完整的煙火。所有層的 count 合計不可超過 ${LIMITS.stars}。`,
    '',
    '## 每一層的欄位',
    `shape：${SHAPES.map((s) => `${s}（${SHAPE_MEANING[s]}）`).join('、')}。`,
    'colors：[綻放時, 消散時]，格式為 "#rrggbb"，燃燒過程會從前者漸變到後者。夜空是深藍色，請用明亮飽和的顏色，太暗會看不見。',
    ...(Object.keys(RANGES) as RangeKey[]).map((k) => `${k}：${range(k)}。${MEANING[k]}。`),
    'split：true 或 false。燒到約四成時，每顆星再裂成四顆，適合做千輪菊。',
    '超出範圍的數值會自動調整到最接近的合法值；省略的數值欄位會使用預設值。',
    '',
    '## 手繪圖案（shape 為 "draw"）',
    `points：[[x, y], ...]，2 到 ${LIMITS.drawPoints} 個點。座標是 0–100 的整數，左上角為 [0, 0]，右下角為 [100, 100]，y 往下增加。[50, 50] 是煙火的中心。`,
    '每個點就是一顆星的位置，點與點之間不會連線。要畫線，就沿著線每隔 3 到 6 個單位放一個點，間距盡量一致。',
    '先決定輪廓，再依各段長度分配點數。圖案要簡單、線條少，並用滿 10–90 的範圍；細節太多會糊成一團。不相連的筆畫直接接著列出即可。建議用程式計算座標，不要憑感覺填。',
    '例如圓形：for i in 0..39：x = round(50 + 40*cos(2πi/40))，y = round(50 + 40*sin(2πi/40))。',
    'count 必須大於或等於點數，否則排在後面的點不會出現；設為點數的 2 倍會更亮更扎實。如果 split 為 true，count 要再乘以 3。',
    '建議搭配：fall 0–0.25、trail 0.05–0.15、size 1.2–1.6、tilt 0、radius 50 以上。',
    '想要多種顏色的圖案，就把圖案拆成多層 draw，每層一種顏色，並使用相同的 radius、fall 與 life，位置才會對齊。',
    '',
    '## 做出複雜的煙火',
    '花芯：外層 sphere（radius 55、count 220），內層 sphere（radius 20、count 60、trail 0.1、對比色）。',
    '金柳：sphere，life 4.4、fall 0.85、trail 1.3、glitter 0.35、size 0.8，金色。',
    '椰子樹：fountain，count 26、size 2、trail 1.1、glitter 0.8。',
    '千輪菊：sphere，count 210、split true、life 2.7。',
    '接續綻放：各層用不同的 delay（例如 0、0.4、0.8），半徑由小到大，像花一層層打開。',
    '殘影閃爍：主層正常熄滅，另一層用相同 radius，但 life 更長、strobe 1、trail 0.05。',
    '圖案加外框：draw 或 heart 放中間，外面加一層 ring，tilt 90、radius 比圖案大三成。',
    '每層只負責一個效果，讓層與層在半徑、顏色或時間上明顯不同；全部疊在同一個半徑會變成一團白光。',
    '',
    '## 輸出前檢查',
    `count 合計不超過 ${LIMITS.stars}；層數不超過 ${LIMITS.layers}；shape 拼字正確；顏色都是 "#rrggbb"；draw 層都有 points，而且 count 足夠。`,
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

export type Imported = { ok: true; name: string; recipe: Recipe; notes: string[] } | { ok: false; error: string };

class Problem extends Error {}
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function color(v: unknown, where: string): number {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 0xffffff) return v;
  const m = typeof v === 'string' ? v.trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i) : null;
  if (!m) throw new Problem(`${where}的顏色要寫成 "#rrggbb"`);
  const digits = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join('') : m[1]!;
  return parseInt(digits, 16);
}

/** 讀取設定檔。錯誤訊息會指出是哪一層的哪個欄位，方便使用者或 agent 修正。 */
export function importFile(text: string): Imported {
  const notes: string[] = [];
  try {
    // agent 常把 JSON 包在 ``` 裡
    const body = text.replace(/^\uFEFF/, '').trim().replace(/^```\w*\s*\n([\s\S]*?)\n```$/, '$1');
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      throw new Problem('這不是合法的 JSON，請確認內容完整、沒有註解或多餘的逗號');
    }
    if (!isObj(data)) throw new Problem('設定檔的最外層要是一個物件');
    if (data.format !== undefined && data.format !== FORMAT) throw new Problem('這不是煙火設定檔');
    if (data.version !== undefined && data.version !== 1) throw new Problem('這個設定檔的版本太新，目前無法讀取');
    const r = data.recipe;
    if (!isObj(r)) throw new Problem('缺少 recipe');
    if (!Array.isArray(r.layers) || !r.layers.length) throw new Problem('recipe.layers 至少要有一層');
    if (r.layers.length > LIMITS.layers) throw new Problem(`最多 ${LIMITS.layers} 層，這個檔案有 ${r.layers.length} 層`);

    const number = (v: unknown, fallback: number, [min, max]: readonly [number, number, number], where: string) => {
      if (v === undefined) return fallback;
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Problem(`${where} 要是數字`);
      const fixed = Math.min(max, Math.max(min, v));
      if (fixed !== v) notes.push(`${where} 已從 ${v} 調整為 ${fixed}`);
      return fixed;
    };

    const layers = r.layers.map((l: unknown, i): Layer => {
      const at = `第 ${i + 1} 層`;
      if (!isObj(l)) throw new Problem(`${at}的格式不正確`);
      if (!SHAPES.includes(l.shape as Shape)) throw new Problem(`${at}的 shape 要是 ${SHAPES.join('、')} 其中之一`);
      if (!Array.isArray(l.colors) || l.colors.length !== 2) throw new Problem(`${at}的 colors 要有兩個顏色`);
      if (l.split !== undefined && typeof l.split !== 'boolean') throw new Problem(`${at} split 要是 true 或 false`);
      const layer: Layer = {
        ...DEFAULTS,
        shape: l.shape as Shape,
        split: l.split === true,
        colors: [color(l.colors[0], at), color(l.colors[1], at)],
      };
      for (const k of Object.keys(RANGES) as RangeKey[]) layer[k] = number(l[k], DEFAULTS[k], RANGES[k], `${at} ${k}`);
      if (layer.shape === 'draw') {
        const flat = Array.isArray(l.points) ? l.points.flat() : [];
        if (flat.length < 4 || flat.length % 2 || !flat.every((n) => typeof n === 'number' && Number.isFinite(n))) {
          throw new Problem(`${at}是手繪圖案，points 要是至少兩個 [x, y] 座標`);
        }
        const points = flat as number[];
        if (points.some((n) => n < 0 || n > 100)) notes.push(`${at}有超出 0–100 的座標，已移到邊緣`);
        if (points.length > LIMITS.drawPoints * 2) notes.push(`${at}的點超過 ${LIMITS.drawPoints} 個，多的已略過`);
        layer.points = points.slice(0, LIMITS.drawPoints * 2);
        const needed = (layer.points.length / 2) * (layer.split ? 3 : 1);
        if (layer.count < needed) notes.push(`${at}的星數少於圖案需要的 ${needed} 顆，圖案會缺一塊`);
      }
      return layer;
    });
    const total = layers.reduce((n, l) => n + l.count, 0);
    if (total > LIMITS.stars) throw new Problem(`所有層的 count 合計 ${total}，上限是 ${LIMITS.stars}`);

    const recipe = parseRecipe({
      v: 1,
      height: number(r.height, 130, HEIGHT_RANGE, 'height'),
      tail: r.tail === undefined ? 0xe8963c : color(r.tail, '尾焰'),
      layers,
    });
    if (!recipe) throw new Problem('設定檔的內容不正確');
    return { ok: true, name: cleanName(data.name), recipe, notes };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, error: e.message };
    throw e;
  }
}
