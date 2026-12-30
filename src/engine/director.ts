import * as THREE from 'three';
import type { Timeline } from './timeline';

const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const { clamp } = THREE.MathUtils;

/** 再近就會有壓迫感，也看不到湖面與山 */
const NEAREST = 330;
const FARTHEST = 820;
/** 畫面四周保留的空白 */
const MARGIN = 0.8;
/** 提前幾秒為即將綻放的煙火調整構圖 */
const LOOKAHEAD = 5;

/** 帶速度的平滑追蹤：起步與停下都是漸進的，目標改變時也不會頓一下 */
class Glide {
  velocity = 0;
  constructor(public value: number) {}
  to(target: number, seconds: number, dt: number) {
    const w = 2 / seconds;
    const x = w * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const gap = this.value - target;
    const push = (this.velocity + w * gap) * dt;
    this.velocity = (this.velocity - w * push) * decay;
    this.value = target + (gap + push) * decay;
  }
}

/**
 * 自動運鏡：一台在觀眾席上空緩慢滑行的攝影機，從頭到尾不切鏡。
 *
 * 構圖由接下來幾秒的煙火決定：畫面必須同時容納水面和最高、最外側的整朵煙火。
 * 煙火散得開就提早後退，只有一兩朵時再慢慢靠近，但不會近過 NEAREST。
 * 方位與高度每十幾秒換一個目標，讓前後景持續有視差。
 */
export class Director {
  private azimuth = new Glide(0);
  private height = new Glide(45);
  private distance = new Glide(400);
  private x = new Glide(0);
  private y = new Glide(85);
  private z = new Glide(0);
  private goal = { azimuth: 0, height: 45, side: 1, left: 0 };
  private frame = { x: 0, y: 85, z: 0, distance: 400 };
  private fresh = true;
  private aim = new THREE.Vector3();
  private m = new THREE.Matrix4();

  constructor(private timeline: Timeline) {}

  /** 進入運鏡模式時呼叫 */
  reset() {
    this.fresh = true;
  }

  /** 從目前鏡頭所在的方位開始，但直接站到合理的距離；中間的過渡由 CameraRig 負責 */
  private begin(camera: THREE.PerspectiveCamera, focus: THREE.Vector3) {
    this.fresh = false;
    const dx = camera.position.x - focus.x;
    const dz = camera.position.z - focus.z;
    // 起點限制在觀眾席這一側，不必從湖的對岸繞一大圈
    this.azimuth = new Glide(clamp(Math.atan2(dx, dz), -40 * RAD, 40 * RAD));
    this.height = new Glide(clamp(camera.position.y, 30, 75));
    this.frame = { x: focus.x, y: 95, z: focus.z, distance: 400 };
    this.compose(camera.aspect);
    this.distance = new Glide(this.frame.distance);
    this.x = new Glide(this.frame.x);
    this.y = new Glide(this.frame.y);
    this.z = new Glide(this.frame.z);
    this.goal.side = dx < 0 ? 1 : -1;
    this.goal.left = 0;
  }

  /** 算出能完整容納這些煙火的中心與距離 */
  private compose(aspect: number) {
    const bursts = this.timeline.upcoming(LOOKAHEAD);
    if (!bursts.length) return; // 空檔時維持原本的構圖
    const c = Math.cos(this.azimuth.value);
    const s = Math.sin(this.azimuth.value);
    let left = Infinity;
    let right = -Infinity;
    let top = 0;
    let near = -Infinity;
    let far = Infinity;
    for (const b of bursts) {
      const across = b.x * c - b.z * s;
      const depth = b.x * s + b.z * c;
      left = Math.min(left, across - b.radius);
      right = Math.max(right, across + b.radius);
      top = Math.max(top, b.y + b.radius);
      near = Math.max(near, depth);
      far = Math.min(far, depth);
    }
    const bottom = -18; // 水面與近處的倒影
    const v = Math.tan(27.5 * RAD) * MARGIN;
    const across = (left + right) / 2;
    const depth = (near + far) / 2;
    this.frame = {
      x: across * c + depth * s,
      y: top * 0.57, // 略高於正中，讓天空多一點、水面少一點
      z: depth * c - across * s,
      distance: clamp(Math.max((right - left) / 2 / (v * aspect), (top * 0.57 - bottom) / v) + (near - far) / 2, NEAREST, FARTHEST),
    };
  }

  update(dt: number, camera: THREE.PerspectiveCamera, aspect: number, focus: THREE.Vector3, p: THREE.Vector3, q: THREE.Quaternion) {
    if (this.fresh) this.begin(camera, focus);
    const t = this.timeline;
    // 慢動作時鏡頭跟著放慢；暫停時仍有一點流動
    const step = dt * (t.playing ? clamp(t.rate, 0.35, 1.2) : 0.35);

    const g = this.goal;
    g.left -= step;
    if (g.left <= 0) {
      g.left = 11 + Math.random() * 5;
      g.side = -g.side;
      g.azimuth = g.side * (10 + Math.random() * 24) * RAD;
      g.height = 30 + Math.random() * 45;
    }
    this.compose(aspect);

    this.azimuth.to(g.azimuth, 11, step);
    this.height.to(g.height, 9, step);
    // 後退要趕在煙火綻放之前，靠近則不急
    this.distance.to(this.frame.distance, this.frame.distance > this.distance.value ? 3.4 : 9, step);
    this.x.to(this.frame.x, 4.5, step);
    this.y.to(this.frame.y, 4.5, step);
    this.z.to(this.frame.z, 4.5, step);

    p.set(
      this.x.value + Math.sin(this.azimuth.value) * this.distance.value,
      Math.max(6, this.height.value),
      this.z.value + Math.cos(this.azimuth.value) * this.distance.value,
    );
    q.setFromRotationMatrix(this.m.lookAt(p, this.aim.set(this.x.value, this.y.value, this.z.value), UP));
  }
}
