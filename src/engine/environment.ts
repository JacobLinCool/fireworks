import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { seeded } from './shapes';
import { cityMaterial, lampMaterial } from '../scenery/material';
import type { Scenery } from '../scenery';
import type { Flash } from './timeline';

const HORIZON = new THREE.Color(0x24396b);
const ZENITH = new THREE.Color(0x070d26);

/** 夜空、水燈、湖面，以及環繞四周的遠山或城市。背景會被煙火的光照亮。 */
export class Environment {
  readonly object = new THREE.Group();
  private uniforms = {
    uTime: { value: 0 },
    uFlashPos: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
    uFlashColor: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
    uHorizon: { value: HORIZON.clone() },
    uZenith: { value: ZENITH.clone() },
    /** 背景升起的程度，換場景時從 0 到 1 */
    uRise: { value: 1 },
    uPixels: { value: 1000 },
  };
  private water: Reflector;
  private lakeHills = this.hills();
  private backdrop: THREE.Object3D = this.lakeHills;
  private next: Scenery | null | undefined;
  private rise = 1;
  private horizon = HORIZON;
  private zenith = ZENITH;
  private city = cityMaterial(this.uniforms);
  private lamp = lampMaterial(this.uniforms);

  constructor(reflectionSize: number) {
    this.object.add(this.sky(), this.stars(), this.lakeHills, this.lanterns());
    this.water = this.lake(reflectionSize);
    this.object.add(this.water);
  }

