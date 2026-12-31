import { REGIONS, type CityId, type PlaceId } from '../../shared/places';
import { sortOf, type Weather } from '../../shared/weather';
import { CALM, skyOf } from '../engine/sky';
import { i18n } from './i18n.svelte';
import { view } from './view.svelte';

const COORDS = Object.assign({}, ...Object.values(REGIONS)) as Record<CityId, readonly [number, number]>;
const REFRESH = 10 * 60_000;

/** 目前場景的天氣與天色。取不到天氣時，天色仍然照當地時間 */
class LiveWeather {
  now = $state.raw<Weather | null>(null);
  private known = new Map<CityId, { data: Weather | null; read: number }>();

  /** 套用到畫面，並定時更新。回傳停止的函式 */
  follow(place: PlaceId, live: boolean): () => void {
    const stage = view.stage;
    this.now = null;
    if (!stage) return () => {};
    if (place === 'lake' || !live) {
      stage.setSky(CALM);
      return () => {};
    }
    let stopped = false;
    const apply = () => {
      const data = this.known.get(place)?.data ?? null;
      this.now = data;
      stage.setSky(skyOf(COORDS[place], data, Date.now()));
    };
    const refresh = async () => {
      apply();
      if (document.hidden || Date.now() - (this.known.get(place)?.read ?? 0) < REFRESH) return;
      try {
        const res = await fetch(`/api/weather/${place}`);
        if (res.ok) this.known.set(place, { data: (await res.json()) as Weather | null, read: Date.now() });
      } catch {
        // 離線時沿用上一次的天氣，下一分鐘再試
      }
      if (!stopped) apply();
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 60_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }

  sort = $derived(this.now && sortOf(this.now));
  /** 觀測時的當地時間 */
  clock = $derived(
    this.now && new Date(this.now.at + this.now.offset * 1000).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' }),
  );
}

export const weather = new LiveWeather();
