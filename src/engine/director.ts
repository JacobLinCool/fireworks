import * as THREE from 'three';
import { sample, smoothPath, STEP } from './path';
import type { Burst, Timeline } from './timeline';

const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const { clamp, lerp } = THREE.MathUtils;

/** 再近就會有壓迫感，也看不到湖面與山 */
const NEAREST = 340;
const FARTHEST = 820;
/** 煙火可以用到畫面的多少，其餘是四周的空白 */
const MARGIN = 0.84;
/** 視線比煙火中心低一點，天空與水面的倒影都有位置 */
const DROP = 0.14;
const TAN = Math.tan(27.5 * RAD);
/** 一次規劃多遠。整場的時間表事先就知道，所以能比真的空拍看得更遠 */
const HORIZON = 60;
const N = HORIZON / STEP;
/** 留在觀眾席這一側。更偏的話，橫排的煙火會疊在一起 */
const SIDE = 46 * RAD;

const AXES = ['azimuth', 'height', 'distance', 'x', 'y', 'z'] as const;
type Axis = (typeof AXES)[number];
type Plan = Record<Axis, number[]>;

/** 一段飛行：方位等速移動，高度與距離緩慢變化 */
interface Move {
  start: number;
  end: number;
  azimuth: [number, number];
  /** 鏡頭高度，1 代表與綻放的位置同高 */
  level: [number, number];
  /** 距離的倍率 */
  back: [number, number];
}

/**
 * 自動運鏡：一台真的能拍煙火的空拍機。
 *
 * 飛在和煙火差不多的高度，隔著一段距離，沿著弧線等速滑行，從頭到尾不切鏡。
 * 每次先排好接下來的飛行段落，算出容納整朵煙火需要的距離，
 * 再一次解出整條平滑路徑（見 path.ts）。煙火改變時從目前的速度接著重新規劃。
 */
export class Director {
  private plan: Plan | null = null;
  private origin = 0; // 規劃的起點。第一個控制點比它早一格，曲線的開頭才完整
  private clock = 0;
  private pace = 1; // 路徑時間的流速
  private moves: Move[] = [];
  private seen = { launches: [] as unknown, playing: true, time: 0, aspect: 0 };
  private aim = new THREE.Vector3();
  private m = new THREE.Matrix4();

  constructor(private timeline: Timeline) {}

  /** 進入運鏡模式時呼叫 */
  reset() {
    this.plan = null;
  }

  private at(axis: Axis, clock = this.clock) {
    return sample(this.plan![axis], (clock - this.origin) / STEP);
  }

  /** 從現在到 until 的飛行段落。每段在煙火的空檔交接 */
  private fly(until: number, bursts: Burst[], from: number) {
    const t = this.timeline;
    const time = (b: Burst) => this.clock + b.at - t.time;
    const last = bursts.length && !t.loop ? Math.max(...bursts.map(time)) : Infinity;
    this.moves = this.moves.filter((m) => m.end > this.clock);
    while ((this.moves.at(-1)?.end ?? this.clock) < until) {
      const before = this.moves.at(-1);
      const start = before?.end ?? this.clock;
      const opening = !before && t.time < 3 && t.playing && !t.loop;
      const near = bursts.filter((b) => time(b) >= start - 1 && time(b) < start + 16);
      const width = near.length ? Math.max(...near.map((b) => b.x + b.radius)) - Math.min(...near.map((b) => b.x - b.radius)) : 0;
      const ending = last < start + 20 && last > start && bursts.length > 6;

      let end = start + 14 + Math.random() * 5;
      if (ending) end = last + 7;
      else {
        // 在前後三秒內找煙火最少的時刻
        const busy = (at: number) => bursts.reduce((n, b) => n + Math.max(0, 1 - Math.abs(time(b) + 0.7 - at) / 1.6), 0);
        end = Array.from({ length: 13 }, (_, i) => end - 3 + i * 0.5).reduce((best, at) => (busy(at) < busy(best) - 0.01 ? at : best));
      }

      const here = before?.azimuth[1] ?? from;
      let way = Math.sign(before ? before.azimuth[1] - before.azimuth[0] : -here) || (Math.random() < 0.5 ? 1 : -1);
      // 散得很開時少繞一點，讓整排煙火面對鏡頭
      const speed = (width > 280 ? 1.1 : 1.9) * RAD * (ending ? 0.7 : 1);
      if (Math.abs(here + way * speed * (end - start)) > SIDE) way = -Math.sign(here) || 1;
      this.moves.push({
        start,
        end,
        azimuth: [here, clamp(here + way * speed * (end - start), -SIDE, SIDE)],
        level: [before?.level[1] ?? (opening ? 0.45 : 0.8), ending ? 1.1 : 0.7 + Math.random() * 0.2],
        back: [before?.back[1] ?? (opening ? 1.12 : 1), ending ? 1.1 : 1 + Math.random() * 0.08],
      });
    }
  }

