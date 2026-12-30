import { expect, it } from 'vitest';
import { fill, LANGUAGES, LOADERS, pickLanguage, type Language } from '../src/locales';
import en from '../src/locales/en';

const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

it.each(Object.keys(LOADERS) as (keyof typeof LOADERS)[])('%s 的每段文字都有翻譯，代入的欄位與英文一致', async (language) => {
  const dict = (await LOADERS[language]()).default;
  expect(Object.keys(dict).sort()).toEqual(Object.keys(en).sort());
  for (const [key, text] of Object.entries(en)) {
    const translated = dict[key as keyof typeof en];
    expect(translated.trim(), key).not.toBe('');
    expect(slots(translated), key).toEqual(slots(text));
  }
});

it('依瀏覽器的語言偏好挑選', () => {
  const cases: [string[], Language][] = [
    [['ja-JP', 'en'], 'ja'],
    [['zh-Hant-HK'], 'zh-TW'],
    [['zh-HK'], 'zh-TW'],
    [['zh-Hans-SG'], 'zh-CN'],
    [['zh'], 'zh-CN'],
    [['pt-BR', 'es-MX'], 'es'],
    [['th'], 'en'],
    [[], 'en'],
  ];
  for (const [preferred, expected] of cases) expect(pickLanguage(preferred)).toBe(expected);
  expect(Object.keys(LANGUAGES)).toHaveLength(Object.keys(LOADERS).length + 1);
});

it('代入文字時不解讀內容裡的符號', () => {
  expect(fill('“{name}” {n}', { name: '$& {n}', n: 0 })).toBe('“$& {n}” 0');
});
