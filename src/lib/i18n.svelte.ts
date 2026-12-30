import { fill, isLanguage, LOADERS, pickLanguage, type Dict, type Key, type Language } from '../locales';
import en from '../locales/en';

const STORE = 'fireworks:language';

class I18n {
  language = $state<Language>('en');
  dict = $state.raw<Dict>(en);

  /** 掛載畫面前呼叫，第一眼就是正確的語言 */
  start() {
    const saved = localStorage.getItem(STORE);
    return this.use(isLanguage(saved) ? saved : pickLanguage(navigator.languages));
  }

  /** 玩家手動選擇，下次開啟沿用 */
  choose(language: Language) {
    localStorage.setItem(STORE, language);
    return this.use(language);
  }

  private async use(language: Language) {
    try {
      this.dict = language === 'en' ? en : (await LOADERS[language]()).default;
      this.language = language;
    } catch {
      // 語言檔下載失敗就維持目前的語言
    }
    document.documentElement.lang = this.language;
    document.title = this.dict['h.app'];
  }
}

export const i18n = new I18n();
export const t = (key: Key, values?: Parameters<typeof fill>[1]) => fill(i18n.dict[key], values);
