import type en from './en';

export type Key = keyof typeof en;
export type Dict = Record<Key, string>;

/** Adding a language: copy en.ts, translate it, then add one line to each of the two tables below. */
export const LANGUAGES = {
  en: 'English',
  ja: '日本語',
  'zh-TW': '繁體中文',
  'zh-CN': '简体中文',
  ko: '한국어',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
} as const;
export type Language = keyof typeof LANGUAGES;

/** English ships with the app as the fallback. The others are downloaded only when used. */
export const LOADERS: Record<Exclude<Language, 'en'>, () => Promise<{ default: Dict }>> = {
  ja: () => import('./ja'),
  'zh-TW': () => import('./zh-TW'),
  'zh-CN': () => import('./zh-CN'),
  ko: () => import('./ko'),
  es: () => import('./es'),
  fr: () => import('./fr'),
  de: () => import('./de'),
};

export const isLanguage = (v: unknown): v is Language => typeof v === 'string' && Object.hasOwn(LANGUAGES, v);

/** Picks the first of the reader's preferred languages that we support. */
export function pickLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const [base, ...rest] = tag.toLowerCase().split('-');
    if (base === 'zh') {
      if (rest.includes('hans')) return 'zh-CN';
      return rest.some((r) => ['hant', 'tw', 'hk', 'mo'].includes(r)) ? 'zh-TW' : 'zh-CN';
    }
    if (isLanguage(base)) return base;
  }
  return 'en';
}

export function fill(text: string, values: Record<string, string | number | undefined> = {}): string {
  return text.replace(/\{(\w+)\}/g, (whole, k: string) => String(values[k] ?? whole));
}
