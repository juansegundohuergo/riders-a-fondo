/* Fase 3: posproceso en una sola pasada final (más una cadena chica para brillos y rayos).
   Los sprites escriben alfa 0 en la imagen: eso los protege de ACES, blur y rayos, así nunca pierden color ni lectura. */
import * as T from '../lib/three.js';
/* valores por pista: exposición, ACES, contraste, saturación, temperatura, brillo, rayos, mojado, reflejo, viñeta */
export const GRADO = {
  palermo: { exp: 1.1, aces: .55, con: 1.05, sat: 1.12, temp: .05, tinte: 0, bloom: .3, umbral: 1.05, rayos: .16, mojado: .16, reflejo: .5, vin: .16 },
  chapa: { exp: 1.02, aces: .45, con: 1.07, sat: 1.2, temp: .035, tinte: 0, bloom: .34, umbral: 1.08, rayos: .2, mojado: .62, reflejo: .7, vin: .14 },
  cala: { exp: .84, aces: .6, con: 1.08, sat: 1.12, temp: -.04, tinte: 0, bloom: .26, umbral: 1.25, rayos: .16, mojado: .9, reflejo: .8, vin: .16 },
  miami: { exp: 1.16, aces: .5, con: 1.1, sat: 1.0, temp: -.015, tinte: .02, bloom: .6, umbral: .9, rayos: .28, mojado: .68, reflejo: .8, vin: .24 },
  brasil: { exp: 1.14, aces: .45, con: 1.03, sat: .98, temp: -.02, tinte: 0, bloom: .42, umbral: 1.1, rayos: .42, mojado: .45, reflejo: .6, vin: .2 },
};
export const AJ = { blur: 1, micro: 1, relieve: 1, sss: 1, entorno: 1 };
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', P = (f, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms: u, depthTest: false, depthWrite: false }), v = x => ({ value: x });
export class Pos {
  constructor(r) {
    this.r = r; this.es = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.es.add(this.q);
    this.mB = P('uniform sampler2D t;uniform vec2 px;uniform float um;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*px;vec4 k=texture2D(t,u+o);float l=max(k.r,max(k.g,k.b));c+=min(k.rgb*smoothstep(um,um+.6,l)*k.a,vec3(4.));}gl_FragColor=vec4(c*.25,1.);}', { t: v(null), px: v(new T.Vector2()), um: v(1) });
    this.mD = P('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.204;c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.304;c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.094;gl_FragColor=vec4(c,1.);}', { t: v(null), d: v(new T.Vector2()) });
    this.mR = P('uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-u)*.055;vec2 q=u;vec3 c=vec3(0.);float w=1.;for(int i=0;i<16;i++){c+=texture2D(t,q).rgb*w;w*=.93;q+=d;}gl_FragColor=vec4(c*.09,1.);}', { t: v(null), s: v(new T.Vector2()) });
    this.mF = P(`uniform sampler2D t,b,g;uniform float exp0,aces,con,sat,temp,tinte,bloom,rayos,vin,vel,giro,asp;uniform vec2 cen;
vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 aS(vec3 q){return mix(1.055*pow(max(q,0.),vec3(1./2.4))-.055,q*12.92,step(q,vec3(.0031308)));}
void main(){vec4 k=texture2D(t,u);vec2 d=u-cen;float m=smoothstep(.3,.95,length(d*vec2(min(asp,1.8),1.)));
if(k.a>.5&&(vel+abs(giro))*m>.002){vec2 s=(d*vel+vec2(giro,0.))*m;vec3 c=k.rgb;float w=1.,jt=fract(sin(dot(gl_FragCoord.xy,vec2(41.3,289.1)))*4375.5);for(int i=0;i<6;i++){vec4 q=texture2D(t,u-s*(float(i)+jt)*.167);float z=step(.5,q.a);c+=q.rgb*z;w+=z;}k.rgb=c/w;}
vec3 c=k.rgb*exp0;float libre=smoothstep(.02,.2,u.y-.32);c+=texture2D(b,u).rgb*bloom*mix(.35,1.,k.a);c+=texture2D(g,u).rgb*rayos*mix(.25,1.,libre)*k.a;
vec3 a=ac(c*.82);float l0=dot(c,vec3(.2126,.7152,.0722));c=mix(c/(1.+max(0.,max(c.r,max(c.g,c.b))-.92)),a,aces*k.a);
c*=vec3(1.+temp,1.+tinte*-.5,1.-temp);c=aS(max(c,0.));float l=dot(c,vec3(.3,.59,.11));float s2=mix(1.04,sat,k.a),c2=mix(1.02,con,k.a);c=mix(vec3(l),c,s2);c=(c-.5)*c2+.5;
c*=1.-vin*smoothstep(.42,1.02,length(d))*k.a;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: v(null), b: v(null), g: v(null), exp0: v(1), aces: v(.5), con: v(1), sat: v(1), temp: v(0), tinte: v(0), bloom: v(0), rayos: v(0), vin: v(0), vel: v(0), giro: v(0), asp: v(1), cen: v(new T.Vector2(.5, .42)) });
    this.neg = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.neg.needsUpdate = true; this.a = null;
  }
  tam(w, h, ms) { if (this.a && this.w === w && this.h === h && this.ms === ms) return; this.w = w; this.h = h; this.ms = ms; for (const k of ['a', 'b1', 'b2', 'g']) this[k] && this[k].dispose(); this.a = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: ms, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); const c = Math.max(1, Math.round(h / 180)), o = { type: T.HalfFloatType, depthBuffer: false }; this.bw = Math.ceil(w / c / 1.5); this.bh = Math.ceil(h / c / 1.5); for (const k of ['b1', 'b2', 'g']) this[k] = new T.WebGLRenderTarget(this.bw, this.bh, o); }
  pasa(m, d) { this.q.material = m; this.r.setRenderTarget(d); this.r.render(this.es, this.cam); }
  /* o: {g: GRADO, sol: vec3 dirección, vel, giro, rayos: bool, corre: [x,y]} */
  dibuja(es, cam, o) {
    const r = this.r, g = o.g; r.setRenderTarget(this.a); r.clear(); r.render(es, cam); const uF = this.mF.uniforms; this.mB.uniforms.t.value = this.a.texture; this.mB.uniforms.px.value.set(.75 / this.bw, .75 / this.bh); this.mB.uniforms.um.value = g.umbral; this.pasa(this.mB, this.b1);
    let ra = 0; if (o.rayos && g.rayos > 0) { const p = this.p || (this.p = new T.Vector3()); p.copy(o.sol).multiplyScalar(500).add(cam.position).project(cam); const f = cam.getWorldDirection(this.d || (this.d = new T.Vector3())).dot(o.sol); if (f > .15) { ra = Math.min(1, (f - .15) * 2) * Math.max(0, 1 - Math.max(0, Math.max(Math.abs(p.x), Math.abs(p.y)) - .9) * 1.4); if (ra > .01) { this.mR.uniforms.t.value = this.b1.texture; this.mR.uniforms.s.value.set(p.x * .5 + .5, p.y * .5 + .5); this.pasa(this.mR, this.g); } } }
    for (let i = 0; i < 2; i++) { const e = 1 + i * 1.6; this.mD.uniforms.t.value = this.b1.texture; this.mD.uniforms.d.value.set(e / this.bw, 0); this.pasa(this.mD, this.b2); this.mD.uniforms.t.value = this.b2.texture; this.mD.uniforms.d.value.set(0, e / this.bh); this.pasa(this.mD, this.b1); }
    uF.t.value = this.a.texture; uF.b.value = this.b1.texture; uF.g.value = ra > .01 ? this.g.texture : this.neg; uF.rayos.value = g.rayos * ra; uF.exp0.value = g.exp; for (const k of ['aces', 'con', 'sat', 'temp', 'tinte', 'bloom', 'vin']) uF[k].value = g[k]; uF.vel.value = (o.vel || 0) * AJ.blur; uF.giro.value = (o.giro || 0) * AJ.blur; uF.asp.value = this.w / this.h; this.pasa(this.mF, null);
  }
}
/* reflejo plano: la escena vista desde abajo del piso, a media resolución */
export class Espejo {
  constructor(r) { this.r = r; this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); this.cam = new T.PerspectiveCamera(); this.pl = new T.Plane(); this.cp = new T.Vector4(); this.q = new T.Vector4(); }
  tam(w, h) { this.rt.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1)); }
  dibuja(es, cam, y, U, vacia) {
    const c = this.cam, p = cam.position; if (p.y <= y + .05) return; const mira = cam.getWorldDirection(new T.Vector3()).add(p); c.position.set(p.x, 2 * y - p.y, p.z); mira.y = 2 * y - mira.y; const up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); up.y = -up.y; c.up.copy(up); c.lookAt(mira); c.near = cam.near; c.far = 420; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    U.mRef.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    /* recorte oblicuo: nada que esté debajo del piso entra al reflejo */ this.pl.set(new T.Vector3(0, 1, 0), -(y - .12)).applyMatrix4(c.matrixWorldInverse); const k = this.cp.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), m = c.projectionMatrix, e = m.elements, q = this.q; q.x = (Math.sign(k.x) + e[8]) / e[0]; q.y = (Math.sign(k.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; c.projectionMatrixInverse.copy(m).invert();
    U.tRef.value = vacia; const a = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(es, c); this.r.setRenderTarget(a); U.tRef.value = this.rt.texture;
  }
}
