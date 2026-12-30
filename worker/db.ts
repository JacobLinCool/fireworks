import type { Firework, Me, PublicUser } from '../shared/api';
import { LIMITS, type Recipe } from '../shared/recipe';
import type { Show } from '../shared/show';
import { randomId } from './auth';

interface FireworkRow {
  id: string;
  name: string;
  recipe: string;
  claims: number;
  owner_id: string;
  owner_name: string;
}
interface UserRow {
  id: string;
  name: string;
  show: string | null;
}

const COLUMNS = 'f.id, f.name, f.recipe, f.claims, f.owner_id, o.name AS owner_name';

const toFirework = (r: FireworkRow): Firework => ({
  id: r.id,
  name: r.name,
  recipe: JSON.parse(r.recipe) as Recipe,
  by: { id: r.owner_id, name: r.owner_name },
  claims: r.claims,
});
const toShow = (s: string | null) => (s ? (JSON.parse(s) as Show) : null);

export async function getMe(db: D1Database, me: { id: string; uid: string }): Promise<Me> {
  const load = () =>
    db.batch([
      db.prepare('SELECT id, name, show FROM users WHERE id = ?1').bind(me.id),
      db
        .prepare(
          `SELECT ${COLUMNS} FROM fireworks f JOIN users o ON o.id = f.owner_id
           WHERE f.owner_id = ?1 AND f.retired = 0 ORDER BY f.created_at`,
        )
        .bind(me.id),
      db
        .prepare(
          `SELECT ${COLUMNS} FROM claims c JOIN fireworks f ON f.id = c.firework_id JOIN users o ON o.id = f.owner_id
           WHERE c.user_id = ?1 ORDER BY c.claimed_at DESC`,
        )
        .bind(me.id),
    ]);

  let [user, own, claimed] = await load();
  if (!user!.results.length) {
    // 第一次登入。公開名稱用代號，不會自動露出 Google 帳號的本名
    await db
      .prepare('INSERT INTO users (id, uid, name, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO NOTHING')
      .bind(me.id, me.uid, `Pyro ${me.id.slice(0, 4)}`, Date.now())
      .run();
    [user, own, claimed] = await load();
  }
  const u = user!.results[0] as UserRow;
  return {
    id: u.id,
    name: u.name,
    show: toShow(u.show),
    fireworks: (own!.results as FireworkRow[]).map(toFirework),
    claimed: (claimed!.results as FireworkRow[]).map(toFirework),
  };
}

export async function getUser(db: D1Database, id: string): Promise<PublicUser | null> {
  const [user, fireworks] = await db.batch([
    db.prepare('SELECT id, name, show FROM users WHERE id = ?1').bind(id),
    db
      .prepare(
        `WITH wanted AS (
           SELECT id FROM fireworks WHERE owner_id = ?1 AND retired = 0
           UNION
           SELECT j.value FROM users u, json_each(u.show, '$.ids') j WHERE u.id = ?1
         )
         SELECT ${COLUMNS} FROM wanted w JOIN fireworks f ON f.id = w.id JOIN users o ON o.id = f.owner_id`,
      )
      .bind(id),
  ]);
  const u = user!.results[0] as UserRow | undefined;
  if (!u) return null;
  return { id: u.id, name: u.name, show: toShow(u.show), fireworks: (fireworks!.results as FireworkRow[]).map(toFirework) };
}

export async function getFirework(db: D1Database, id: string): Promise<Firework | null> {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM fireworks f JOIN users o ON o.id = f.owner_id WHERE f.id = ?1 AND f.retired = 0`)
    .bind(id)
    .first<FireworkRow>();
  return row && toFirework(row);
}

export const rename = (db: D1Database, me: string, name: string) =>
  db.prepare('UPDATE users SET name = ?2 WHERE id = ?1 RETURNING id').bind(me, name).first();

/** 上限檢查與寫入在同一個 statement，並發請求也不會超過上限。 */
export async function addFirework(db: D1Database, me: string, name: string, recipe: Recipe): Promise<Firework | null> {
  const id = randomId();
  const row = await db
    .prepare(
      `INSERT INTO fireworks (id, owner_id, name, recipe, created_at)
       SELECT ?1, id, ?3, ?4, ?5 FROM users WHERE id = ?2 AND firework_count < ?6
       RETURNING id, (SELECT name FROM users WHERE id = ?2) AS owner_name`,
    )
    .bind(id, me, name, JSON.stringify(recipe), Date.now(), LIMITS.fireworks)
    .first<{ owner_name: string }>();
  return row && { id, name, recipe, by: { id: me, name: row.owner_name }, claims: 0 };
}

export const updateFirework = (db: D1Database, me: string, id: string, name: string, recipe: Recipe) =>
  db
    .prepare('UPDATE fireworks SET name = ?3, recipe = ?4 WHERE id = ?1 AND owner_id = ?2 AND retired = 0 RETURNING id')
    .bind(id, me, name, JSON.stringify(recipe))
    .first();

export const retireFirework = (db: D1Database, me: string, id: string) =>
  db
    .prepare('UPDATE fireworks SET retired = 1 WHERE id = ?1 AND owner_id = ?2 AND retired = 0 RETURNING id')
    .bind(id, me)
    .first();

export type ClaimResult = Firework | 'not_found' | 'own_firework' | 'limit_reached';

/** 重複領取視為成功，用戶端可以放心重試。 */
export async function claim(db: D1Database, me: string, id: string): Promise<ClaimResult> {
  const [, after] = await db.batch([
    db
      .prepare(
        `INSERT INTO claims (user_id, firework_id, claimed_at)
         SELECT u.id, f.id, ?3 FROM users u, fireworks f
         WHERE u.id = ?1 AND u.claim_count < ?4 AND f.id = ?2 AND f.retired = 0 AND f.owner_id <> ?1
         ON CONFLICT DO NOTHING`,
      )
      .bind(me, id, Date.now(), LIMITS.claims),
    db
      .prepare(
        `SELECT ${COLUMNS}, EXISTS (SELECT 1 FROM claims WHERE user_id = ?1 AND firework_id = ?2) AS claimed
         FROM fireworks f JOIN users o ON o.id = f.owner_id WHERE f.id = ?2`,
      )
      .bind(me, id),
  ]);
  const row = after!.results[0] as (FireworkRow & { claimed: number }) | undefined;
  if (!row) return 'not_found';
  if (row.claimed) return toFirework(row);
  return row.owner_id === me ? 'own_firework' : 'limit_reached';
}

export const unclaim = (db: D1Database, me: string, id: string) =>
  db.prepare('DELETE FROM claims WHERE user_id = ?1 AND firework_id = ?2').bind(me, id).run();

/** 只能使用自己製作或領取的煙火，在同一個 statement 內檢查。 */
export const saveShow = (db: D1Database, me: string, show: Show) =>
  db
    .prepare(
      `UPDATE users SET show = ?2 WHERE id = ?1 AND NOT EXISTS (
         SELECT 1 FROM json_each(?2, '$.ids') j
         WHERE NOT EXISTS (SELECT 1 FROM fireworks WHERE id = j.value AND owner_id = ?1 AND retired = 0)
           AND NOT EXISTS (SELECT 1 FROM claims WHERE user_id = ?1 AND firework_id = j.value)
       ) RETURNING id`,
    )
    .bind(me, JSON.stringify(show))
    .first();
