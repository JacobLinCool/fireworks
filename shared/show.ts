import { isPlace, type PlaceId } from './places';
import { LIMITS } from './recipe';

/** [發射時間 ms, ids 的索引, x 公尺, z 公尺]。用陣列而不是物件，300 發也只有幾 KB。 */
export type Cue = [t: number, firework: number, x: number, z: number];

export interface Camera {
  p: [number, number, number];
  yaw: number;
  pitch: number;
  fov: number;
}

export interface Show {
  v: 1;
  title: string;
  ids: string[];
  cues: Cue[];
  /** 作者指定的開場視角 */
  camera?: Camera;
  /** 作者選的城市背景。沒有就是湖邊 */
  place?: PlaceId;
  /** 固定成晴朗的夜晚。沒有就跟著那座城市現在的天氣與天色 */
  weather?: 'clear';
}

export const ID_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{12}$/;
export const isId = (v: unknown): v is string => typeof v === 'string' && ID_PATTERN.test(v);

const clampInt = (v: unknown, min: number, max: number) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('not a number');
  return Math.min(max, Math.max(min, Math.round(v)));
};
const clampNum = (v: unknown, min: number, max: number) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('not a number');
  return +Math.min(max, Math.max(min, v)).toFixed(3);
};

export function parseShow(v: unknown, cleanName: (v: unknown) => string): Show | null {
  try {
    if (typeof v !== 'object' || v === null) return null;
    const s = v as Record<string, unknown>;
    if (s.v !== 1 || !Array.isArray(s.ids) || !Array.isArray(s.cues)) return null;
    if (s.cues.length > LIMITS.cues || s.ids.length > LIMITS.fireworks + LIMITS.claims) return null;
    if (!s.ids.every(isId)) return null;

    // 重新編號，只留下真的有用到的煙火
    const ids: string[] = [];
    const cues = s.cues.map((c): Cue => {
      if (!Array.isArray(c) || c.length !== 4) throw new Error('cue');
      const id = (s.ids as string[])[clampInt(c[1], 0, 1e4)];
      if (!id) throw new Error('cue id');
      let i = ids.indexOf(id);
      if (i < 0) i = ids.push(id) - 1;
      const { field, showMs } = LIMITS;
      return [clampInt(c[0], 0, showMs), i, clampInt(c[2], -field, field), clampInt(c[3], -field, field)];
    });
    cues.sort((a, b) => a[0] - b[0]);

    const show: Show = { v: 1, title: cleanName(s.title), ids, cues };
    if (s.camera && typeof s.camera === 'object') {
      const c = s.camera as Record<string, unknown>;
      const p = c.p as unknown[];
      if (!Array.isArray(p) || p.length !== 3) return null;
      show.camera = {
        p: [clampNum(p[0], -900, 900), clampNum(p[1], 1.5, 600), clampNum(p[2], -900, 900)],
        yaw: clampNum(c.yaw, -7, 7),
        pitch: clampNum(c.pitch, -1.55, 1.55),
        fov: clampNum(c.fov, 25, 100),
      };
    }
    if (isPlace(s.place)) show.place = s.place;
    if (s.weather === 'clear') show.weather = 'clear';
    return show;
  } catch {
    return null;
  }
}
