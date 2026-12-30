import * as THREE from 'three';
import type { Camera as SavedCamera } from '../../shared/show';
import { Director } from './director';
import type { Timeline } from './timeline';

export type CameraMode = 'shore' | 'fly' | 'film';

interface Pose {
  p: THREE.Vector3;
  q: THREE.Quaternion;
}

const UP = new THREE.Vector3(0, 1, 0);
const BOUND = 850;
const ease = (k: number) => 1 - (1 - k) ** 4;
const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));

/**
 * 三種鏡頭：
 *   shore 岸邊觀賞，拖曳環繞；fly 自由飛行；film 自動運鏡。
 * 切換時從目前姿態平滑接過去，不會跳切。
 */
export class CameraRig {
  mode: CameraMode = 'shore';
  /** 注視中心，工坊與單顆煙火頁會把它移近 */
  readonly focus = new THREE.Vector3(0, 95, 0);
  orbit = { yaw: 0, pitch: -0.12, distance: 330 };
  fov = 55;
  /** 畫面被面板遮住的比例，用來把主體移到可見區域中央。x 正值代表左側被遮住，y 正值代表底部被遮住 */
  readonly inset = { x: 0, y: 0 };
  readonly keys = new Set<string>();
  readonly stick = { x: 0, y: 0 };

  private orbitNow = { ...this.orbit };
  private focusNow = this.focus.clone();
  private insetNow = { x: 0, y: 0 };
  private look = { yaw: 0, pitch: 0 };
  private lookNow = { yaw: 0, pitch: 0 };
  private flyPosition = new THREE.Vector3(0, 30, 300);
  private velocity = new THREE.Vector3();
  private from: Pose = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  private blend = 1;
  private pose: Pose = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  private m = new THREE.Matrix4();
  private director: Director;

  constructor(
    readonly camera: THREE.PerspectiveCamera,
    timeline: Timeline,
  ) {
    this.director = new Director(timeline);
    this.shore(0);
    camera.position.copy(this.pose.p);
    camera.quaternion.copy(this.pose.q);
  }

  setMode(mode: CameraMode) {
    if (mode === this.mode) return;
    this.startBlend();
    if (mode === 'fly') {
      this.flyPosition.copy(this.camera.position);
      this.velocity.set(0, 0, 0);
      const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
      this.look = { yaw: e.y, pitch: e.x };
      this.lookNow = { ...this.look };
      this.blend = 1;
    }
    if (mode === 'film') this.director.reset();
    this.mode = mode;
  }

  private startBlend() {
    this.from.p.copy(this.camera.position);
    this.from.q.copy(this.camera.quaternion);
    this.blend = 0;
  }

  /** 移到某個場景的預設構圖 */
  frame(focus: [number, number, number], distance: number, pitch = -0.08) {
    this.startBlend();
    this.mode = 'shore';
    this.focus.set(...focus);
    // 直式螢幕的水平視野窄很多，退遠一點才放得下整朵煙火
    distance *= THREE.MathUtils.clamp(1.15 / this.camera.aspect, 1, 1.75);
    this.focusNow.copy(this.focus);
    this.orbit = { yaw: 0, pitch, distance };
    this.orbitNow = { ...this.orbit };
    this.fov = 55;
  }

  save(): SavedCamera {
    const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    return { p: this.camera.position.toArray(), yaw: e.y, pitch: e.x, fov: this.fov };
  }

  restore(c: SavedCamera) {
    this.startBlend();
    this.mode = 'fly';
    this.flyPosition.fromArray(c.p);
    this.velocity.set(0, 0, 0);
    this.look = { yaw: c.yaw, pitch: c.pitch };
    this.lookNow = { ...this.look };
    this.fov = c.fov;
  }

  drag(dx: number, dy: number) {
    const k = (this.fov / 55) * 0.0034;
    if (this.mode === 'fly') {
      this.look.yaw += dx * k;
      this.look.pitch = THREE.MathUtils.clamp(this.look.pitch + dy * k, -1.5, 1.5);
    } else {
      if (this.mode === 'film') this.setMode('shore');
      this.orbit.yaw -= dx * k * 1.3;
      this.orbit.pitch = THREE.MathUtils.clamp(this.orbit.pitch - dy * k, -1.45, 0.5);
    }
  }

  zoom(delta: number) {
    if (this.mode === 'fly') this.fov = THREE.MathUtils.clamp(this.fov * Math.exp(delta * 0.6), 25, 100);
    else {
      if (this.mode === 'film') this.setMode('shore');
      this.orbit.distance = THREE.MathUtils.clamp(this.orbit.distance * Math.exp(delta), 12, 800);
    }
  }

