import * as THREE from 'three';
import type { Recipe } from '../../shared/recipe';
import { distribute, seeded, tilt } from './shapes';
import { duration, riseTime } from './timing';

/** 空氣阻力係數。位移 = R(1-e^(-kt))，所以 R 就是綻放半徑。 */
const DRAG = 1.7;
const GRAVITY = 9.8;
const RIBBON_SEGMENTS = 12;
const MAX_EMBERS = 3600;

/**
 * 所有運動都是時間的純函數：給定秒數就能算出每顆星的位置。
 * CPU 每幀只更新一個 uniform，時間軸也能任意跳轉、倒轉、慢放。
 */
const COMMON = /* glsl */ `
precision highp float;
#define K ${DRAG.toFixed(2)}
uniform float uTime;        // 發射後秒數
uniform float uRise;
uniform float uHeight;
uniform vec3 uTail;
uniform vec4 uA[4];         // delay, radius, life, gravity
uniform vec4 uB[4];         // trail, size, strobe, splitTime
uniform vec3 uFrom[4];
uniform vec3 uTo[4];
uniform vec2 uWind;         // 風，每秒公尺
uniform vec2 uPixel;        // 一個像素對應的視角大小, 亮度

attribute vec3 aDir;
attribute vec3 aKick;
attribute vec4 aSeed;       // 隨機值, 圖層（-1 = 升空尾焰）, 種類, 火花噴出時間 0–1

float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }

// 有阻力的彈道。t 由開花起算
vec3 ballistic(int L, float t) {
  t = max(t, 0.);
  float e = (1. - exp(-K * t)) / K;
  vec3 p = aDir * uA[L].y * K * e;
  float ts = uB[L].w;
  if (ts > 0. && t > ts) p += aKick * uA[L].y * (1. - exp(-K * (t - ts)));
  p.y -= uA[L].w / K * (t - e);
  return p;
}
// 升空：初速快，接近頂點時慢下來
vec3 rise(float t) {
  float k = clamp(t / uRise, 0., 1.);
  float y = uHeight * (1. - (1. - k) * (1. - k)) - uHeight;
  return vec3(sin(t * 9.) * .5 * k, y, cos(t * 9.) * .5 * k);
}
float strobe(int L, float t, float seed) {
  float s = uB[L].z;
  if (s <= 0.) return 1.;
  float on = step(.55, hash(floor(t * 11. + seed * 17.) + seed * 131.)) * 2.;
  return mix(1., on, s * smoothstep(.25, .6, t / uA[L].z));
}
vec3 starColor(int L, float t, float life) {
  vec3 c = mix(uFrom[L], uTo[L], smoothstep(.3, .75, t / life));
  return c + vec3(1., .9, .75) * exp(-t * 9.) * .5;
}
`;

const RIBBON_VERT = /* glsl */ `
${COMMON}
varying vec3 vColor;
varying vec2 vUv;
void main() {
  int L = int(aSeed.y);
  float u = position.x;             // 0 = 頭, 1 = 尾
  vec3 p, q; vec3 color; float width; float glow;

  if (aSeed.y < -.5) {
    float tau = uTime - u * .5;
    p = rise(tau); q = rise(tau - .02);
    glow = step(0., tau) * step(tau, uRise) * (1. - u);
    glow *= step(uTime, uRise + .5);
    color = uTail * 1.6; width = .55 * (1. - u * .8);
  } else {
    float life = uA[L].z * (.82 + .3 * aSeed.x);
    float t = uTime - uRise - uA[L].x;
    float len = max(uB[L].x, .03);
    float tau = t - u * len;
    p = ballistic(L, tau); q = ballistic(L, tau - .02);
    float fade = 1. - smoothstep(.65, 1., tau / life);
    glow = step(0., t) * step(-.001, tau) * fade * pow(1. - u, 1.6) * strobe(L, tau, aSeed.x);
    color = starColor(L, max(tau, 0.), life) * 1.15;
    width = .42 * uB[L].y * (1. - u * .75);
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vec3 dir = mat3(modelViewMatrix) * (p - q);
  vec3 side = cross(dir, mv.xyz);
  float len = length(side);
  side = len > 1e-5 ? side / len : vec3(1., 0., 0.);
  // 遠處細於一個像素的線會閃爍：維持最小寬度，改用亮度補償
  float minWidth = -mv.z * uPixel.x;
  float w = max(width, minWidth);
  glow *= mix(1., width / w, .55);
  mv.xyz += side * position.y * w;

  vColor = color * glow * uPixel.y;
  vUv = vec2(u, position.y);
  gl_Position = glow > .002 ? projectionMatrix * mv : vec4(2., 2., 2., 1.);
}`;

