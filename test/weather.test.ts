import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanName } from '../shared/recipe';
import { parseShow } from '../shared/show';
import { sortOf, type Weather } from '../shared/weather';
import { skyOf, sun } from '../src/engine/sky';
import { weatherOf } from '../worker/weather';

const T = Date.UTC(2026, 11, 31, 11, 45);
const MIN = 60_000;
const reply = (at: number, over = {}) => ({ utc_offset_seconds: 28800, current: { time: at / 1000, interval: 900, weather_code: 61, precipitation: 0.5, cloud_cover: 90, visibility: 4000, wind_speed_10m: 3, wind_direction_10m: 90, ...over } });
const service = (body: () => unknown, status = 200) => vi.fn(async (_url: string | URL | Request) => Response.json(body(), { status }));
const ask = (f: unknown, now: number) => weatherOf(env.DB, 'taipei', f as typeof fetch, now);

describe('天氣的讀取', () => {
  beforeEach(() => env.DB.prepare('DELETE FROM weather').run());

  it('同時很多人看也只問一次，十五分鐘後才更新', async () => {
    const get = service(() => reply(T));
    await Promise.all(Array.from({ length: 20 }, () => ask(get, T)));
    expect(get).toHaveBeenCalledTimes(1);
    expect(await ask(get, T + 14 * MIN)).toMatchObject({ code: 61, wet: 2, cloud: 0.9, wind: [90, 3], offset: 28800 });
    expect(get).toHaveBeenCalledTimes(1);
    await ask(get, T + 16 * MIN);
    expect(get).toHaveBeenCalledTimes(2);
    expect(String(get.mock.calls[0]![0])).toContain('latitude=25.03&longitude=121.56');
  });

  it('服務中斷時沿用舊資料，太舊就當作沒有，而且不會一直重試', async () => {
    await ask(service(() => reply(T)), T);
    const broken = service(() => ({}), 500);
    expect(await ask(broken, T + 20 * MIN)).toMatchObject({ code: 61 });
    await ask(broken, T + 21 * MIN);
    expect(broken).toHaveBeenCalledTimes(1);
    expect(await ask(broken, T + 200 * MIN)).toBeNull();
    expect(await ask(service(() => ({ current: { time: 'x' } })), T + 210 * MIN)).toBeNull();
  });
});

describe('天色', () => {
  it('太陽高度符合實際的日出日落', () => {
    // 日出日落時，太陽中心約在地平線下 0.83 度。時刻取自天氣服務回傳的資料
    for (const [lat, lon, ms] of [
      [25.03, 121.56, Date.UTC(2026, 11, 31, 9, 14)],
      [51.5, -0.12, Date.UTC(2026, 11, 31, 8, 6)],
      [51.5, -0.12, Date.UTC(2026, 11, 31, 16, 0)],
      [-33.87, 151.21, Date.UTC(2026, 11, 31, 9, 9)],
    ] as const) expect(Math.abs(sun(lat, lon, ms).altitude + 0.83)).toBeLessThan(0.35);
  });

  it('白天停在暮色，深夜變暗並熄掉一部分窗戶', () => {
    const at = (h: number) => skyOf([25.03, 121.56], null, Date.UTC(2026, 11, 31, h - 8));
    expect(at(12).dusk).toBe(1);
    expect(at(21)).toMatchObject({ dusk: 0, lit: 1, rain: 0, cloud: 0 });
    expect(at(27).lit).toBeLessThan(0.5);
  });

  it('雨、雪、霧、風都換算到畫面', () => {
    const w: Weather = { at: T, code: 61, wet: 4, cloud: 0.4, visibility: 2000, wind: [270, 5], offset: 0 };
    const sky = skyOf([25, 121], w, T);
    expect(sky.rain).toBeGreaterThan(skyOf([25, 121], { ...w, wet: 0.5 }, T).rain);
    expect(sky.cloud).toBe(0.8);
    expect(sky.mist).toBeGreaterThan(0.0005);
    expect(sky.wind[0]).toBeCloseTo(5); // 西風往東吹
    expect(skyOf([25, 121], { ...w, code: 73 }, T)).toMatchObject({ rain: 0 });
    expect([0, 3, 45, 53, 71, 80, 86, 95].map((code) => sortOf({ code, cloud: 0.9 }))).toEqual(['overcast', 'overcast', 'fog', 'rain', 'snow', 'rain', 'snow', 'storm']);
  });
});

it('煙火秀可以固定成晴朗的夜晚', () => {
  const show = (weather: unknown) => parseShow({ v: 1, title: 'x', ids: [], cues: [], weather }, cleanName)!.weather;
  expect(show('clear')).toBe('clear');
  expect(show('rain')).toBeUndefined();
});
