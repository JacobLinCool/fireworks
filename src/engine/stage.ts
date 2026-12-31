import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { PlaceId } from '../../shared/places';
import { LIMITS } from '../../shared/recipe';
import { loadCity } from '../scenery';
import { Sound } from './audio';
import { CameraRig } from './camera';
import { Environment } from './environment';
import { NEAR_LAYER } from './rain';
import type { Sky } from './sky';
import { setPixelScale } from './shell';
import { Timeline } from './timeline';
import { riseTime } from './timing';

/** 由高到低的畫質級距：像素比上限、倒影解析度 */
const QUALITY = [
  { ratio: 2, reflection: 1024 },
  { ratio: 1.5, reflection: 768 },
  { ratio: 1.15, reflection: 512 },
  { ratio: 0.85, reflection: 384 },
  { ratio: 0.6, reflection: 256 },
];

/** 整個遊戲共用的一個舞台。換頁時畫面不會重建。 */
export class Stage {
  readonly timeline: Timeline;
  readonly rig: CameraRig;
  readonly sound = new Sound();
  /** 點擊天空或水面，回傳湖面座標 */
  onTap: ((x: number, z: number) => void) | null = null;
  onFrame: (() => void) | null = null;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(55, 1, 0.5, 9000);
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private environment: Environment;
  private last = 0;
  private clock = 0;
  private quality: number;
  private slow = 0;
  private smooth = 0;
  private abort = new AbortController();

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.quality = matchMedia('(pointer: coarse)').matches ? 2 : 1;

    this.camera.layers.enable(NEAR_LAYER);
    const root = new THREE.Group();
    this.environment = new Environment(QUALITY[this.quality]!.reflection);
    this.scene.add(this.environment.object, root);
    this.timeline = new Timeline(root);
    this.rig = new CameraRig(this.camera, this.timeline);
    this.timeline.onEvent = (kind, at, recipe, layer) => {
      if (kind === 'launch') this.sound.launch(at, recipe.height, riseTime(recipe), this.timeline.rate);
      else this.sound.burst(at, recipe, layer, this.timeline.rate);
    };

    this.composer = new EffectComposer(
      this.renderer,
      new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 0 }),
    );
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.5, 0.4);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.listen();
    this.resize();
    this.renderer.setAnimationLoop(this.frame);
  }

  private place: PlaceId = 'lake';

  /** 換背景。下載失敗會維持原本的場景，並回傳 false */
  async setPlace(place: PlaceId): Promise<boolean> {
    if (place === this.place) return true;
    const before = this.place;
    this.place = place;
    try {
      const scenery = place === 'lake' ? null : await loadCity(place);
      // 下載期間可能又選了別的
      if (this.place !== place) return true;
      this.environment.show(scenery);
      this.sound.echo = scenery?.echo ?? 'mountains';
      return true;
    } catch (e) {
      console.error(e);
      if (this.place === place) this.place = before;
      return false;
    }
  }

  setSky(sky: Sky) {
    this.environment.setSky(sky);
  }

  private resize = () => {
    const w = innerWidth;
    const h = innerHeight;
    const q = QUALITY[this.quality]!;
    const ratio = Math.min(devicePixelRatio, q.ratio);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    // 泛光本來就是模糊的，用一半解析度計算即可
    this.bloom.setSize((w * ratio) / 2, (h * ratio) / 2);
    this.environment.setReflection(q.reflection);
    this.camera.aspect = w / h;
  };

  /** 畫面掉幀就自動降畫質。只降不升，避免來回跳動。 */
  private adapt(dt: number) {
    if (dt > 0.25 || document.hidden) return;
    this.smooth = this.smooth * 0.95 + dt * 0.05;
    this.slow = this.smooth > 1 / 45 ? this.slow + dt : 0;
    if (this.slow > 1.5 && this.quality < QUALITY.length - 1) {
      this.quality++;
      this.slow = 0;
      this.smooth = 0;
      this.resize();
    }
  }

  private frame = (now: number) => {
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.1, Math.max(0, raw));
    this.adapt(raw);
    this.clock += dt;
    this.timeline.update(dt);
    this.rig.update(dt);
    this.rig.applyInset(innerWidth, innerHeight);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.sound.rain = this.environment.rain;
    this.sound.update(this.camera, dt);
    const pixels = innerHeight * this.renderer.getPixelRatio();
    setPixelScale(Math.tan((this.camera.fov * Math.PI) / 360) / pixels);
    this.environment.update(this.clock, dt, pixels, this.timeline.flashes);
    this.composer.render(dt);
    this.onFrame?.();
  };

  /** 把螢幕上的點換算成發射位置：指向水面就用水面交點，否則用穿過湖心、面向鏡頭的垂直面 */
  private locate(clientX: number, clientY: number): [number, number] {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2), this.camera);
    const hit = new THREE.Vector3();
    const onWater = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit);
    if (!onWater || Math.hypot(hit.x, hit.z) > LIMITS.field * 1.2) {
      const facing = this.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
      if (!ray.ray.intersectPlane(new THREE.Plane(facing, 0), hit)) {
        ray.ray.at(120, hit); // 鏡頭已越過湖心，改放在正前方
      }
    }
    const r = Math.hypot(hit.x, hit.z);
    const k = r > LIMITS.field ? LIMITS.field / r : 1;
    return [Math.round(hit.x * k), Math.round(hit.z * k)];
  }

  private listen() {
    const on = { signal: this.abort.signal };
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let downAt = 0;
    let pinch = 0;

    addEventListener('resize', this.resize, on);
    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      (document.activeElement as HTMLElement | null)?.blur();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        moved = 0;
        downAt = performance.now();
      } else moved = 99;
      pinch = 0;
      this.sound.unlock();
    }, on);
    this.canvas.addEventListener('pointermove', (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 1) {
        if (moved > 6) this.rig.drag(dx, dy);
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (pinch) this.rig.zoom(Math.log(pinch / d));
        pinch = d;
      }
    }, on);
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      pinch = 0;
      if (e.type === 'pointerup' && !pointers.size && moved <= 6 && performance.now() - downAt < 350) {
        this.onTap?.(...this.locate(e.clientX, e.clientY));
      }
    };
    this.canvas.addEventListener('pointerup', up, on);
    this.canvas.addEventListener('pointercancel', up, on);
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.rig.zoom(THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0016);
    }, { ...on, passive: false });

    addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest?.('input, textarea, select, [contenteditable]')) return;
      this.rig.keys.add(e.code);
    }, on);
    addEventListener('keyup', (e) => this.rig.keys.delete(e.code), on);
    addEventListener('blur', () => this.rig.keys.clear(), on);
  }

  dispose() {
    this.abort.abort();
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
  }
}
