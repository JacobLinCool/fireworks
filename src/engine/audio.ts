import * as THREE from 'three';
import type { Recipe } from '../../shared/recipe';
import { boom, clearUpTo, crackle, noise, openAir, rumble, thump } from './synth';

/** 每秒公尺，攝氏 20 度 */
const SOUND_SPEED = 343;
/** 這個距離以內不再變大聲，以外距離加倍就減少 6 分貝 */
const NEAR = 120;
const MAX_VOICES = 40;
const MAX_LAUNCHES = 8;
type Echo = 'mountains' | 'skyline' | 'open';
/** 會傳回回音的地方：[弧度, 距離]。山的回音拖得長，大樓的回音近、短而清楚 */
const ECHOES: Record<Echo, { at: [number, number][]; speed: number; gain: number }> = {
  mountains: { at: [[0.5, 1200], [2.2, 1350], [3.9, 1200], [5.3, 1750]], speed: 1, gain: 0.55 },
  skyline: { at: [[4.0, 900], [4.9, 960], [5.6, 930], [1.8, 1150]], speed: 1.7, gain: 0.45 },
  open: { at: [], speed: 1, gain: 0 },
};
const reflector = ([angle, r]: [number, number]) => new THREE.Vector3(Math.cos(angle) * r, 60, Math.sin(angle) * r);

interface Bank {
  booms: AudioBuffer[];
  rumbles: AudioBuffer[];
  crackles: AudioBuffer[];
  thump: AudioBuffer;
  noise: AudioBuffer;
}

/**
 * 立體音效。每個聲音都有自己在 3D 空間中的位置，用 HRTF 模擬耳朵聽到的方向，
 * 戴耳機時分得出前後左右與高低。聲音依實際距離延遲、減弱、變悶，
 * 並加上水面反射、遠山回音與開闊空間的殘響。
 */
export class Sound {
  private ctx?: BaseAudioContext;
  private bus!: GainNode;
  private out!: GainNode;
  private room!: ConvolverNode;
  /** 場景的回音種類 */
  echo: Echo = 'mountains';
  private walls = {} as Record<Echo, { at: THREE.Vector3; node: AudioNode }[]>;
  private bank!: Bank;
  private water!: GainNode;
  private wind!: GainNode;
  private shower!: GainNode;
  /** 雨勢 0–1 */
  rain = 0;
  private voices = 0;
  private launches = 0;
  private level = 0.8;
  private ear = new THREE.Vector3();
  private last = new THREE.Vector3();
  private speed = 0;
  // 手機的運算能力有限，同時使用 HRTF 的聲音少一點
  private precise = globalThis.matchMedia?.('(pointer: coarse)').matches ? 8 : 24;

  /** 必須在使用者手勢內呼叫 */
  unlock() {
    if (!this.ctx) {
      const ctx = new AudioContext();
      this.attach(ctx);
      document.addEventListener('visibilitychange', () => void (document.hidden ? ctx.suspend() : ctx.resume()));
    }
    const ctx = this.ctx as AudioContext;
    if (ctx.state === 'suspended') void ctx.resume();
  }

  set volume(v: number) {
    this.level = v;
    if (this.ctx) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  /** 建立整個音訊流程。測試時可以傳入離線的 context */
  attach(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const buffer = (...channels: Float32Array[]) => {
      const b = ctx.createBuffer(channels.length, channels[0]!.length, ctx.sampleRate);
      channels.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i));
      return b;
    };
    const rate = ctx.sampleRate;
    const r = Math.random;
    this.bank = {
      booms: Array.from({ length: 5 }, () => buffer(boom(rate, r))),
      rumbles: Array.from({ length: 2 }, () => buffer(rumble(rate, r))),
      crackles: [150, 260, 420].map((n) => buffer(crackle(rate, r, n))),
      thump: buffer(thump(rate, r)),
      noise: buffer(noise(rate, r, 3)),
    };

    this.bus = ctx.createGain();
    this.bus.gain.value = 1.5;
    // 只在很近或很多發同時炸開時才介入，保留單發的衝擊力
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.22;
    this.out = ctx.createGain();
    this.out.gain.value = this.level;
    this.bus.connect(limiter).connect(this.out).connect(ctx.destination);

    this.room = ctx.createConvolver();
    this.room.buffer = buffer(openAir(rate, r), openAir(rate, r));
    this.room.connect(this.bus);

    for (const kind of Object.keys(ECHOES) as Echo[]) {
      this.walls[kind] = ECHOES[kind].at.map((polar) => {
        const at = reflector(polar);
        const node = this.panner(at, true);
        node.rolloffFactor = 0; // 音量依整段路徑計算，不看反射處的距離
        node.connect(this.bus);
        node.connect(this.room);
        return { at, node };
      });
    }

