/* Sprites en vivo: cada kart se dibuja en una celda chiquita desde el ángulo exacto de la cámara y se pega en el
   mundo como un cartelito pixelado con contorno. No hay cuadros ni saltos de ángulo: el sprite es continuo.
   Además arma la silueta vista desde el sol para una sombra suave que se abre con la distancia. */
import * as T from '../lib/three.js';
import { luzSprite } from './corredores.js';
const MAX = 288, COLS = 4, FILAS = 4, SM = 96;
const frag = `uniform sampler2D a;uniform vec4 celda;uniform vec2 px;uniform float al,bri,prot;uniform vec3 tin;varying vec2 u;
#include <fog_pars_fragment>
vec3 dS(vec3 q){return mix(pow((q+.055)/1.055,vec3(2.4)),q/12.92,step(q,vec3(.04045)));}
void main(){vec2 n=celda.zw/px;vec2 q=(floor(u*n)+.5)/n;vec2 b=celda.xy+q*celda.zw;vec4 c=texture2D(a,b);
float g=n.x>120.?2.:1.;vec4 l=texture2D(a,b-vec2(px.x,0.)),r=texture2D(a,b+vec2(px.x,0.)),d=texture2D(a,b-vec2(0.,px.y)),t=texture2D(a,b+vec2(0.,px.y));float m=max(max(l.a,r.a),max(d.a,t.a)),m2=m;if(g>1.){m2=max(m2,max(max(texture2D(a,b-vec2(px.x*2.,0.)).a,texture2D(a,b+vec2(px.x*2.,0.)).a),max(texture2D(a,b-vec2(0.,px.y*2.)).a,texture2D(a,b+vec2(0.,px.y*2.)).a)));m2=max(m2,max(max(texture2D(a,b+px).a,texture2D(a,b-px).a),max(texture2D(a,b+px*vec2(1.,-1.)).a,texture2D(a,b+px*vec2(-1.,1.)).a)));}
vec2 bo=step(vec2(2.5)/n,q)*step(q,1.-vec2(2.5)/n);if(bo.x*bo.y<.5)discard;
vec3 k;if(c.a<.05){if(m2<.05||n.x<24.)discard;k=vec3(.055,.045,.05);}else{k=c.rgb;if(m-c.a>.026&&n.x>30.)k=mix(k*.22,k,n.x>54.?0.:.5);k=mix(k,k*tin*1.35+tin*.12,bri);}
gl_FragColor=vec4(dS(k),al);
#include <fog_fragment>
#include <colorspace_fragment>
}`;
const vert = `varying vec2 u;
#include <fog_pars_vertex>
void main(){u=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const fragS = `uniform sampler2D a;uniform vec4 celda;uniform mat4 lm;uniform float al,suelo;uniform vec3 cen;varying vec3 w;
void main(){vec4 p=lm*vec4(w,1.);vec2 q=p.xy*.5+.5;float d=length(w.xz-cen.xz);float r=.012+.03*smoothstep(.6,3.2,d)+suelo*.02;float s=0.;
for(int i=0;i<9;i++){vec2 o=vec2(float(i-(i/3)*3)-1.,float(i/3)-1.)*r;vec2 e=q+o;if(e.x>.02&&e.x<.98&&e.y>.02&&e.y<.98)s+=step(.05,texture2D(a,celda.xy+e*celda.zw).a);}
s/=9.;if(s<.02)discard;gl_FragColor=vec4(.03,.025,.09,s*al*(1.-smoothstep(1.6,4.4,d)*.5));}`;
export class Sprites {
  constructor(r) {
    this.r = r; const o = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }; this.rt = new T.WebGLRenderTarget(MAX * COLS, MAX * FILAS, o); this.rs = new T.WebGLRenderTarget(SM * COLS, SM * FILAS, o); this.esc = new T.Scene(); this.cam = new T.PerspectiveCamera(20, 1, .1, 400); this.co = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); this.l = []; this.geo = new T.PlaneGeometry(2, 2); this.gs = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.libre = Array.from({ length: COLS * FILAS }, (_, i) => i); this.sombras = true;
  }
  /* obj: grupo 3D; c: altura del centro; rad: medio lado del cuadro */
  suma(obj, c, rad, padre) {
    const i = this.libre.shift(); const m = new T.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, fog: true, transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, uniforms: { fogColor: { value: new T.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 }, a: { value: this.rt.texture }, celda: { value: new T.Vector4() }, px: { value: new T.Vector2(1 / (MAX * COLS), 1 / (MAX * FILAS)) }, al: { value: 1 }, bri: { value: 0 }, tin: { value: new T.Color('#ffffff') } } });
    const q = new T.Mesh(this.geo, m); q.frustumCulled = false; q.renderOrder = 2; const ms = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'varying vec3 w;void main(){vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}', fragmentShader: fragS, uniforms: { a: { value: this.rs.texture }, celda: { value: new T.Vector4(i % COLS / COLS, (i / COLS | 0) / FILAS, 1 / COLS, 1 / FILAS) }, lm: { value: new T.Matrix4() }, al: { value: .5 }, suelo: { value: 0 }, cen: { value: new T.Vector3() } } }), so = new T.Mesh(this.gs, ms); so.frustumCulled = false; so.renderOrder = 1; so.visible = false;
    const s = { obj, c, rad, i, q, m, so, ms, pos: new T.Vector3(), ry: 0, rx: 0, rz: 0, ve: true, esc: 1, n: 0, piso: null, px: 0, pz: 0 }; obj.visible = false; this.esc.add(obj); padre.add(q, so); this.l.push(s); return s;
  }
  saca(s) { this.esc.remove(s.obj); for (const q of [s.q, s.so]) q.parent && q.parent.remove(q); s.m.dispose(); s.ms.dispose(); this.l.splice(this.l.indexOf(s), 1); this.libre.push(s.i); }
  vacia() { for (const s of this.l.slice()) this.saca(s); }
  /* alto: píxeles de alto de la pantalla interna */
  dibuja(cam, alto) {
    const r = this.r, C = this.C || (this.C = new T.Vector3()), D = this.D || (this.D = new T.Vector3()), f = this.f || (this.f = new T.Vector3()); cam.getWorldDirection(f); const k = alto / (2 * Math.tan(cam.fov * Math.PI / 360)); const rt0 = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(this.kc || (this.kc = new T.Color())), ca = r.getClearAlpha(); r.setClearColor(0, 0); r.autoClear = false; for (const rt of this.sombras ? [this.rt, this.rs] : [this.rt]) { rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); r.setRenderTarget(rt); r.clear(); } const L = luzSprite.dir.value;
    for (const s of this.l) {
      const R = s.rad * s.esc; s.obj.rotation.set(s.rx, s.ry, s.rz, 'YXZ'); C.set(0, s.c * s.esc, 0).applyQuaternion(s.obj.quaternion).add(s.pos); D.copy(cam.position).sub(C); const d = D.length(), z = -D.dot(f); s.q.visible = s.ve && z > .5 && d < 260; const hs = this.sombras && s.ve && s.piso !== null && s.m.uniforms.al.value > .3 && d < 48 && z > -4; s.so.visible = hs; if (!s.q.visible && !hs) continue; D.divideScalar(d); s.obj.position.copy(s.pos); s.obj.rotation.set(s.rx, s.ry, s.rz, 'YXZ'); s.obj.scale.setScalar(s.esc); s.obj.visible = true;
      if (hs) { /* silueta desde el sol */ const cx = s.i % COLS * SM, cy = (s.i / COLS | 0) * SM, q = this.co, A = R * 1.25; q.left = q.bottom = -A; q.right = q.top = A; q.position.copy(C).addScaledVector(L, 25); q.up.set(0, 1, .01); q.lookAt(C); q.layers.mask = 5; q.updateProjectionMatrix(); q.updateMatrixWorld(); this.rs.viewport.set(cx, cy, SM, SM); this.rs.scissor.set(cx, cy, SM, SM); this.rs.scissorTest = true; r.setRenderTarget(this.rs); r.render(this.esc, q); const U = s.ms.uniforms; U.lm.value.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse); const h = s.pos.y - s.piso; U.cen.value.set(s.pos.x, s.piso, s.pos.z); U.suelo.value = Math.min(3, Math.max(0, h)); U.al.value = .56 * s.m.uniforms.al.value; const lar = Math.min(4, (R * 1.3 + h) * Math.hypot(L.x, L.z) / Math.max(.3, L.y)); s.so.position.set(s.pos.x - L.x / Math.hypot(L.x, L.z) * lar * .5, s.piso + .055, s.pos.z - L.z / Math.hypot(L.x, L.z) * lar * .5); s.so.rotation.set(s.px, s.ph || 0, s.pz, 'YXZ'); s.so.position.y += 0; s.so.scale.setScalar(R * 1.3 + lar * .75); }
      if (s.q.visible) {
        const n = Math.min(MAX - 2, Math.max(10, Math.round(2 * R * k / d / (s.gordo || 1)))) & ~1; const cx = s.i % COLS * MAX, cy = (s.i / COLS | 0) * MAX; const cm = this.cam; cm.position.copy(D).multiplyScalar(d).add(C); cm.up.set(0, 1, 0).applyQuaternion(cam.quaternion); cm.lookAt(C); cm.fov = 2 * Math.atan(R / d) * 180 / Math.PI; cm.near = Math.max(.1, d - R * 2); cm.far = d + R * 2; cm.updateProjectionMatrix(); luzSprite.cerca.value = d - R; luzSprite.rango.value = 2 * R;
        cm.layers.mask = n > (this.umbral || 116) ? 3 : 5; this.rt.viewport.set(cx, cy, n, n); this.rt.scissor.set(cx, cy, n, n); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.render(this.esc, cm); const W = MAX * COLS, H = MAX * FILAS; s.m.uniforms.celda.value.set(cx / W, cy / H, n / W, n / H);
        /* se acerca a la cámara para no hundirse en el piso, sin cambiar de tamaño aparente */ const ad = Math.min(d * .5, R * .72), e = (d - ad) / d; s.q.position.copy(C).addScaledVector(D, ad); s.q.quaternion.copy(cm.quaternion); s.q.scale.setScalar(R * e);
      } s.obj.visible = false;
    }
    this.rt.scissorTest = this.rs.scissorTest = false; r.setRenderTarget(rt0); r.autoClear = ac; r.setClearColor(cc, ca);
  }
}
