import * as THREE from 'three';
import { seeded } from './shapes';

/** 只有主鏡頭看得到的圖層：倒影不必再畫一次雨 */
export const NEAR_LAYER = 1;
const DROPS = 5000;
const FLAKES = 6000;

/** 位置只由時間決定，並在鏡頭四周循環，所以飛到哪裡都在下雨，CPU 不用做事 */
const WRAP = `
  uniform float uTime, uRain, uSnow; uniform vec2 uWind, uDrift; uniform vec3 uFlashPos[4]; uniform vec3 uFlashColor[4];
  attribute vec4 aSeed; varying vec3 vColor;
  vec3 around(vec3 p, vec3 box){ return mod(p - cameraPosition, box) - box * .5 + cameraPosition; }
  vec3 lit(vec3 p){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += uFlashColor[i] * (90. / (90. + distance(p, uFlashPos[i]))); return c; }
`;
const FRAGMENT_LINE = `varying vec3 vColor; void main(){ gl_FragColor = vec4(vColor, 1.); }`;
const FRAGMENT_DOT = `varying vec3 vColor; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vColor * smoothstep(1., .2, d), 1.); }`;

function material(uniforms: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader: WRAP + vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
}

export class Falling {
  readonly object = new THREE.Group();
  private rain: THREE.LineSegments;
  private snow: THREE.Points;

  constructor(private uniforms: Record<string, THREE.IUniform>) {
    const random = seeded(99);
    const seeds = (n: number, ends: number) => {
      const seed: number[] = [];
      const position: number[] = [];
      for (let i = 0; i < n; i++) {
        const s = [random(), random(), random(), random()];
        for (let e = 0; e < ends; e++) {
          seed.push(...s);
          position.push(e, 0, 0);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
      return g;
    };
    this.rain = new THREE.LineSegments(
      seeds(DROPS, 2),
      material(
        uniforms,
        `void main(){
          vec3 v = vec3(uWind.x * .7, -9. - aSeed.w * 3., uWind.y * .7);
          vec3 box = vec3(80., 50., 80.);
          vec3 p = around(aSeed.xyz * box + vec3(uDrift.x * .7, v.y * uTime, uDrift.y * .7), box);
          float d = distance(p, cameraPosition);
          vColor = (vec3(.08, .10, .15) + lit(p) * .18) * smoothstep(1.5, 6., d) * (1. - smoothstep(25., 40., d)) * (.5 + .5 * uRain);
          p -= v * position.x * .04;
          gl_Position = p.y > 0. ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
        }`,
        FRAGMENT_LINE,
      ),
    );
    this.snow = new THREE.Points(
      seeds(FLAKES, 1),
      material(
        uniforms,
        `uniform float uPixels;
        void main(){
          vec3 box = vec3(52., 32., 52.);
          vec3 p = aSeed.xyz * box + vec3(uDrift.x * .5, (-1.1 - aSeed.w * .8) * uTime, uDrift.y * .5) + vec3(sin(uTime * .9 + aSeed.w * 40.), 0., cos(uTime * .7 + aSeed.x * 40.)) * .7;
          p = around(p, box);
          float d = distance(p, cameraPosition);
          vColor = (vec3(.42, .47, .56) + lit(p) * .35) * smoothstep(1., 4., d) * (1. - smoothstep(17., 26., d));
          gl_Position = p.y > 0. ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
          gl_PointSize = clamp((.05 + aSeed.w * .06) * projectionMatrix[1][1] * uPixels * .5 / max(1., d), 1.5, 14.);
        }`,
        FRAGMENT_DOT,
      ),
    );
    for (const o of [this.rain, this.snow]) {
      o.frustumCulled = false;
      o.layers.set(NEAR_LAYER);
      this.object.add(o);
    }
  }

  /** 雨雪越大，畫得越多；沒有時完全不畫 */
  update() {
    const show = (o: THREE.LineSegments | THREE.Points, k: number, n: number) => {
      o.visible = k > 0.02;
      o.geometry.setDrawRange(0, Math.round(n * Math.min(1, k * 1.1)));
    };
    show(this.rain, this.uniforms.uRain!.value as number, DROPS * 2);
    show(this.snow, this.uniforms.uSnow!.value as number, FLAKES);
  }
}
