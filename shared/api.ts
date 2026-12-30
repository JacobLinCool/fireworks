import type { Recipe } from './recipe';
import type { Show } from './show';

export interface Firework {
  id: string;
  name: string;
  recipe: Recipe;
  by: { id: string; name: string };
  claims: number;
}

/** GET /api/me：登入後一次取得所有個人資料 */
export interface Me {
  id: string;
  name: string;
  fireworks: Firework[];
  claimed: Firework[];
  show: Show | null;
}

/** GET /api/users/:id：一次取得播放整場秀需要的所有資料 */
export interface PublicUser {
  id: string;
  name: string;
  show: Show | null;
  /** 作者自己的煙火，加上秀裡用到的煙火 */
  fireworks: Firework[];
}

export type ErrorCode =
  | 'unauthorized'
  | 'bad_request'
  | 'not_found'
  | 'limit_reached'
  | 'own_firework'
  | 'not_owned'
  | 'rate_limited'
  | 'internal';
