/// <reference types="vite/client" />
import type { CityId } from '../../shared/places';
import { Kit, type Built, type City } from './kit';

/** 每座城市各自一個檔案，選到才下載 */
const FILES = import.meta.glob<{ default: City }>('./cities/*.ts');

export type Scenery = City & Built;

declare global {
  /** 正在載入可以晚點再試的檔案，index.html 不要因此重新整理頁面 */
  var quietLoad: boolean | undefined;
}

/**
 * 部署後的短時間內，新檔案可能還沒送達，所以先安靜地重試。
 * 最後一次才交給 index.html 重新整理：還是失敗，多半是這個頁面已經是舊版。
 */
async function patiently<T>(load: () => Promise<T>, waits = [1500, 4000]): Promise<T> {
  for (const wait of waits) {
    globalThis.quietLoad = true;
    try {
      return await load();
    } catch {
      await new Promise((done) => setTimeout(done, wait));
    } finally {
      globalThis.quietLoad = false;
    }
  }
  return load();
}

export async function loadCity(id: CityId): Promise<Scenery> {
  const load = FILES[`./cities/${id}.ts`];
  if (!load) throw new Error(`沒有這座城市：${id}`);
  const c = (await patiently(load)).default;
  const kit = new Kit([...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7));
  c.build(kit);
  return { ...c, ...kit.build() };
}
