/* Fase 1 y 2: materiales físicos con micro-variación, relieve, rugosidad, zonas mojadas, reflejo plano y translucidez.
   Baja usa Lambert (lo más barato); Media y Alta usan MeshStandard con estos agregados. */
import * as T from '../lib/three.js';
import { ruido } from './trazado_ruido.js';
export const CAL = { n: 1 };                         // 0 Baja, 1 Media, 2 Alta
const neg = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); neg.needsUpdate = true;
/* textura de ruido repetible: R grano fino, G manchas grandes, B vetas */
const texR = (() => { const n = 128, d = new Uint8Array(n * n * 4), f = (x, y, p, s) => { let v = 0, a = .55, k = p; for (let o = 0; o < 4; o++) { const X = x / n * k, Y = y / n * k, m = (u, w) => ruido(u + s, w + s), i = Math.floor(X), j = Math.floor(Y); const fx = X - i, fy = Y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h = (a1, b1) => m((a1 % k + k) % k + .0, (b1 % k + k) % k + .0); v += a * ((h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sy) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sy); a *= .5; k *= 2; } return v; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 128 + 127 * f(x, y, 16, 3); d[i + 1] = 128 + 127 * f(x, y, 4, 41) * 1.25; d[i + 2] = 128 + 127 * f(x, y * 6 % n, 8, 77); d[i + 3] = 255; } const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
export const U = { ruidoT: { value: texR }, micro: { value: 1 }, relieve: { value: 1 }, mojado: { value: 0 }, tRef: { value: neg }, mRef: { value: new T.Matrix4() }, reflejo: { value: 0 }, solD: { value: new T.Vector3(0, 1, 0) }, solC: { value: new T.Color(1, 1, 1) }, sss: { value: 1 }, reloj: { value: 0 } };
export const vacia = neg;
/* mapa de normales y de rugosidad a partir de un lienzo (lo oscuro queda hundido y lo claro más pulido) */
export function relieveDe(cv, o = {}) {
  const w = cv.width, h = cv.height, s = cv.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h), f = o.f ?? 2.2, inv = o.inv ? -1 : 1; for (let i = 0; i < L.length; i++) L[i] = (s[i * 4] * .3 + s[i * 4 + 1] * .59 + s[i * 4 + 2] * .11) / 255 * inv; const at = (x, y) => L[((y + h) % h) * w + (x + w) % w];
  const N = new Uint8Array(w * h * 4), R = new Uint8Array(w * h * 4), r0 = o.r0 ?? .72, r1 = o.r1 ?? .95; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * f, dy = (at(x, y + 1) - at(x, y - 1)) * f, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; N[i] = 127.5 + 127.5 * dx / l; N[i + 1] = 127.5 + 127.5 * dy / l; N[i + 2] = 127.5 + 127.5 / l; N[i + 3] = 255; const v = Math.abs(L[y * w + x]), q = r1 + (r0 - r1) * v; R[i] = 255; R[i + 1] = q * 255; R[i + 2] = 0; R[i + 3] = 255; }
  const mk = d => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer), w, h), 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }; return { normal: mk(N), rug: mk(R) };
}
/* o: {map, color, vertexColors, side, rug, metal, relieve:{f,r0,r1}, micro:[grande, fino], agua:0..1, hoja, env, ...} */
export function mat(o = {}) {
  const { rug = .85, metal = 0, relieve, micro = [.16, .1], agua = 0, hoja = 0, env = 1, ...b } = o; if (CAL.n === 0) { const m = new T.MeshLambertMaterial(b); m.userData.o = o; return m; }
  const m = new T.MeshStandardMaterial({ ...b, roughness: rug, metalness: metal, envMapIntensity: env }); m.userData.o = o;
  if (relieve && b.map && b.map.image && b.map.image.getContext) { const r = relieveDe(b.map.image, relieve); m.normalMap = r.normal; m.normalMap.repeat = b.map.repeat; m.normalScale.setScalar(relieve.k ?? 1); m.roughnessMap = r.rug; m.roughness = 1; }
  const clave = 'r' + [micro, agua > 0, hoja > 0, CAL.n === 2]; m.customProgramCacheKey = () => clave; const uA = { value: agua };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uAgua: uA }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;uniform sampler2D ruidoT;uniform float micro,mojado,uAgua,sss,reflejo,reloj;uniform vec3 solD,solC;uniform sampler2D tRef;uniform mat4 mRef;float agu=0.;vec4 nA,nB;`);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 nW=inverseTransformDirection(normalize(vNormal),viewMatrix);vec3 aN=abs(nW);vec2 pW=aN.y>.55?vW.xz:(aN.x>aN.z?vW.zy:vW.xy);nA=texture2D(ruidoT,pW*.021);nB=texture2D(ruidoT,pW*.23);
diffuseColor.rgb*=1.+micro*((nA.g-.5)*${micro[0].toFixed(3)}*2.+(nB.r-.5)*${micro[1].toFixed(3)}*2.);
${agua > 0 ? 'agu=clamp(uAgua*mojado,0.,1.)*smoothstep(.56-.42*uAgua*mojado,.70-.42*uAgua*mojado,nA.g*.75+nB.g*.25)*smoothstep(.8,.95,nW.y);diffuseColor.rgb*=mix(1.,.62,agu);' : ''}`);
    f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+(nB.r-.5)*.3*micro-(nA.g-.5)*.2*micro,.05,1.);${agua > 0 ? 'roughnessFactor=mix(roughnessFactor,.07,agu);' : ''}`);
    if (agua > 0) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),agu*.88));');
    let fin = ''; if (hoja > 0) fin += `{vec3 V=normalize(vW-cameraPosition);float c=pow(max(dot(V,solD),0.),3.);float w=max(0.,.45-dot(nW,solD)*.55);outgoingLight+=diffuseColor.rgb*solC*(c*1.25+w*.16)*sss*${hoja.toFixed(2)};}`;
    if (agua > 0 && CAL.n === 2) fin += `{vec4 q=mRef*vec4(vW,1.);vec3 nn=inverseTransformDirection(normal,viewMatrix);vec2 u2=q.xy/q.w+nn.xz*.05;vec3 V=normalize(cameraPosition-vW);float fr=.1+.9*pow(1.-max(dot(V,nW),0.),3.);outgoingLight=mix(outgoingLight,texture2D(tRef,u2).rgb,agu*fr*reflejo);}`;
    if (fin) f = f.replace('#include <opaque_fragment>', fin + '\n#include <opaque_fragment>'); s.fragmentShader = f;
  };
  return m;
}
