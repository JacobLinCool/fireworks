import { describe, expect, it } from 'vitest';
import { CITIES, isPlace, nearestCity, type CityId } from '../shared/places';
import { parseShow } from '../shared/show';
import { loadCity } from '../src/scenery';

describe('最近的城市', () => {
  it('依球面距離挑選，跨過換日線也正確', () => {
    const cases: [number, number, CityId][] = [
      [25.0, 121.5, 'taipei'],
      [24.8, 121.0, 'hsinchu'],
      [24.4, 118.3, 'kinmen'],
      [43.1, 141.4, 'tokyo'],
      [21.3, -157.9, 'sanfrancisco'],
      [-17.7, -179.5, 'auckland'],
      [55.7, 12.6, 'berlin'],
      [-1.3, 36.8, 'cairo'],
    ];
    for (const [lat, lon, id] of cases) expect(nearestCity(lat, lon), `${lat},${lon}`).toBe(id);
  });
  it('每座城市的座標都對應到自己', () => {
    for (const [id, [lat, lon]] of Object.entries(CITIES)) expect(nearestCity(lat, lon)).toBe(id);
  });
});

it('煙火秀可以指定城市，不認得的城市會忽略', () => {
  const show = (place?: unknown) => parseShow({ v: 1, title: '', ids: [], cues: [], place }, () => '');
  expect(show('paris')).toMatchObject({ place: 'paris' });
  expect(show()).not.toHaveProperty('place');
  for (const bad of ['atlantis', 'toString', '__proto__', 3, {}]) expect(show(bad)).not.toHaveProperty('place');
  expect(isPlace('lake')).toBe(true);
});

describe('城市背景', () => {
  it.each(Object.keys(CITIES) as CityId[])('%s 可以建立，而且不會擋住鏡頭', async (id) => {
    const { mesh, lamps } = await loadCity(id);
    const p = mesh.getAttribute('position');
    expect(p.count / 3).toBeGreaterThan(2000);
    expect(p.count / 3).toBeLessThanOrEqual(45000);
    expect(lamps.getAttribute('position').count).toBeLessThanOrEqual(1500);
    let broken = 0;
    let blocking = 0;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (!Number.isFinite(x + y + z)) broken++;
      if (y > 25 && Math.hypot(x, z) < 850) blocking++;
    }
    expect({ broken, blocking }).toEqual({ broken: 0, blocking: 0 });
  });
});
