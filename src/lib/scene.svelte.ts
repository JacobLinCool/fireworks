import { isPlace, nearestCity, type PlaceId } from '../../shared/places';
import { t } from './i18n.svelte';
import { toast } from './toast.svelte';

const STORE = 'fireworks:place';

/** 粗略定位：只要大概位置，取到小數一位（約十公里）再比對，座標不離開這台裝置 */
async function whereabouts(): Promise<PlaceId> {
  const { coords } = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, maximumAge: 864e5, timeout: 12000 }),
  );
  const coarse = (v: number) => Math.round(v * 10) / 10;
  return nearestCity(coarse(coords.latitude), coarse(coords.longitude));
}

/** 四周的城市背景 */
class Scene {
  /** 玩家自己的場景。null 代表還沒決定，畫面先用湖邊 */
  mine = $state<PlaceId | null>(null);
  /** 頁面指定的場景，例如煙火秀作者選的城市 */
  fixed = $state<PlaceId | undefined>();
  /** 編排煙火秀時，選單改成設定那場秀的場景 */
  edit = $state.raw<((place: PlaceId) => void) | null>(null);
  locating = $state(false);
  current = $derived<PlaceId>(this.fixed ?? this.mine ?? 'lake');

  constructor() {
    const saved = localStorage.getItem(STORE);
    if (isPlace(saved)) this.mine = saved;
  }

  choose(place: PlaceId) {
    this.fixed = undefined;
    this.mine = place;
    localStorage.setItem(STORE, place);
  }

  async locate() {
    if (this.locating) return;
    this.locating = true;
    try {
      const place = await whereabouts();
      this.choose(place);
      toast(t('scene.found', { place: t(`place.${place}`) }));
    } catch {
      if (!this.mine) this.choose('lake');
      toast(t('scene.none'), true);
    } finally {
      this.locating = false;
    }
  }
}

export const scene = new Scene();