  private lookAt(p: THREE.Vector3, target: THREE.Vector3) {
    this.pose.p.copy(p);
    this.pose.q.setFromRotationMatrix(this.m.lookAt(p, target, UP));
  }

  private shore(dt: number) {
    const o = this.orbitNow;
    o.yaw = damp(o.yaw, this.orbit.yaw, 9, dt);
    o.pitch = damp(o.pitch, this.orbit.pitch, 9, dt);
    o.distance = damp(o.distance, this.orbit.distance, 7, dt);
    this.focusNow.lerp(this.focus, 1 - Math.exp(-4 * dt));
    const c = Math.cos(o.pitch);
    const p = new THREE.Vector3(Math.sin(o.yaw) * c, -Math.sin(o.pitch), Math.cos(o.yaw) * c).multiplyScalar(o.distance).add(this.focusNow);
    // 拉到水面以下時改成貼著水面往上看
    p.y = Math.max(2.5, p.y);
    this.lookAt(p, this.focusNow);
  }

  private fly(dt: number) {
    const has = (...k: string[]) => k.some((x) => this.keys.has(x));
    const input = new THREE.Vector3(
      +has('KeyD', 'ArrowRight') - +has('KeyA', 'ArrowLeft') + this.stick.x,
      0,
      +has('KeyS', 'ArrowDown') - +has('KeyW', 'ArrowUp') + this.stick.y,
    );
    this.lookNow.yaw = damp(this.lookNow.yaw, this.look.yaw, 18, dt);
    this.lookNow.pitch = damp(this.lookNow.pitch, this.look.pitch, 18, dt);
    // 橫移時微微側傾，像滑翔
    const bank = THREE.MathUtils.clamp(-this.velocity.dot(new THREE.Vector3(1, 0, 0).applyQuaternion(this.pose.q)) * 0.0016, -0.16, 0.16);
    this.pose.q.setFromEuler(new THREE.Euler(this.lookNow.pitch, this.lookNow.yaw, bank, 'YXZ'));
    input.applyQuaternion(this.pose.q);
    input.y += +has('KeyE', 'Space') - +has('KeyQ', 'KeyC');
    if (input.lengthSq() > 1) input.normalize();
    const speed = has('ShiftLeft', 'ShiftRight') ? 190 : 70;
    this.velocity.lerp(input.multiplyScalar(speed), 1 - Math.exp(-(input.lengthSq() ? 3.2 : 2) * dt));
    this.flyPosition.addScaledVector(this.velocity, dt);
    const flat = Math.hypot(this.flyPosition.x, this.flyPosition.z);
    if (flat > BOUND) this.flyPosition.multiply(new THREE.Vector3(BOUND / flat, 1, BOUND / flat));
    this.flyPosition.y = THREE.MathUtils.clamp(this.flyPosition.y, 2, 500);
    this.pose.p.copy(this.flyPosition);
  }

  private film(dt: number) {
    // 面板遮住的部分不算在可用的畫面內
    const aspect = (this.camera.aspect * (1 - this.inset.x)) / (1 - this.inset.y);
    this.director.update(dt, this.camera, aspect, this.focus, this.pose.p, this.pose.q);
  }

  update(dt: number) {
    this[this.mode](dt);
    if (this.blend < 1) {
      // 運鏡可能要從很遠的地方接過來，用更長的緩起緩停，避免甩鏡
      const film = this.mode === 'film';
      this.blend = Math.min(1, this.blend + dt / (film ? 4.5 : 1.5));
      const k = film ? THREE.MathUtils.smootherstep(this.blend, 0, 1) : ease(this.blend);
      this.camera.position.lerpVectors(this.from.p, this.pose.p, k);
      this.camera.quaternion.slerpQuaternions(this.from.q, this.pose.q, k);
    } else {
      this.camera.position.copy(this.pose.p);
      this.camera.quaternion.copy(this.pose.q);
    }
    this.insetNow.x = damp(this.insetNow.x, this.inset.x, 5, dt);
    this.insetNow.y = damp(this.insetNow.y, this.inset.y, 5, dt);
    const boost = this.mode === 'fly' ? Math.min(12, this.velocity.length() * 0.06) : 0;
    this.camera.fov = damp(this.camera.fov, Math.min(105, this.fov + boost), 6, dt);
  }

  /** 把畫面中心移到沒被面板遮住的區域 */
  applyInset(width: number, height: number) {
    const x = (-this.insetNow.x * width) / 2;
    const y = (this.insetNow.y * height) / 2;
    this.camera.setViewOffset(width, height, x, y, width, height);
  }
}
