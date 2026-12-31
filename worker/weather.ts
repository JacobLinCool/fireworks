import { REGIONS, type CityId } from '../shared/places';
import type { Weather } from '../shared/weather';

const FRESH = 15 * 60_000;
const RETRY = 3 * 60_000;
/** 服務中斷時，舊資料最多再用這麼久 */
const STALE = 3 * 3600_000;
const FIELDS = 'weather_code,precipitation,cloud_cover,visibility,wind_speed_10m,wind_direction_10m';
const COORDS = Object.assign({}, ...Object.values(REGIONS)) as Record<CityId, readonly [number, number]>;

/** 免金鑰的 Open-Meteo。只送出城市的座標，不包含任何玩家的資料 */
async function ask(city: CityId, get: typeof fetch): Promise<Weather> {
  const [lat, lon] = COORDS[city];
  const res = await get(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=${FIELDS}&wind_speed_unit=ms&timeformat=unixtime&timezone=auto`,
    { signal: AbortSignal.timeout(5000) },
  );
  if (!res.ok) throw new Error(`天氣服務回應 ${res.status}`);
  const { current: c, utc_offset_seconds } = (await res.json()) as { current: Record<string, number>; utc_offset_seconds: number };
  const n = (v: unknown, fallback?: number) => {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (fallback === undefined) throw new Error('天氣資料不完整');
    return fallback;
  };
  return {
    at: n(c.time) * 1000,
    code: n(c.weather_code),
    wet: (n(c.precipitation, 0) * 3600) / n(c.interval, 3600),
    cloud: n(c.cloud_cover, 0) / 100,
    visibility: n(c.visibility, 24000),
    wind: [n(c.wind_direction_10m, 0), n(c.wind_speed_10m, 0)],
    offset: n(utc_offset_seconds, 0),
  };
}

/** 讀取天氣，過期就由其中一個請求負責更新。取不到時回傳 null，畫面會用晴朗的夜空 */
export async function weatherOf(db: D1Database, city: CityId, get: typeof fetch = (...a) => fetch(...a), now = Date.now()): Promise<Weather | null> {
  const row = await db.prepare('SELECT data, next_at FROM weather WHERE place = ?1').bind(city).first<{ data: string | null; next_at: number }>();
  const saved = row?.data ? (JSON.parse(row.data) as Weather) : null;
  const usable = saved && now - saved.at < STALE ? saved : null;
  if (row && row.next_at > now) return usable;
  // 先把下次更新的時間往後推；推成功的那一個才去問
  const mine = await db
    .prepare('INSERT INTO weather (place, next_at) VALUES (?1, ?2) ON CONFLICT (place) DO UPDATE SET next_at = excluded.next_at WHERE next_at <= ?3 RETURNING place')
    .bind(city, now + RETRY, now)
    .first();
  if (!mine) return usable;
  try {
    const fresh = await ask(city, get);
    await db.prepare('UPDATE weather SET data = ?2, next_at = ?3 WHERE place = ?1').bind(city, JSON.stringify(fresh), now + FRESH).run();
    return fresh;
  } catch (e) {
    console.error(e);
    return usable;
  }
}