    const loop = (type: BiquadFilterType, hz: number, q: number) => {
      const s = ctx.createBufferSource();
      s.buffer = this.bank.noise;
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      s.connect(f).connect(g).connect(this.bus);
      s.start(0, r());
      return g;
    };
    this.water = loop('bandpass', 420, 0.5);
    this.wind = loop('lowpass', 480, 0.3);
    this.shower = loop('bandpass', 2400, 0.3);
  }

  /** 每一幀更新耳朵的位置與方向，聲音才會隨著鏡頭轉動 */
  update(camera: THREE.Camera, dt: number) {
    this.ear.setFromMatrixPosition(camera.matrixWorld);
    const ctx = this.ctx;
    const moved = this.ear.distanceTo(this.last);
    this.last.copy(this.ear);
    if (!ctx) return;
    // 換頁時鏡頭會跳很遠，不當成飛行
    if (dt > 0) this.speed += (Math.min(250, moved > 40 ? 0 : moved / dt) - this.speed) * Math.min(1, dt * 4);
    const e = camera.matrixWorld.elements;
    const { x, y, z } = this.ear;
    const now = ctx.currentTime;
    const l = ctx.listener;
    if (l.positionX) {
      const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.02);
      set(l.positionX, x); set(l.positionY, y); set(l.positionZ, z);
      set(l.forwardX, -e[8]!); set(l.forwardY, -e[9]!); set(l.forwardZ, -e[10]!);
      set(l.upX, e[4]!); set(l.upY, e[5]!); set(l.upZ, e[6]!);
    } else {
      l.setPosition(x, y, z);
      l.setOrientation(-e[8]!, -e[9]!, -e[10]!, e[4]!, e[5]!, e[6]!);
    }
    // 靠近水面聽得到水聲；飛得快聽得到風聲
    this.water.gain.setTargetAtTime(0.012 * Math.exp(-y / 45) * (1 + 0.5 * Math.sin(now * 0.7)), now, 0.3);
    this.wind.gain.setTargetAtTime(0.004 + 0.13 * (this.speed / 190) ** 1.6, now, 0.15);
    this.shower.gain.setTargetAtTime(0.045 * this.rain, now, 0.6);
  }

  private get ready() {
    return !!this.ctx && this.level > 0 && !(this.ctx.state === 'suspended' && this.ctx instanceof AudioContext);
  }

  private panner(at: THREE.Vector3, precise: boolean) {
    const p = this.ctx!.createPanner();
    p.panningModel = precise ? 'HRTF' : 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = NEAR;
    p.positionX.value = at.x;
    p.positionY.value = at.y;
    p.positionZ.value = at.z;
    return p;
  }

  /** 一個在空間中的聲音：距離決定何時聽到、多大聲、多悶 */
  private voice(at: THREE.Vector3, rate: number) {
    const ctx = this.ctx!;
    const distance = at.distanceTo(this.ear);
    const input = ctx.createGain();
    const air = ctx.createBiquadFilter();
    air.type = 'lowpass';
    air.Q.value = -3;
    air.frequency.value = clearUpTo(distance);
    const panner = this.panner(at, this.voices < this.precise);
    input.connect(air).connect(panner).connect(this.bus);
    // 殘響比直接聲衰減得慢，所以越遠的聲音聽起來越空曠
    const send = ctx.createGain();
    send.gain.value = 0.18 * Math.sqrt(NEAR / Math.max(NEAR, distance)) * (NEAR / (NEAR + distance));
    air.connect(send).connect(this.room);
    this.voices++;
    return { input, panner, distance, start: ctx.currentTime + distance / SOUND_SPEED / rate };
  }

  private play(buffer: AudioBuffer, to: AudioNode, at: number, speed: number, gain: number, offset = 0) {
    const s = this.ctx!.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = speed;
    const g = this.ctx!.createGain();
    g.gain.value = gain;
    s.connect(g).connect(to);
    s.start(at, offset);
    return { source: s, gain: g.gain };
  }

  /** 最後一個聲音播完後，拆掉這個位置的節點 */
  private finish(last: AudioScheduledSourceNode, v: { panner: AudioNode; input: AudioNode }, done?: () => void) {
    last.onended = () => {
      this.voices--;
      v.input.disconnect();
      v.panner.disconnect();
      done?.();
    };
  }

  /** 水面反射的聲音多走的距離 */
  private bounce(at: THREE.Vector3, direct: number) {
    return Math.hypot(at.x - this.ear.x, at.y + this.ear.y, at.z - this.ear.z) - direct;
  }

  launch(at: THREE.Vector3, height: number, rise: number, rate: number) {
    if (!this.ready || this.launches >= MAX_LAUNCHES || this.voices >= MAX_VOICES) return;
    const ctx = this.ctx!;
    this.launches++;
    const v = this.voice(at, rate);
    this.play(this.bank.thump, v.input, v.start, rate * (0.9 + Math.random() * 0.2), 0.42);

    // 升空的嘶聲，位置跟著尾焰往上走
    const y = v.panner.positionY;
    y.setValueAtTime(0, v.start);
    for (let i = 1; i <= 6; i++) y.linearRampToValueAtTime(height * (1 - (1 - i / 6) ** 2), v.start + (rise * i) / 6 / rate);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(2600 * rate, v.start);
    f.frequency.exponentialRampToValueAtTime(900 * rate, v.start + rise / rate);
    f.connect(v.input);
    const hiss = this.play(this.bank.noise, f, v.start, rate, 0, Math.random());
    hiss.gain.setValueAtTime(0, v.start);
    hiss.gain.linearRampToValueAtTime(0.11, v.start + 0.08 / rate);
    hiss.gain.linearRampToValueAtTime(0, v.start + rise / rate);
    hiss.source.stop(v.start + rise / rate);
    this.finish(hiss.source, v, () => this.launches--);
  }

  burst(at: THREE.Vector3, recipe: Recipe, index: number, rate: number) {
    if (!this.ready || this.voices >= MAX_VOICES) return;
    const layer = recipe.layers[index]!;
    // 同時綻放的幾層是同一顆煙火，只響一次
    const together = recipe.layers.filter((l) => Math.abs(l.delay - layer.delay) < 0.06);
    if (together[0] === layer) this.bang(at, together, rate);

    const sparkle = Math.max(layer.glitter, layer.strobe * 0.5);
    if (sparkle > 0.1) this.sparks(at, layer.radius, layer.life * 0.3, Math.min(2.2, layer.life * 0.7), 0.5 * sparkle, layer.glitter > 0.6 ? 1 : 0, rate);
    if (layer.split) this.sparks(at, layer.radius, layer.life * 0.4, 0.6, 0.85, 2, rate);
  }

  private bang(at: THREE.Vector3, layers: Recipe['layers'], rate: number) {
    const stars = layers.reduce((n, l) => n + l.count, 0);
    const radius = Math.max(...layers.map((l) => l.radius));
    const power = THREE.MathUtils.clamp(Math.sqrt((stars * radius) / 11000), 0.3, 1.15);
    const pick = this.bank.booms[Math.floor(Math.random() * this.bank.booms.length)]!;
    // 越大的煙火聲音越低沉
    const speed = rate * THREE.MathUtils.clamp((48 / radius) ** 0.5, 0.72, 1.5) * (0.94 + Math.random() * 0.12);
    const v = this.voice(at, rate);
    this.play(pick, v.input, v.start, speed, power);
    const bounce = this.bounce(at, v.distance);
    const late = this.play(pick, v.input, v.start + bounce / SOUND_SPEED / rate, speed, power * 0.45);
    this.finish(late.source, v);

    if (power < 0.4) return;
    const { speed: pace, gain } = ECHOES[this.echo];
    this.walls[this.echo].forEach((wall, i) => {
      const path = at.distanceTo(wall.at) + wall.at.distanceTo(this.ear);
      const s = this.play(
        this.bank.rumbles[i % this.bank.rumbles.length]!,
        wall.node,
        this.ctx!.currentTime + path / SOUND_SPEED / rate,
        rate * pace * (0.85 + Math.random() * 0.3),
        (power * gain * NEAR) / path,
      );
      s.source.onended = () => s.source.disconnect();
    });
  }

  /** 劈啪聲分散在整朵煙火各處，飛進去時會被包圍 */
  private sparks(at: THREE.Vector3, radius: number, delay: number, seconds: number, gain: number, kind: number, rate: number) {
    for (let i = 0; i < 2 && this.voices < MAX_VOICES; i++) {
      const spot = new THREE.Vector3().randomDirection().multiplyScalar(radius * 0.75).add(at);
      spot.y = Math.max(5, spot.y - radius * 0.2);
      const v = this.voice(spot, rate);
      const from = v.start + delay / rate;
      const s = this.play(this.bank.crackles[kind]!, v.input, from, rate * (0.85 + Math.random() * 0.3), 0, Math.random() * 0.15);
      s.gain.setValueAtTime(0, from);
      s.gain.linearRampToValueAtTime(gain, from + Math.min(0.25, seconds * 0.2) / rate);
      s.gain.linearRampToValueAtTime(0, from + seconds / rate);
      s.source.stop(from + seconds / rate);
      this.finish(s.source, v);
    }
  }
}
