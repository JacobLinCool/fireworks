/** 一座城市目前的天氣 */
export interface Weather {
  /** 觀測時間（ms） */
  at: number;
  /** WMO 天氣代碼 */
  code: number;
  /** 降水量，換算成每小時毫米 */
  wet: number;
  /** 雲量 0–1 */
  cloud: number;
  /** 能見度（公尺） */
  visibility: number;
  /** 風從哪個方位吹來（度），以及每秒公尺 */
  wind: [from: number, speed: number];
  /** 當地時間與 UTC 相差的秒數 */
  offset: number;
}

export type Sort = 'clear' | 'cloudy' | 'overcast' | 'fog' | 'rain' | 'snow' | 'storm';

export function sortOf({ code, cloud }: Pick<Weather, 'code' | 'cloud'>): Sort {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  return cloud > 0.85 ? 'overcast' : cloud > 0.3 ? 'cloudy' : 'clear';
}
