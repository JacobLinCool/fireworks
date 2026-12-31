import * as THREE from 'three';

/** 城市的夜景材質：建材、打燈、窗戶與煙火的反光都在同一個 shader，整座城市一次畫完 */
export function cityMaterial(shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: shared,
    vertexShader: `
      attribute vec4 aColor, aGlow, aPane, aWin; uniform float uRise;
      varying vec3 vPos, vNormal, vColor, vGlow; varying vec4 vPane, vWin;
      void main(){
        vPos = position; vNormal = normal; vWin = aWin;
        vColor = pow(aColor.rgb, vec3(2.2)); vGlow = pow(aGlow.rgb, vec3(2.2)) * aGlow.a * 4.; vPane = vec4(pow(aPane.rgb, vec3(2.2)), aPane.a * 4.);
        gl_Position = projectionMatrix * viewMatrix * vec4(position.x, position.y * uRise, position.z, 1.);
      }`,
    fragmentShader: `
      uniform vec3 uHorizon; uniform float uDusk, uLit, uMist, uSnow; uniform vec3 uFlashPos[4]; uniform vec3 uFlashColor[4];
      varying vec3 vPos, vNormal, vColor, vGlow; varying vec4 vPane, vWin;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
        // 夜空的微光，側光讓相鄰的面分得開
        vec3 paint = mix(vColor, vec3(.75, .8, .9), uSnow * .7 * smoothstep(.35, .8, n.y));   // 下雪時屋頂積雪
        vec3 c = paint * (1. + uDusk * 2.6) * (vec3(.055, .075, .15) * (.8 + .4 * n.y) + vec3(.05, .06, .1) * max(dot(n, vec3(.5, .4, .76)), 0.));
        for (int i = 0; i < 4; i++) {
          vec3 l = uFlashPos[i] - vPos; float d = length(l);
          c += (paint * .22 + .002) * uFlashColor[i] * (700. / (300. + d)) * (.3 + .7 * max(dot(n, l / d), 0.));
        }
        vec3 light = vGlow * (.35 + .65 * vColor / max(max(vColor.r, max(vColor.g, vColor.b)), .05)) * (.5 + .5 * max(dot(n, normalize(vec3(.55, .25, .8))), -.4));
        if (vWin.x > 0. && abs(n.y) < .6) {
          vec2 uv = vec2(dot(vPos.xz, normalize(vec2(n.z, -n.x))) + 7., vPos.y) / vWin.yz;
          vec2 cell = floor(uv), f = fract(uv), aa = fwidth(uv);
          float h = hash(cell + vWin.w * 7.);
          float share = vWin.x * uLit;
          float on = step(1. - share, h);
          vec2 edge = smoothstep(vec2(.16) - aa, vec2(.16) + aa, f) * (1. - smoothstep(vec2(.8) - aa, vec2(.8) + aa, f));
          // 遠到分不出一扇扇窗時，改用平均亮度，避免閃爍
          float far = smoothstep(.45, 1.1, max(aa.x, aa.y));
          float lit = mix(on * edge.x * edge.y * (.45 + .8 * hash(cell.yx + 3.)), share * .32, far);
          light += vPane.rgb * vPane.a * lit;
        }
        float dist = distance(cameraPosition, vPos);
        float mist = 1. - exp(-dist * (.00022 + uMist)) + .4 * (1. - smoothstep(0., 130., vPos.y)) * smoothstep(1300., 2600., dist);
        c = mix(c, uHorizon * .5, clamp(mist, 0., .85)) + light * (1. - .6 * (1. - exp(-dist * .00022))) * exp(-dist * uMist * .9);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}

export function lampMaterial(shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: shared,
    vertexShader: `
      attribute vec4 aColor; attribute vec2 aSize; uniform float uRise, uTime, uPixels, uMist; varying vec3 vColor;
      void main(){
        vec4 p = viewMatrix * vec4(position.x, position.y * uRise, position.z, 1.);
        gl_Position = projectionMatrix * p;
        float size = aSize.x * 2.4 * projectionMatrix[1][1] * uPixels * .5 / max(1., -p.z);
        gl_PointSize = clamp(size, 2., 60.);
        float blink = aSize.y > 0. ? pow(.5 + .5 * sin(uTime * 2.6 + aSize.y), 6.) : 1.;
        vColor = pow(aColor.rgb, vec3(2.2)) * blink * min(1., .25 + .75 * size / 2.) * (.35 + .65 * exp(-length(p.xyz) * uMist));
      }`,
    fragmentShader: `varying vec3 vColor; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vColor * (exp(-d * d * 5.) * 1.5) * (1. - smoothstep(.8, 1., d)), 1.); }`,
  });
}
