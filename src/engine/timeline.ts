import * as THREE from 'three';
import type { Recipe } from '../../shared/recipe';
import { compile, Shell, type Compiled } from './shell';

export interface Launch {
  /** 發射時間（秒） */
  t: number;
  recipe: Recipe;
  x: number;
  z: number;
}

export interface Flash {
  position: THREE.Vector3;
  color: THREE.Color;
}

/** 一次綻放的時間、位置與大小 */
export interface Burst {
  at: number;
  rise: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  life: number;
}

type Listener = (kind: 'launch' | 'burst', at: THREE.Vector3, recipe: Recipe, layer: number) => void;

/** 同時顯示的上限，超過時最舊的先消失 */
const MAX_ACTIVE = 48;

/**
 * 時間軸：給定一個時間，決定畫面上有哪些煙火、各自燒到第幾秒。
 * 不保存任何模擬狀態，所以可以隨意拖曳。
 */
export class Timeline {
  time = 0;
  playing = true;
  rate = 1;
  loop: { from: number; to: number } | null = null;
  launches: Launch[] = [];
  onEvent: Listener = () => {};
  onEnd: () => void = () => {};
  readonly flashes: Flash[] = Array.from({ length: 4 }, () => ({ position: new THREE.Vector3(), color: new THREE.Color(0) }));

  private compiled = new Map<Recipe, Compiled>();
  private active = new Map<Launch, Shell>();
  private pool: Shell[] = [];
  private position = new THREE.Vector3();
  private ended = false;

  constructor(private root: THREE.Object3D) {}

  private get(recipe: Recipe) {
    let c = this.compiled.get(recipe);
    if (!c) {
      c = compile(recipe);
      this.compiled.set(recipe, c);
    }
    return c;
  }

  /** 換一組煙火。沒用到的 GPU 資料會被釋放。 */
  set(launches: Launch[]) {
    const keep = new Set(launches);
    for (const [launch, shell] of this.active) if (!keep.has(launch)) this.release(launch, shell);
    this.launches = launches;
    this.ended = false;
    const used = new Set(launches.map((l) => l.recipe));
    for (const [recipe, c] of this.compiled) {
      if (!used.has(recipe)) {
        c.dispose();
        this.compiled.delete(recipe);
      }
    }
  }

  /** 立即發射一發，不影響原本的編排 */
  add(launch: Launch) {
    this.launches = [...this.launches.filter((l) => l.t + 30 > this.time || !this.loose.has(l)), launch];
    this.loose.add(launch);
    this.ended = false;
  }
  private loose = new WeakSet<Launch>();

  /** 調整配方時原地替換，正在燃燒的煙火會立刻變成新的樣子 */
  swap(from: Recipe, to: Recipe) {
    const next = this.get(to);
    for (const l of this.launches) {
      if (l.recipe !== from) continue;
      l.recipe = to;
      this.active.get(l)?.use(next);
    }
    this.compiled.get(from)?.dispose();
    this.compiled.delete(from);
  }

  seek(t: number) {
    this.time = Math.max(0, t);
    this.ended = false;
  }

  get length() {
    return this.launches.reduce((end, l) => Math.max(end, l.t + this.get(l.recipe).duration), 0);
  }

  private release(launch: Launch, shell: Shell) {
    this.root.remove(shell.object);
    this.active.delete(launch);
    this.pool.push(shell);
  }

  /** 正在燃燒，以及未來幾秒內會綻放的煙火，給自動運鏡決定構圖 */
  upcoming(seconds: number): Burst[] {
    const until = this.time + seconds * this.rate;
    const span = this.loop ? this.loop.to - this.loop.from : 0;
    const out: Burst[] = [];
    for (const l of this.launches) {
      const c = this.get(l.recipe);
      const life = Math.max(...l.recipe.layers.map((x) => x.delay + x.life));
      const radius = Math.max(...l.recipe.layers.map((x) => x.radius));
      let at = l.t + c.rise;
      // 循環播放時，已經結束的那一發下一輪還會再開
      if (span && at + life * 0.5 < this.time) at += span;
      if (at + life * 0.5 < this.time || at > until) continue;
      out.push({ at, rise: c.rise, x: l.x, y: c.height, z: l.z, radius, life });
    }
    return out;
  }

  update(dt: number) {
    const before = this.time;
    if (this.playing) {
      this.time += dt * this.rate;
      if (this.loop && this.time > this.loop.to) this.time = this.loop.from;
    }
    const forward = this.playing && this.time > before;

    const lit: { power: number; x: number; y: number; z: number; recipe: Recipe; layer: number }[] = [];
    for (const l of this.launches) {
      const age = this.time - l.t;
      const shell = this.active.get(l);
      if (age < 0) {
        if (shell) this.release(l, shell);
        continue;
      }
      const c = this.get(l.recipe);
      if (age > c.duration) {
        if (shell) this.release(l, shell);
        continue;
      }
      let s = shell;
      if (!s) {
        if (this.active.size >= MAX_ACTIVE) {
          const [oldest, old] = this.active.entries().next().value!;
          this.release(oldest, old);
        }
        s = this.pool.pop() ?? new Shell();
        s.use(c);
        this.active.set(l, s);
        this.root.add(s.object);
      }
      s.object.position.set(l.x, c.height, l.z);
      s.update(age);

      if (forward && before <= l.t) this.onEvent('launch', this.position.set(l.x, 0, l.z), l.recipe, 0);
      l.recipe.layers.forEach((layer, i) => {
        const since = age - c.rise - layer.delay;
        if (since < 0) return;
        if (forward && before - l.t - c.rise - layer.delay < 0) {
          this.onEvent('burst', this.position.set(l.x, c.height, l.z), l.recipe, i);
        }
        const k = since / layer.life;
        const power = Math.sqrt(layer.count * layer.size) * (Math.exp(-since * 5) * 0.7 + Math.max(0, 1 - k) * 0.35);
        if (power > 0.3) lit.push({ power, x: l.x, y: c.height, z: l.z, recipe: l.recipe, layer: i });
      });
    }

    lit.sort((a, b) => b.power - a.power);
    this.flashes.forEach((f, i) => {
      const s = lit[i];
      if (!s) return void f.color.setScalar(0);
      f.position.set(s.x, s.y, s.z);
      f.color.set(s.recipe.layers[s.layer]!.colors[0]).multiplyScalar(s.power * 0.09);
    });

    if (forward && !this.loop && !this.ended && this.launches.length && this.time > this.length) {
      this.ended = true;
      this.onEnd();
    }
  }
}
