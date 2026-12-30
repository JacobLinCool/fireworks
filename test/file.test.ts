import { describe, expect, it } from 'vitest';
import { exportFile, importFile, instructions } from '../shared/file';
import { RANGES, SHAPES } from '../shared/recipe';
import { PRESETS, randomRecipe } from '../src/lib/presets';
import { recipe } from './helpers';

const edit = (change: (file: any) => void) => {
  const file = JSON.parse(exportFile('測試', recipe()));
  change(file);
  return importFile(JSON.stringify(file));
};

describe('設定檔', () => {
  it('匯出再匯入，內容完全相同', () => {
    const drawing = recipe();
    Object.assign(drawing.layers[0]!, { shape: 'draw', points: [10, 20, 30, 40, 90, 5] });
    for (const r of [drawing, ...PRESETS.map((p) => p.recipe), ...Array.from({ length: 50 }, randomRecipe)]) {
      expect(importFile(exportFile('花', r))).toEqual({ ok: true, name: '花', recipe: r, notes: [] });
    }
  });

  it('說明涵蓋所有形狀與欄位', () => {
    const text = instructions().join('\n');
    for (const word of [...SHAPES, ...Object.keys(RANGES), 'split', 'points', 'colors', 'height', 'tail']) expect(text).toContain(word);
  });

  it('沒有 instruction、省略欄位、包在程式碼區塊裡都能讀', () => {
    const minimal = '```json\n{"name":"小花","recipe":{"layers":[{"shape":"ring","colors":["#f00","#00ff00"]}]}}\n```';
    expect(importFile(minimal)).toMatchObject({ ok: true, name: '小花', recipe: { layers: [{ colors: [0xff0000, 0x00ff00], radius: 45 }] } });
  });

  it('超出範圍會調整並說明', () => {
    expect(edit((f) => (f.recipe.layers[0].radius = 500))).toMatchObject({ ok: true, notes: ['第 1 層 radius 已從 500 調整為 100'] });
  });

  it('手繪點數多於星數時提醒', () => {
    const r = edit((f) => Object.assign(f.recipe.layers[0], { shape: 'draw', count: 8, points: Array.from({ length: 20 }, (_, i) => [i, i]) }));
    expect(r).toMatchObject({ ok: true, notes: [expect.stringContaining('20 顆')] });
  });

  it('錯誤訊息指出位置', () => {
    const error = (r: ReturnType<typeof importFile>) => (r.ok ? '' : r.error);
    expect(error(importFile('{ nope'))).toContain('JSON');
    expect(error(importFile('[]'))).toContain('物件');
    expect(error(importFile('{"format":"other"}'))).toContain('不是煙火設定檔');
    expect(error(edit((f) => (f.recipe.layers[0].shape = 'cube')))).toContain('第 1 層的 shape');
    expect(error(edit((f) => (f.recipe.layers[0].colors = ['red', '#fff'])))).toContain('#rrggbb');
    expect(error(edit((f) => (f.recipe.layers[0].life = '2')))).toContain('life 要是數字');
    expect(error(edit((f) => (f.recipe.layers[0].shape = 'draw')))).toContain('points');
    expect(error(edit((f) => (f.recipe.layers = Array(4).fill({ ...f.recipe.layers[0], count: 400 }))))).toContain('合計 1600');
  });
});
