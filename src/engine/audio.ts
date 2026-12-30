import type * as THREE from 'three';
import type { Layer } from '../../shared/recipe';

const SOUND_SPEED = 340;
const MAX_VOICES = 28;

/** 全部即時合成，不需要下載任何音檔。遠處的煙火會先看到光，再聽到聲音。 */
export class Sound {
  private ctx?: AudioContext;
  private out?: GainNode;
  private echo?: ConvolverNode;
  private noise?: AudioBuffer;
  private crackle?: AudioBuffer;
  private voices = 0;
  private level = 0.8;

  /** 必須在使用者手勢內呼叫 */
  unlock() {
    if (!this.ctx) this.build();
    if (this.ctx!.state === 'suspended') void this.ctx!.resume();
  }

  set volume(v: number) {
    this.level = v;
    if (this.out && this.ctx) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  private build() {
    const ctx = (this.ctx = new AudioContext());
    this.out = ctx.createGain();
    this.out.gain.value = this.level;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 8;
    this.out.connect(limiter).connect(ctx.destination);

    const buffer = (seconds: number, fill: (i: number, n: number) => number, channels = 1) => {
      const n = Math.floor(ctx.sampleRate * seconds);
      const b = ctx.createBuffer(channels, n, ctx.sampleRate);
      for (let c = 0; c < channels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < n; i++) d[i] = fill(i, n);
      }
      return b;
    };
    this.noise = buffer(2, () => Math.random() * 2 - 1);
    let burst = 0;
    this.crackle = buffer(2.2, (i, n) => {
      if (Math.random() < 0.0016 * (1 - i / n)) burst = 0.4 + Math.random() * 0.6;
      burst *= 0.985;
      return (Math.random() * 2 - 1) * burst;
    });

    // 山谷回音
    this.echo = ctx.createConvolver();
    this.echo.buffer = buffer(2.6, (i, n) => (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 * (i < n * 0.06 ? 0.15 : 1), 2);
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    this.echo.connect(wet).connect(this.out);
  }

  private voice(at: THREE.Vector3, camera: THREE.Camera, seconds: number, rate: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.voices >= MAX_VOICES || this.level === 0) return null;
    const local = at.clone().applyMatrix4(camera.matrixWorldInverse);
    const distance = local.length();
    const gain = ctx.createGain();
    gain.gain.value = 1 / (1 + distance / 130);
    const air = ctx.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = Math.max(500, 14000 * Math.exp(-distance / 260));
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.8, Math.min(0.8, local.x / Math.max(40, distance)));
    gain.connect(air).connect(pan);
    pan.connect(this.out!);
    pan.connect(this.echo!);
    this.voices++;
    const start = ctx.currentTime + Math.min(1.4, distance / SOUND_SPEED) / rate;
    setTimeout(() => {
      this.voices--;
      pan.disconnect();
    }, (start - ctx.currentTime + seconds) * 1000 + 100);
    return { ctx, node: gain, start };
  }

  private burstOf(buffer: AudioBuffer, ctx: AudioContext, start: number, seconds: number, rate: number) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = rate;
    s.start(start, Math.random() * Math.max(0, buffer.duration - seconds), seconds);
    return s;
  }

  launch(at: THREE.Vector3, camera: THREE.Camera, rate: number) {
    const v = this.voice(at, camera, 1.6, rate);
    if (!v) return;
    const { ctx, node, start } = v;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.6;
    f.frequency.setValueAtTime(500, start);
    f.frequency.exponentialRampToValueAtTime(2300, start + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.3, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.01, start + 1.4);
    this.burstOf(this.noise!, ctx, start, 1.5, rate).connect(f).connect(g).connect(node);
  }

  burst(at: THREE.Vector3, camera: THREE.Camera, layer: Layer, rate: number) {
    const power = Math.min(1, Math.sqrt((layer.count * layer.radius) / 9000));
    const v = this.voice(at, camera, 2.4, rate);
    if (!v) return;
    const { ctx, node, start } = v;

    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime((105 - power * 35) * rate, start);
    osc.frequency.exponentialRampToValueAtTime(30 * rate, start + 0.45);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0, start);
    og.gain.linearRampToValueAtTime(1.1 * power + 0.25, start + 0.008);
    og.gain.exponentialRampToValueAtTime(0.001, start + 0.8);
    osc.connect(og).connect(node);
    osc.start(start);
    osc.stop(start + 0.85);

    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(5200, start);
    f.frequency.exponentialRampToValueAtTime(240, start + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.75 * power + 0.2, start + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, start + 1.1);
    this.burstOf(this.noise!, ctx, start, 1.2, rate).connect(f).connect(g).connect(node);

    const sparkle = Math.max(layer.glitter, layer.strobe, layer.split ? 0.7 : 0);
    if (sparkle > 0.1) {
      const cg = ctx.createGain();
      const from = start + layer.life * 0.35;
      cg.gain.setValueAtTime(0, from);
      cg.gain.linearRampToValueAtTime(0.55 * sparkle, from + 0.2);
      cg.gain.linearRampToValueAtTime(0, from + 1.7);
      this.burstOf(this.crackle!, ctx, from, 1.7, rate).connect(cg).connect(node);
    }
  }
}
