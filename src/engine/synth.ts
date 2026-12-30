/**
 * 煙火聲音的合成。只在開啟音效時算一次，之後重複播放，所以播放時幾乎不花 CPU。
 *
 * 爆炸聲分三層：衝擊波、主體、隆隆聲。頻率分布與衰減時間以真實煙火錄音校正：
 * 能量集中在 250–1000 Hz，開頭非常尖銳，約 0.15 秒就減弱一大半。
 */
type Random = () => number;
const TAU = Math.PI * 2;

/** 帶通濾波後的噪音，隨時間指數衰減，加到 out 上 */
function band(out: Float32Array, rate: number, random: Random, hz: number, q: number, gain: number, decay: number, from = 0) {
  const w = (TAU * hz) / rate;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b = alpha / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - alpha) / a0;
  // 頻帶越窄，通過的噪音越小，先補回來才好調整各頻帶的比例
  const level = gain * Math.sqrt((rate * q) / (hz * 3));
  const start = Math.floor(from * rate);
  const fall = Math.exp(-1 / (decay * rate));
  let envelope = level;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = start; i < out.length && envelope > level * 1e-4; i++) {
    const x = random() * 2 - 1;
    const y = b * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i]! += y * envelope * Math.min(1, (i - start) / (0.002 * rate));
    envelope *= fall;
  }
}

/** 爆炸的壓力波形（Friedlander）：瞬間升到最高，接著降到低於大氣壓，再回復 */
function shock(out: Float32Array, rate: number, at: number, seconds: number, gain: number) {
  const start = Math.floor(at * rate);
  const n = Math.min(out.length - start, Math.ceil(seconds * 7 * rate));
  for (let i = 0; i < n; i++) {
    const t = i / rate / seconds;
    out[start + i]! += gain * (1 - t) * Math.exp(-t);
  }
}

function normalize(out: Float32Array, peak = 1) {
  let max = 0;
  for (const v of out) max = Math.max(max, Math.abs(v));
  if (max) for (let i = 0; i < out.length; i++) out[i]! *= peak / max;
  return out;
}

/** 一次綻放的爆炸聲 */
export function boom(rate: number, random: Random): Float32Array {
  const out = new Float32Array(Math.floor(rate * 2));
  shock(out, rate, 0, 0.0007, 1);
  shock(out, rate, 0.0004, 0.0022, 0.55);
  // 藥球各部分不會同時炸開，緊接著有一小串碎裂聲
  for (let i = 0; i < 9; i++) shock(out, rate, 0.003 + random() ** 2 * 0.07, 0.0002 + random() * 0.0007, (random() - 0.35) * 0.4);
  const v = () => 0.8 + random() * 0.4;
  band(out, rate, random, 75 * v(), 0.8, 0.032, 0.26);
  band(out, rate, random, 160 * v(), 0.9, 0.05, 0.13);
  band(out, rate, random, 330 * v(), 0.9, 0.115, 0.075);
  band(out, rate, random, 620 * v(), 0.8, 0.16, 0.06);
  band(out, rate, random, 1300 * v(), 0.7, 0.105, 0.05);
  band(out, rate, random, 3200 * v(), 0.6, 0.05, 0.035);
  // 空氣中的餘響
  band(out, rate, random, 380 * v(), 0.5, 0.012, 0.4, 0.03);
  return normalize(out);
}

/** 從遠山傳回的回音：尖銳的部分已經散開，只剩一陣起伏的低鳴 */
export function rumble(rate: number, random: Random): Float32Array {
  const out = new Float32Array(Math.floor(rate * 4));
  for (let i = 0; i < 16; i++) {
    const at = random() ** 1.4 * 1.8;
    band(out, rate, random, 90 + random() * 260, 0.8, (0.5 + random()) * Math.exp(-at * 0.9), 0.18 + random() * 0.3, at);
  }
  return normalize(out);
}

/** 金粉燃燒的劈啪聲：很多小型爆裂，疏密不一 */
export function crackle(rate: number, random: Random, perSecond: number): Float32Array {
  const out = new Float32Array(Math.floor(rate * 2.4));
  const n = Math.floor(perSecond * 2.4);
  for (let i = 0; i < n; i++) shock(out, rate, random() * 2.35, 0.00006 + random() * 0.0002, (0.15 + random() ** 3) * (random() < 0.5 ? -1 : 1));
  return normalize(out);
}

/** 發射筒的悶響 */
export function thump(rate: number, random: Random): Float32Array {
  const out = new Float32Array(Math.floor(rate * 0.7));
  shock(out, rate, 0, 0.0035, 0.8);
  band(out, rate, random, 95, 1, 0.12, 0.09);
  band(out, rate, random, 240, 0.8, 0.1, 0.05);
  band(out, rate, random, 1100, 0.6, 0.025, 0.06);
  return normalize(out);
}

export function noise(rate: number, random: Random, seconds: number): Float32Array {
  return Float32Array.from({ length: Math.floor(rate * seconds) }, () => random() * 2 - 1);
}

/** 空曠湖面的殘響。空氣先吸收高頻，所以越到後面越悶 */
export function openAir(rate: number, random: Random): Float32Array {
  const out = new Float32Array(Math.floor(rate * 3.2));
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const cut = 1 - Math.exp((-TAU * (2600 * Math.exp(-t * 1.6) + 180)) / rate);
    low += cut * (random() * 2 - 1 - low);
    out[i] = low * Math.exp(-t * 2) * Math.min(1, t / 0.05) * (0.6 + 0.4 * Math.sin(t * 9 + random() * 0.2));
  }
  return out;
}

/** 空氣吸收（ISO 9613-1，20°C、相對溼度 70%），每公尺減少的分貝數 */
export function absorption(hz: number): number {
  const T = 293.15;
  const h = 70 * 10 ** (-6.8346 * (273.16 / T) ** 1.261 + 4.6151);
  const oxygen = 24 + (4.04e4 * h * (0.02 + h)) / (0.391 + h);
  const nitrogen = 9 + 280 * h;
  const f2 = hz * hz;
  return 8.686 * f2 * (1.84e-11 + 0.01275 * Math.exp(-2239.1 / T) / (oxygen + f2 / oxygen) + 0.1068 * Math.exp(-3352 / T) / (nitrogen + f2 / nitrogen));
}

/** 經過這段距離後，減弱 3 分貝的頻率。用來設定低通濾波器 */
export function clearUpTo(meters: number): number {
  let low = 200;
  let high = 20000;
  for (let i = 0; i < 18; i++) {
    const mid = Math.sqrt(low * high);
    if (absorption(mid) * meters < 3) low = mid;
    else high = mid;
  }
  return low;
}
