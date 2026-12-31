import type { Weather } from '../../shared/weather';
import { sortOf } from '../../shared/weather';

/** 畫面需要的天空狀態，每一項都是 0–1，除非另外註明 */
export interface Sky {
  /** 暮色：0 是深夜，1 是日落後不久 */
  dusk: number;
  /** 餘暉的方向：1 是傍晚（右側），-1 是清晨（左側） */
  side: number;
  /** 還亮著的窗戶比例 */
  lit: number;
  cloud: number;
  rain: number;
  snow: number;
  /** 額外的霧，每公尺減少的比例 */
  mist: number;
  /** 風吹去的方向，每秒公尺。x 向東，z 向南 */
  wind: [x: number, z: number];
}

export const CALM: Sky = { dusk: 0, side: 1, lit: 1, cloud: 0, rain: 0, snow: 0, mist: 0, wind: [1.8, 0] };

const RAD = Math.PI / 180;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** 太陽的高度角（度）與當地太陽時（0–24）。用天文年曆的近似公式，誤差遠小於一度 */
export function sun(lat: number, lon: number, ms: number): { altitude: number; hour: number } {
  const d = ms / 864e5 - 10957.5; // 從 2000 年 1 月 1 日正午起算的天數
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 3.6e-7 * d) * RAD;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)) / RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(l));
  const angle = (((280.46062 + 360.98564737 * d + lon - ascension) % 360) + 360) % 360;
  const altitude = Math.asin(Math.sin(lat * RAD) * Math.sin(declination) + Math.cos(lat * RAD) * Math.cos(declination) * Math.cos(angle * RAD));
  return { altitude: altitude / RAD, hour: (angle / 15 + 12) % 24 };
}

/** 白天看不清楚煙火，所以最亮只到日落後的暮色，太陽低於地平線 5 度以後才照實變暗 */
export function skyOf([lat, lon]: readonly [number, number], weather: Weather | null, ms: number): Sky {
  const { altitude, hour } = sun(lat, lon, ms);
  const dusk = smooth(-15, -5, altitude);
  // 入夜後燈火通明，過了午夜慢慢熄掉，清晨再亮起一些
  const late = hour < 12 ? 1 - 0.6 * smooth(0, 2.5, hour) + 0.25 * smooth(4.5, 6.5, hour) : 1;
  const sky: Sky = { ...CALM, dusk, side: hour < 12 ? -1 : 1, lit: late * (1 - 0.25 * dusk) };
  if (!weather) return sky;
  const sort = sortOf(weather);
  const falling = Math.max(0.3, clamp(Math.sqrt(weather.wet / 9)));
  if (sort === 'rain' || sort === 'storm') sky.rain = falling * 0.65; // 雨勢和雨聲都收斂一些，不搶煙火
  if (sort === 'snow') sky.snow = falling;
  sky.cloud = sky.rain || sky.snow ? Math.max(0.8, weather.cloud) : weather.cloud;
  sky.mist = Math.min(0.0013, Math.max(0, 2 / Math.max(500, weather.visibility) - 0.0001));
  const [from, speed] = weather.wind;
  const blow = Math.min(12, speed);
  sky.wind = [-Math.sin(from * RAD) * blow, Math.cos(from * RAD) * blow];
  return sky;
}
