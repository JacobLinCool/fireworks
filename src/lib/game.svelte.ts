import type { Firework, Me } from '../../shared/api';
import type { Recipe } from '../../shared/recipe';
import type { Show } from '../../shared/show';
import { api, ApiError, explain, useToken } from './api';
import { i18n, t } from './i18n.svelte';
import { toast } from './toast.svelte';

const CACHE = 'fireworks:me';
type Status = 'loading' | 'out' | 'in';

/**
 * 玩家狀態。登入後只讀取一次 /api/me，之後所有操作先改本地、再送到伺服器，
 * 失敗才還原，所以操作不會等網路。
 */
class Game {
  me = $state.raw<Me | null>(null);
  status = $state<Status>('loading');
  signingIn = $state(false);

  private firebase: Promise<typeof import('./firebase')> | null = null;
  private waiting: ((ok: boolean) => void)[] = [];

  start() {
    try {
      const saved = localStorage.getItem(CACHE);
      if (saved) this.me = JSON.parse(saved) as Me;
    } catch {
      localStorage.removeItem(CACHE);
    }
    if (import.meta.env.DEV) {
      const dev = localStorage.getItem('dev-token');
      if (dev) {
        useToken(async () => dev);
        void this.load();
        return;
      }
    }
    // 曾經登入過就立刻載入；新訪客等畫面閒下來再載入，不拖慢第一眼
    const go = () => void this.sdk();
    if (this.me) go();
    else if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 1200);
  }

  private sdk() {
    this.firebase ??= import('./firebase').then(
      (fb) => {
        useToken(fb.token);
        fb.watch((user) => {
          if (user) void this.load();
          else this.reset();
        });
        return fb;
      },
      (e) => {
        this.firebase = null;
        this.status = this.me ? 'in' : 'out';
        throw e;
      },
    );
    this.firebase.catch(() => {});
    return this.firebase;
  }

  private async load() {
    if (this.me) this.status = 'in';
    try {
      this.write(await api.me());
      this.status = 'in';
      this.settle(true);
    } catch (e) {
      if (!this.me) this.status = 'out';
      this.settle(false);
      toast(t(explain(e)), true);
    }
  }

  private reset() {
    this.me = null;
    this.status = 'out';
    localStorage.removeItem(CACHE);
  }

  private settle(ok: boolean) {
    this.waiting.splice(0).forEach((f) => f(ok));
  }

  private write(me: Me) {
    this.me = me;
    try {
      localStorage.setItem(CACHE, JSON.stringify(me));
    } catch {
      // 儲存空間滿了只影響下次開啟的速度
    }
  }

  /** 確保已登入，必要時開啟 Google 登入視窗。回傳是否成功。 */
  async signIn(): Promise<boolean> {
    if (this.status === 'in' && this.me) return true;
    if (this.signingIn) return false;
    this.signingIn = true;
    const loaded = new Promise<boolean>((resolve) => this.waiting.push(resolve));
    try {
      const fb = await this.sdk();
      await fb.login(i18n.language);
      return await loaded;
    } catch (e) {
      this.waiting = [];
      const code = (e as { code?: string }).code ?? '';
      if (code === 'auth/popup-blocked') toast(t('err.popup'), true);
      else if (code === 'auth/unauthorized-domain') toast(t('err.domain'), true);
      else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') toast(t('err.login'), true);
      return false;
    } finally {
      this.signingIn = false;
    }
  }

  async signOut() {
    if (import.meta.env.DEV) localStorage.removeItem('dev-token');
    await (await this.sdk()).logout();
    this.reset();
  }

  /** 先套用變更，失敗就還原。 */
  private async optimistic(change: (me: Me) => Me, send: () => Promise<unknown>): Promise<boolean> {
    const before = this.me;
    if (!before) return false;
    this.write(change(before));
    try {
      await send();
      return true;
    } catch (e) {
      // 期間可能有其他操作，重新讀取比還原舊快照安全
      if (e instanceof ApiError && e.code !== 'offline') await this.load();
      else this.write(before);
      toast(t(explain(e)), true);
      return false;
    }
  }

  owns = (id: string) => !!this.me?.fireworks.some((f) => f.id === id);
  hasClaimed = (id: string) => !!this.me?.claimed.some((f) => f.id === id);
  find = (id: string) => this.me?.fireworks.find((f) => f.id === id) ?? this.me?.claimed.find((f) => f.id === id);

  rename = (name: string) =>
    this.optimistic(
      (me) => ({ ...me, name, fireworks: me.fireworks.map((f) => ({ ...f, by: { ...f.by, name } })) }),
      () => api.rename(name),
    );

  async create(name: string, recipe: Recipe): Promise<Firework | null> {
    try {
      const f = await api.create(name, recipe);
      if (this.me) this.write({ ...this.me, fireworks: [...this.me.fireworks, f] });
      return f;
    } catch (e) {
      toast(t(explain(e)), true);
      return null;
    }
  }

  update = (id: string, name: string, recipe: Recipe) =>
    this.optimistic(
      (me) => ({ ...me, fireworks: me.fireworks.map((f) => (f.id === id ? { ...f, name, recipe } : f)) }),
      () => api.update(id, name, recipe),
    );

  claim = (f: Firework) =>
    this.optimistic(
      (me) => ({ ...me, claimed: [{ ...f, claims: f.claims + 1 }, ...me.claimed] }),
      () => api.claim(f.id),
    );

  /** 刪掉自己的煙火或放棄收藏，並把它從煙火秀移除 */
  async discard(f: Firework) {
    const mine = this.owns(f.id);
    const show = this.me?.show;
    if (show?.ids.includes(f.id)) {
      const cues = show.cues.filter((c) => show.ids[c[1]] !== f.id);
      if (!(await this.saveShow({ ...show, cues }))) return false;
    }
    const without = (list: Firework[]) => list.filter((x) => x.id !== f.id);
    return this.optimistic(
      (me) => (mine ? { ...me, fireworks: without(me.fireworks) } : { ...me, claimed: without(me.claimed) }),
      () => (mine ? api.remove(f.id) : api.unclaim(f.id)),
    );
  }

  saveShow = (show: Show) =>
    this.optimistic(
      (me) => ({ ...me, show }),
      () => api.saveShow(show),
    );
}

export const game = new Game();
