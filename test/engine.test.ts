import { describe, expect, it } from 'vitest';
import { sample, smoothPath, STEP } from '../src/engine/path';
import { absorption, boom, clearUpTo } from '../src/engine/synth';

describe('運鏡路徑', () => {
  const n = 60;
  const ones = Array<number>(n).fill(1);

  it('重新規劃時，接續點前後的位置與速度連續', () => {
    const first = smoothPath({ target: ones.map((_, i) => i * 5), weight: ones, fixed: [], seconds: 3 });
    const second = smoothPath({ target: ones.map(() => -300), weight: ones, fixed: first.slice(20, 24), seconds: 3 });
    const h = 1e-3;
    expect(sample(second, 0)).toBeCloseTo(sample(first, 20), 2);
    expect((sample(second, h) - sample(second, 0)) / h).toBeCloseTo((sample(first, 20 + h) - sample(first, 20)) / h, 1);
  });

  it('提前後退，不會低於容納煙火需要的距離', () => {
    const floor = ones.map((_, i) => (i > 30 && i < 42 ? 700 : 340));
    const path = smoothPath({ target: floor, weight: ones, floor, fixed: [], seconds: 3.6 });
    for (let i = 31; i < 42; i++) expect(path[i]).toBeGreaterThan(700 * 0.97);
    expect(path[29]! - path[24]!).toBeGreaterThan(50);
  });

  it('沒有目標的空檔由前後自然帶過', () => {
    const path = smoothPath({ target: ones.map((_, i) => (i < 20 ? 0 : 100)), weight: ones.map((_, i) => (i < 20 || i > 40 ? 1 : 0)), fixed: [], seconds: 2 });
    expect(path[30]).toBeGreaterThan(20);
    expect(path[30]).toBeLessThan(80);
    expect(STEP).toBeGreaterThan(0);
  });
});

describe('聲音', () => {
  it('空氣吸收符合 ISO 9613 的常用數值（20°C、70%）', () => {
    // ISO 9613-2 表 2，每公里分貝數
    for (const [hz, db] of [[125, 0.3], [500, 2.8], [1000, 5], [4000, 22.9]] as const) expect(absorption(hz) * 1000).toBeCloseTo(db, 0);
    expect(clearUpTo(100)).toBeGreaterThan(clearUpTo(400));
  });

  it('爆炸聲開頭尖銳，很快減弱', () => {
    const rate = 44100;
    const level = (x: Float32Array, a: number, b: number) => Math.sqrt(x.slice(a * rate, b * rate).reduce((s, v) => s + v * v, 0) / ((b - a) * rate));
    for (let i = 0; i < 5; i++) {
      const x = boom(rate, Math.random);
      expect(level(x, 0, 0.03) / level(x, 0.3, 0.4)).toBeGreaterThan(8);
      expect(1 / level(x, 0, 0.25)).toBeGreaterThan(5);
    }
  });
});
