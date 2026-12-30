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
    expect(edit((f) => (f.recipe.layers[0].radius = 500))).toMatchObject({ ok: true, notes: [{ code: 'clamped', at: 'layers[0].radius', from: 500, to: 100 }] });
  });

  it('手繪點數多於星數時提醒', () => {
    const r = edit((f) => Object.assign(f.recipe.layers[0], { shape: 'draw', count: 8, points: Array.from({ length: 20 }, (_, i) => [i, i]) }));
    expect(r).toMatchObject({ ok: true, notes: [{ code: 'few', at: 'layers[0].count', n: 20 }] });
  });

  it('錯誤指出種類與位置', () => {
    const error = (r: ReturnType<typeof importFile>) => (r.ok ? null : r.error);
    expect(error(importFile('{ nope'))).toEqual({ code: 'json' });
    expect(error(importFile('[]'))).toEqual({ code: 'format' });
    expect(error(importFile('{"format":"other"}'))).toEqual({ code: 'format' });
    expect(error(importFile('{"recipe":{}}'))).toEqual({ code: 'missing', at: 'recipe.layers' });
    expect(error(edit((f) => (f.recipe.layers[0].shape = 'cube')))).toMatchObject({ code: 'shape', at: 'layers[0].shape' });
    expect(error(edit((f) => (f.recipe.layers[0].colors = ['red', '#fff'])))).toEqual({ code: 'color', at: 'layers[0].colors[0]' });
    expect(error(edit((f) => (f.recipe.layers[0].life = '2')))).toEqual({ code: 'number', at: 'layers[0].life' });
    expect(error(edit((f) => (f.recipe.layers[0].shape = 'draw')))).toEqual({ code: 'points', at: 'layers[0].points' });
    expect(error(edit((f) => (f.recipe.layers = Array(4).fill({ ...f.recipe.layers[0], count: 400 }))))).toMatchObject({ code: 'stars', n: 1600 });
  });
});