const RIBBON_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying vec2 vUv;
void main() {
  float d = 1. - abs(vUv.y);
  gl_FragColor = vec4(vColor * d * d * (1.2 + d), 1.);
}`;

const SPRITE_VERT = /* glsl */ `
${COMMON}
varying vec3 vColor;
varying vec2 vUv;
varying float vSoft;
void main() {
  int L = int(max(aSeed.y, 0.));
  float kind = aSeed.z;     // 0 星核, 1 火花, 2 閃光, 3 煙
  vec3 p = vec3(0.); vec3 color = vec3(0.); float size = 0.; float glow = 0.;
  vSoft = 0.;

  if (aSeed.y < -.5) {
    if (kind < .5) {
      p = rise(uTime); size = 1.1; color = uTail + .5;
      glow = step(uTime, uRise);
    } else {
      float born = aSeed.w * uRise; float age = uTime - born;
      float life = .5 + aSeed.x * .7;
      p = rise(born) + aDir * age * 2.5; p.y -= age * age * 2.;
      glow = step(0., age) * max(0., 1. - age / life); glow *= glow;
      size = .32; color = uTail * 1.4;
    }
  } else {
    float life = uA[L].z * (.82 + .3 * aSeed.x);
    float t = uTime - uRise - uA[L].x;
    if (kind < .5) {
      p = ballistic(L, t);
      glow = step(0., t) * (1. - smoothstep(.7, 1., t / life)) * strobe(L, t, aSeed.x);
      size = .75 * uB[L].y; color = starColor(L, max(t, 0.), life) * 1.8;
    } else if (kind < 1.5) {
      float born = aSeed.w * life; float age = t - born;
      float span = .5 + hash(aSeed.x * 7. + aSeed.w) * .8;
      p = ballistic(L, born) + aKick * 0.;
      float h = hash(aSeed.w * 31. + aSeed.x * 77.);
      p += vec3(h - .5, -.4 - age * 1.6, hash(h * 13.) - .5) * age * 2.6;
      float k = age / span;
      glow = step(0., age) * step(k, 1.) * (1. - k) * (.35 + 1.3 * step(.5, hash(floor(age * 18.) + h * 57.)));
      size = .34; color = mix(vec3(1., .78, .42), uTo[L] + .2, .45) * 1.7;
    } else if (kind < 2.5) {
      glow = step(0., t) * exp(-t * 13.) * .3;
      size = uA[L].y * .55; color = uFrom[L] * .5 + vec3(.55, .5, .42); vSoft = 1.;
    } else {
      float age = max(t, 0.);
      p = aDir * uA[L].y * .62 * (1. - exp(-K * age)) + vec3(uWind.x * age, -age * .35, uWind.y * age);
      size = uA[L].y * (.28 + .3 * (1. - exp(-age * .8)));
      glow = step(0., t) * smoothstep(0., .5, age) * max(0., 1. - age / 3.) * (.012 + .03 * exp(-age * 1.6));
      color = mix(uFrom[L], uTo[L], smoothstep(.3, 1.4, age)) + .15; vSoft = 1.;
    }
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float dist = -mv.z;
  // 飛進煙火裡時，貼近鏡頭的大面積閃光與煙要淡出，避免整個畫面泛白
  if (vSoft > .5) glow *= smoothstep(size * .3, size * 1.6, dist);
  else glow *= smoothstep(.4, 2.5, dist);
  float s = max(size, dist * uPixel.x * 1.3);
  glow *= mix(1., (size * size) / (s * s), .5);
  mv.xy += position.xy * s;
  vColor = color * glow * uPixel.y;
  vUv = position.xy;
  gl_Position = glow > .001 ? projectionMatrix * mv : vec4(2., 2., 2., 1.);
}`;

const SPRITE_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying vec2 vUv;
varying float vSoft;
void main() {
  float d = 1. - length(vUv);
  if (d <= 0.) discard;
  float hard = d * d * 1.5 + smoothstep(.55, .9, d) * 1.6;
  float soft = d * d * (3. - 2. * d);
  gl_FragColor = vec4(vColor * mix(hard, soft, vSoft), 1.);
}`;

const ribbonBase = (() => {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
    const u = i / RIBBON_SEGMENTS;
    pos.push(u, -1, 0, u, 1, 0);
    if (i < RIBBON_SEGMENTS) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
})();
const quadBase = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
})();

class Instances {
  dir: number[] = [];
  kick: number[] = [];
  seed: number[] = [];
  add(dir: number[], kick: number[], seed: [number, number, number, number]) {
    this.dir.push(dir[0]!, dir[1]!, dir[2]!);
    this.kick.push(kick[0]!, kick[1]!, kick[2]!);
    this.seed.push(...seed);
  }
  build(base: THREE.BufferGeometry) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', base.getAttribute('position'));
    g.setIndex(base.getIndex());
    g.setAttribute('aDir', new THREE.InstancedBufferAttribute(new Float32Array(this.dir), 3));
    g.setAttribute('aKick', new THREE.InstancedBufferAttribute(new Float32Array(this.kick), 3));
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(this.seed), 4));
    g.instanceCount = this.seed.length / 4;
    return g;
  }
}

const linear = (hex: number) => {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
};

export interface Compiled {
  ribbons: THREE.InstancedBufferGeometry;
  sprites: THREE.InstancedBufferGeometry;
  uniforms: Record<string, unknown>;
  rise: number;
  duration: number;
  height: number;
  dispose(): void;
}

