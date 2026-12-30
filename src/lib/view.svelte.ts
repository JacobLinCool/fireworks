import type { CameraMode } from '../engine/camera';
import type { Stage } from '../engine/stage';

/** 介面與 3D 舞台之間的橋樑 */
class View {
  stage = $state.raw<Stage | null>(null);
  failed = $state(false);
  mode = $state<CameraMode>('shore');
  playing = $state(true);
  rate = $state(1);
  fov = $state(55);
  time = $state(0);
  volume = $state(Number(localStorage.getItem('fireworks:volume') ?? 0.8));
  /** 隱藏所有介面，只看煙火 */
  immersive = $state(false);

  async start(canvas: HTMLCanvasElement) {
    try {
      const { Stage } = await import('../engine/stage');
      const stage = new Stage(canvas);
      stage.sound.volume = this.volume;
      // 引擎是唯一的真實狀態，介面每幀同步一次；數值沒變時 Svelte 不會更新畫面
      stage.onFrame = () => {
        this.time = stage.timeline.time;
        this.mode = stage.rig.mode;
        this.playing = stage.timeline.playing;
        this.rate = stage.timeline.rate;
        this.fov = Math.round(stage.rig.fov);
      };
      this.stage = stage;
      if (import.meta.env.DEV) Object.assign(window, { stage });
    } catch (e) {
      console.error(e);
      this.failed = true;
    }
  }

  setVolume(v: number) {
    this.volume = v;
    localStorage.setItem('fireworks:volume', String(v));
    if (!this.stage) return;
    this.stage.sound.volume = v;
    this.stage.sound.unlock();
  }

  /** 每個頁面進入時呼叫，清掉上一頁留下的狀態 */
  reset(inset: { x?: number; y?: number } = {}) {
    const s = this.stage;
    if (!s) return;
    const t = s.timeline;
    t.set([]);
    t.loop = null;
    t.rate = 1;
    t.playing = true;
    t.onEnd = () => {};
    t.seek(0);
    s.onTap = null;
    const phone = innerWidth <= 760;
    s.rig.inset.x = phone ? 0 : (inset.x ?? 0);
    s.rig.inset.y = phone ? (inset.y ?? 0) : 0;
  }
}

export const view = new View();
/** 左側面板的遮擋比例 */
export const PANEL = { get x() { return 406 / innerWidth; }, y: 0.54 };