  private replan(aspect: number, camera: THREE.PerspectiveCamera, focus: THREE.Vector3) {
    const t = this.timeline;
    const old = this.plan;
    const upcoming = t.upcoming(HORIZON);
    const start = Math.floor(this.clock / STEP) * STEP;
    // 沿用正在走的四個控制點，新舊路徑的速度與加速度就會完全接上
    const shift = old ? Math.round((start - this.origin) / STEP) : 0;
    const keep = (axis: Axis) => (old ? old[axis].slice(shift, shift + 4) : []);
    const from = old
      ? this.at('azimuth')
      : clamp(Math.atan2(camera.position.x - focus.x, camera.position.z - focus.z), -SIDE * 0.8, SIDE * 0.8);
    this.fly(this.clock + HORIZON + 5, upcoming, from);

    const times = Array.from({ length: N + 4 }, (_, i) => start + (i - 1) * STEP);
    const move = (at: number, key: 'azimuth' | 'level' | 'back') => {
      const m = this.moves.find((x) => at < x.end) ?? this.moves.at(-1)!;
      const k = clamp((at - m.start) / (m.end - m.start), 0, 1);
      return lerp(m[key][0], m[key][1], k);
    };
    const all = times.map(() => 1);
    const azimuth = smoothPath({ target: times.map((at) => move(at, 'azimuth')), weight: all, fixed: keep('azimuth'), seconds: 2.6 });

    // 每個時刻要入鏡的煙火：升空途中就先準備，燒完大半才放掉。暫停時就是眼前這些
    const visible = times.map((at) =>
      upcoming.filter((b) => {
        const since = (t.playing ? at - this.clock : 0) + t.time - b.at;
        return since > -1.4 && since < b.life * 0.75;
      }),
    );
    const center = { x: [] as number[], y: [] as number[], z: [] as number[], weight: [] as number[] };
    let previous = { x: focus.x, y: 110, z: focus.z };
    if (old) previous = { x: this.at('x'), y: this.at('y'), z: this.at('z') };
    visible.forEach((list, i) => {
      if (list.length) {
        const c = Math.cos(azimuth[i]!);
        const s = Math.sin(azimuth[i]!);
        const middle = (f: (b: Burst) => number, r = 0) => (Math.min(...list.map((b) => f(b) - b.radius * r)) + Math.max(...list.map((b) => f(b) + b.radius * r))) / 2;
        const across = middle((b) => b.x * c - b.z * s, 1);
        const depth = middle((b) => b.x * s + b.z * c);
        previous = { x: across * c + depth * s, y: middle((b) => b.y, 1), z: depth * c - across * s };
      }
      center.x.push(previous.x);
      center.y.push(previous.y);
      center.z.push(previous.z);
      center.weight.push(list.length ? 1 : 0.02);
    });
    const follow = (axis: 'x' | 'y' | 'z', seconds: number) => smoothPath({ target: center[axis], weight: center.weight, fixed: keep(axis), seconds });
    const x = follow('x', 2.6);
    const y = follow('y', 3.4);
    const z = follow('z', 2.6);

    const needed = visible.map((list, i) => {
      const c = Math.cos(azimuth[i]!);
      const s = Math.sin(azimuth[i]!);
      return list.reduce((most, b) => {
        const dx = b.x - x[i]!;
        const dz = b.z - z[i]!;
        const wide = (Math.abs(dx * c - dz * s) + b.radius) / (TAN * aspect * MARGIN);
        const tall = Math.max(b.y + b.radius - y[i]!, 0) / (TAN * (MARGIN - DROP));
        return Math.max(most, Math.min(FARTHEST, Math.max(wide, tall, NEAREST) + dx * s + dz * c));
      }, NEAREST);
    });
    let hold = needed[0]!;
    const distance = smoothPath({
      target: needed.map((d, i) => (hold = visible[i]!.length ? d : hold) * move(times[i]!, 'back')),
      weight: center.weight,
      floor: needed,
      fixed: keep('distance'),
      seconds: 3.6,
    });
    const height = smoothPath({
      target: times.map((at, i) => Math.max(14, y[i]! * move(at, 'level'))),
      weight: all,
      fixed: keep('height'),
      seconds: 4,
    });
    this.plan = { azimuth, height, distance, x, y, z };
    this.origin = start;
  }

  update(dt: number, camera: THREE.PerspectiveCamera, aspect: number, focus: THREE.Vector3, p: THREE.Vector3, q: THREE.Quaternion) {
    const t = this.timeline;
    const s = this.seen;
    // 播放時跟著煙火的時間走，慢動作就一起慢下來；暫停時仍緩緩繞著凝固的煙火飛
    // 流速漸漸改變，切換的瞬間鏡頭才不會突然加速或煞車
    this.pace += ((t.playing ? t.rate : 0.6) - this.pace) * (1 - Math.exp(-dt / 0.6));
    this.clock += dt * this.pace;
    const jumped = !t.loop && Math.abs(t.time - s.time - (t.playing ? dt * t.rate : 0)) > 0.3;
    if (jumped) this.moves = [];
    if (
      !this.plan || jumped || s.launches !== t.launches || s.playing !== t.playing || Math.abs(s.aspect - aspect) > 0.02 ||
      this.clock > this.origin + HORIZON / 2
    ) {
      if (!this.plan || s.playing !== t.playing) this.moves = [];
      this.replan(aspect, camera, focus);
    }
    this.seen = { launches: t.launches, playing: t.playing, time: t.time, aspect };

    const azimuth = this.at('azimuth');
    const distance = this.at('distance');
    this.aim.set(this.at('x'), this.at('y') - DROP * TAN * distance, this.at('z'));
    p.set(this.aim.x + Math.sin(azimuth) * distance, Math.max(8, this.at('height')), this.aim.z + Math.cos(azimuth) * distance);
    q.setFromRotationMatrix(this.m.lookAt(p, this.aim, UP));
  }
}