/** 把配方轉成 GPU 資料。每顆煙火只要兩個 draw call，不論有幾層。 */
export function compile(recipe: Recipe): Compiled {
  const random = seeded(20260707);
  const ribbons = new Instances();
  const sprites = new Instances();
  const zero = [0, 0, 0];

  ribbons.add(zero, zero, [0, -1, 0, 0]);
  sprites.add(zero, zero, [0, -1, 0, 0]);
  for (let i = 0; i < 70; i++) {
    sprites.add([random() - 0.5, random() - 0.5, random() - 0.5], zero, [random(), -1, 1, random()]);
  }

  const wanted = recipe.layers.reduce((n, l) => n + l.count * l.glitter * 14, 0);
  const emberScale = Math.min(1, MAX_EMBERS / Math.max(1, wanted));

  recipe.layers.forEach((layer, L) => {
    const parents = layer.split ? Math.max(4, Math.round(layer.count / 3)) : layer.count;
    const dirs = tilt(distribute(layer, parents, random), layer);
    for (const dir of dirs) {
      const seed = random();
      for (let k = 0; k < (layer.split ? 4 : 1); k++) {
        let kick = zero;
        if (layer.split) {
          const a = (k / 4) * Math.PI * 2 + seed * 6;
          kick = [Math.cos(a) * 0.34, Math.sin(a) * 0.34, Math.sin(a + 1) * 0.2];
        }
        ribbons.add(dir, kick, [seed, L, 0, 0]);
        sprites.add(dir, kick, [seed, L, 0, 0]);
        const embers = layer.glitter * 14 * emberScale * (layer.split ? 0.75 : 1);
        for (let e = random(); e < embers; e++) sprites.add(dir, kick, [seed, L, 1, 0.06 + random() * 0.94]);
      }
    }
    sprites.add(zero, zero, [0, L, 2, 0]);
    for (let i = 0; i < 9; i++) {
      sprites.add([(random() - 0.5) * 1.6, (random() - 0.5) * 1.6, (random() - 0.5) * 1.6], zero, [random(), L, 3, 0]);
    }
  });

  const pad = <T>(f: (l: Recipe['layers'][number]) => T, empty: T) =>
    Array.from({ length: 4 }, (_, i) => (recipe.layers[i] ? f(recipe.layers[i]!) : empty));
  const geo = { ribbons: ribbons.build(ribbonBase), sprites: sprites.build(quadBase) };
  return {
    ...geo,
    rise: riseTime(recipe),
    duration: duration(recipe),
    height: recipe.height,
    uniforms: {
      uRise: riseTime(recipe),
      uHeight: recipe.height,
      uTail: linear(recipe.tail),
      uA: pad((l) => new THREE.Vector4(l.delay, l.radius, l.life, l.fall * GRAVITY), new THREE.Vector4(1e6, 0, 1, 0)),
      uB: pad((l) => new THREE.Vector4(l.trail, l.size, l.strobe, l.split ? l.life * 0.38 : 0), new THREE.Vector4()),
      uFrom: pad((l) => linear(l.colors[0]), new THREE.Vector3()),
      uTo: pad((l) => linear(l.colors[1]), new THREE.Vector3()),
    },
    dispose() {
      geo.ribbons.dispose();
      geo.sprites.dispose();
    },
  };
}

const shared = { uPixel: { value: new THREE.Vector2(0.001, 1) }, uWind: { value: new THREE.Vector2(1.8, 0) } };
/** 煙飄走的方向與速度 */
export const setWind = (x: number, z: number) => void shared.uWind.value.set(x, z);
/** 解析度或視角改變時呼叫，讓遠處的星維持至少一個像素 */
export const setPixelScale = (v: number) => void (shared.uPixel.value.x = v);

const makeMaterial = (vertexShader: string, fragmentShader: string) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: Object.fromEntries(
      ['uTime', 'uRise', 'uHeight', 'uTail', 'uA', 'uB', 'uFrom', 'uTo'].map((k) => [k, { value: null as unknown }]),
    ),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

/** 可重複使用的煙火實體 */
export class Shell {
  readonly object = new THREE.Group();
  private ribbon = new THREE.Mesh(ribbonBase as THREE.BufferGeometry, makeMaterial(RIBBON_VERT, RIBBON_FRAG));
  private sprite = new THREE.Mesh(quadBase as THREE.BufferGeometry, makeMaterial(SPRITE_VERT, SPRITE_FRAG));
  private time = { value: 0 };

  constructor() {
    for (const m of [this.ribbon, this.sprite]) {
      m.frustumCulled = false;
      m.material.uniforms.uTime = this.time;
      Object.assign(m.material.uniforms, shared);
      this.object.add(m);
    }
  }

  use(c: Compiled) {
    this.ribbon.geometry = c.ribbons;
    this.sprite.geometry = c.sprites;
    for (const m of [this.ribbon, this.sprite]) {
      for (const [k, v] of Object.entries(c.uniforms)) m.material.uniforms[k]!.value = v;
    }
  }

  update(t: number) {
    this.time.value = t;
  }

  dispose() {
    this.ribbon.material.dispose();
    this.sprite.material.dispose();
  }
}