  private sky() {
    return new THREE.Mesh(
      new THREE.SphereGeometry(4000, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.uniforms,
        vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `
          varying vec3 vDir; uniform vec3 uHorizon, uZenith; uniform vec3 uFlashPos[4]; uniform vec3 uFlashColor[4];
          float hash(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
          void main(){
            vec3 d = normalize(vDir);
            float h = pow(clamp(1. - max(d.y, 0.), 0., 1.), 3.5);
            vec3 c = mix(uZenith, uHorizon, h);
            for (int i = 0; i < 4; i++) {
              float a = max(dot(d, normalize(uFlashPos[i])), 0.);
              c += uFlashColor[i] * (.004 + .02 * pow(a, 8.));
            }
            c += (hash(gl_FragCoord.xy) - .5) / 255.;   // 抖動，避免漸層出現色階
            gl_FragColor = vec4(c, 1.);
          }`,
      }),
    );
  }

  private stars() {
    const random = seeded(7);
    const pos: number[] = [];
    const size: number[] = [];
    for (let i = 0; i < 1100; i++) {
      const y = 0.06 + random() * 0.94;
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(1 - y * y);
      pos.push(Math.cos(a) * r * 3800, y * 3800, Math.sin(a) * r * 3800);
      size.push(random() ** 6 * 2.2 + 0.8);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: this.uniforms,
        vertexShader: `attribute float aSize; varying float vA; uniform float uTime;
          void main(){ vA = (.35 + .2 * sin(uTime * (1. + aSize) + position.x)) * smoothstep(200., 1500., position.y);
          gl_PointSize = aSize * 1.8; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.75,.85,1.) * vA * smoothstep(.5,.1,d), 1.); }`,
      }),
    );
    m.frustumCulled = false;
    return m;
  }

  private hills() {
    const group = new THREE.Group();
    const layers = [
      { r: 1150, h: 95, base: 0x0b1433, seed: 3 },
      { r: 1700, h: 210, base: 0x101c44, seed: 11 },
      { r: 2500, h: 380, base: 0x172755, seed: 23 },
    ];
    for (const { r, h, base, seed } of layers) {
      const random = seeded(seed);
      const waves = Array.from({ length: 7 }, (_, i) => ({ f: Math.round(3 + i * i * 1.7), p: random() * 7, a: 1 / (1 + i) }));
      const pos: number[] = [];
      const idx: number[] = [];
      const n = 360;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const y = h * Math.max(0.12, 0.5 + waves.reduce((s, w) => s + Math.sin(a * w.f + w.p) * w.a, 0) * 0.3);
        pos.push(Math.cos(a) * r, -5, Math.sin(a) * r, Math.cos(a) * (r + h), y, Math.sin(a) * (r + h));
        if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      group.add(
        new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({
            side: THREE.DoubleSide,
            uniforms: { ...this.uniforms, uBase: { value: new THREE.Color(base) } },
            vertexShader: `varying vec3 vPos; uniform float uRise; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y * uRise, position.z, 1.); }`,
            fragmentShader: `
              varying vec3 vPos; uniform vec3 uBase, uHorizon; uniform vec3 uFlashPos[4]; uniform vec3 uFlashColor[4];
              void main(){
                vec3 c = mix(uHorizon * .55, uBase, smoothstep(-10., 120., vPos.y));
                for (int i = 0; i < 4; i++) {
                  vec3 l = uFlashPos[i] - vPos; float d = length(l);
                  c += (uBase * 2. + .008) * uFlashColor[i] * (700. / (300. + d)) * (.4 + .6 * smoothstep(0., 150., vPos.y));
                }
                gl_FragColor = vec4(c, 1.);
              }`,
          }),
        ),
      );
    }
    return group;
  }

  /** 湖上的水燈：提供遠近比例，飛行時才感覺得到速度 */
  private lanterns() {
    const random = seeded(42);
    const n = 90;
    const g = new THREE.InstancedBufferGeometry();
    const box = new THREE.BoxGeometry(1.5, 1.9, 1.5).translate(0, 1.1, 0);
    g.setAttribute('position', box.getAttribute('position'));
    g.setIndex(box.getIndex());
    const at: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = random() * Math.PI * 2;
      const r = 90 + Math.sqrt(random()) * 420;
      at.push(Math.cos(a) * r, random() * 6.28, Math.sin(a) * r, random());
    }
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
    g.instanceCount = n;
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: `attribute vec4 aAt; varying float vY; varying float vMix; uniform float uTime;
          void main(){ vY = position.y; vMix = aAt.w; float a = aAt.y + uTime * .08; float c = cos(a), s = sin(a);
          vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
          p.y += sin(uTime * .9 + aAt.y * 3.) * .12;
          p.xz += aAt.xz + vec2(sin(uTime * .05 + aAt.y), cos(uTime * .04 + aAt.y)) * 4.;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
        fragmentShader: `varying float vY; varying float vMix;
          void main(){ vec3 c = mix(vec3(1., .42, .14), vec3(1., .68, .3), vMix); float g = mix(1.5, .5, smoothstep(.2, 2., vY)); gl_FragColor = vec4(c * g * 1.1, 1.); }`,
      }),
    );
    m.frustumCulled = false;
    return m;
  }

  private lake(size: number) {
    const water = new Reflector(new THREE.PlaneGeometry(6000, 6000), {
      textureWidth: size,
      textureHeight: size,
      multisample: 0,
      clipBias: 0.001,
      shader: {
        name: 'Lake',
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          uTime: { value: 0 },
          uHorizon: { value: HORIZON },
        },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vPos;
          void main(){ vUv = textureMatrix * vec4(position,1.); vec4 w = modelMatrix * vec4(position,1.); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `
          uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 uHorizon, color; varying vec4 vUv; varying vec3 vPos;
          vec2 wave(vec2 p, float t){
            vec2 n = vec2(0.);
            n += vec2(cos(p.x * .11 + p.y * .05 + t * .9), sin(p.y * .13 - p.x * .03 + t * .8)) * .5;
            n += vec2(cos(p.x * .37 - p.y * .21 + t * 1.6), sin(p.y * .41 + p.x * .17 - t * 1.4)) * .3;
            n += vec2(cos(p.x * 1.3 + p.y * .9 - t * 2.4), sin(p.y * 1.5 - p.x * .7 + t * 2.1)) * .16;
            return n;
          }
          void main(){
            vec3 v = cameraPosition - vPos; float dist = length(v); v /= dist;
            vec2 n = wave(vPos.xz, uTime) * (1. / (1. + dist * .003));
            vec2 uv = vUv.xy / vUv.w;
            // 垂直方向拉長取樣，讓倒影像真正的水面一樣往鏡頭拖曳
            vec3 c = vec3(0.); float total = 0.;
            for (int i = -2; i <= 2; i++) {
              float k = float(i); float w = 1. - abs(k) * .3;
              c += texture2D(tDiffuse, uv + n * vec2(.012, .03) + vec2(n.y * .004 * k, k * .013)).rgb * w; total += w;
            }
            c /= total;
            float fresnel = .32 + .6 * pow(1. - max(v.y, 0.), 4.);
            vec3 deep = vec3(.008, .018, .05);
            c = deep + c * fresnel;
            c = mix(c, uHorizon * .5, smoothstep(600., 2200., dist) * .6);
            gl_FragColor = vec4(c, 1.);
          }`,
      },
    });
    water.rotation.x = -Math.PI / 2;
    return water;
  }

  /** 倒影解析度是最貴的一項，低階裝置會先降這個 */
  setReflection(size: number) {
    this.water.getRenderTarget().setSize(size, size);
  }

  /** 換成另一座城市，null 是只有遠山的湖邊。舊的背景先沉下去，新的再升起來 */
  show(scenery: Scenery | null) {
    this.next = scenery;
  }

  private swap(scenery: Scenery | null) {
    this.object.remove(this.backdrop);
    if (this.backdrop !== this.lakeHills) this.backdrop.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
    if (scenery) {
      const group = new THREE.Group();
      const mesh = new THREE.Mesh(scenery.mesh, this.city);
      const lamps = new THREE.Points(scenery.lamps, this.lamp);
      mesh.frustumCulled = lamps.frustumCulled = false;
      group.add(mesh, lamps);
      this.backdrop = group;
    } else this.backdrop = this.lakeHills;
    this.object.add(this.backdrop);
    this.horizon = scenery?.sky?.horizon === undefined ? HORIZON : new THREE.Color(scenery.sky.horizon);
    this.zenith = scenery?.sky?.zenith === undefined ? ZENITH : new THREE.Color(scenery.sky.zenith);
  }

  private change(dt: number) {
    if (this.next !== undefined) {
      this.rise = Math.max(0, this.rise - dt / 0.5);
      if (!this.rise) {
        this.swap(this.next);
        this.next = undefined;
      }
    } else this.rise = Math.min(1, this.rise + dt / 1.6);
    this.uniforms.uRise.value = 1 - (1 - this.rise) ** 3;
    const k = 1 - Math.exp(-dt * 2.5);
    this.uniforms.uHorizon.value.lerp(this.horizon, k);
    this.uniforms.uZenith.value.lerp(this.zenith, k);
  }

  /** pixels 是畫面的實際像素高度，用來決定燈光點的大小 */
  update(time: number, dt: number, pixels: number, flashes: Flash[]) {
    this.change(dt);
    this.uniforms.uTime.value = time;
    this.uniforms.uPixels.value = pixels;
    const water = (this.water.material as THREE.ShaderMaterial).uniforms;
    water.uTime!.value = time;
    water.uHorizon!.value = this.uniforms.uHorizon.value;
    flashes.forEach((f, i) => {
      this.uniforms.uFlashPos.value[i]!.copy(f.position);
      this.uniforms.uFlashColor.value[i]!.set(f.color.r, f.color.g, f.color.b);
    });
  }
}
