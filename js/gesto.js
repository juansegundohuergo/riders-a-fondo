/* Reacciones: qué siente cada corredor, a quién mira y cómo se le mueven ojos, cejas, boca y brazos.
   La cara se repinta en el shader sobre la malla que ya está, así no hay que bajar ningún modelo de más. */
import * as T from '../lib/three.js';
const C = c => { const n = parseInt(c.slice(1), 16); return new T.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }, lim = (v, a, b) => Math.max(a, Math.min(b, v)), vu = a => Math.atan2(Math.sin(a), Math.cos(a));
/* oj: 0 sin ojos a la vista, 1 ojos, 2 ojos detrás del vidrio, 3 ojos al costado. c: centro del ojo x,y y medio alto. b: alto y escala de la boca. ce: alto de las cejas */
const PJ = {
  juanse: { oj: 0, piel: '#f3b98b', bo: '#452817', iris: '#000000', c: [.13, 1.424, .06], b: [1.196, .95], ce: 1.543, ga: 1 }, agus: { oj: 2, piel: '#efb386', bo: '#62402a', iris: '#4c6b4f', c: [.122, 1.426, .05], b: [1.192, .9], ce: 1.522, ga: 1 },
  benja: { oj: 1, piel: '#eda878', bo: '#eda878', iris: '#2a1810', c: [.12, 1.43, .06], b: [1.198, 1], ce: 1.522 }, nacho: { oj: 1, piel: '#f0b083', bo: '#f0b083', iris: '#23140d', c: [.12, 1.43, .06], b: [1.182, .86], ce: 1.522 },
  alfre: { oj: 1, piel: '#f1ae7d', bo: '#f1ae7d', iris: '#2b3b46', c: [.12, 1.43, .06], b: [1.202, 1.05], ce: 1.522 }, mateo: { oj: 1, piel: '#f2b588', bo: '#f2b588', iris: '#3a6ea3', c: [.12, 1.43, .06], b: [1.196, 1], ce: 1.522 },
  tornillo: { oj: 1, piel: '#2f313b', bo: '#8a5122', iris: '#5a3118', c: [.114, 1.479, .062], b: [1.238, .8], ce: 0, gr: 1.42 }, huanaco: { oj: 3, piel: '#7d7a82', bo: '#efe0cb', iris: '#2a170d', c: [.118, 1.642, .056], b: [1.503, .62], ce: 0 },
};
/* w ancho, s sonrisa, a abre abajo, b abre arriba, d dientes (1 arriba, 2 apretados) · p párpado de arriba, i inclinación, q párpado de abajo, u pupila, g tamaño del ojo · c cejas: alto y giro · r colorado, l pálido · x mareado, n guiño */
export const EXP = {
  normal: { w: 0, s: 0, a: 0, b: 0, d: 0, p: 0, i: 0, q: 0, u: 1, g: 1, c: [0, 0], r: 0, l: 0 },
  susto: { w: .066, s: 0, a: .078, b: .026, d: 0, p: 0, i: 0, q: 0, u: .58, g: 1.3, c: [.05, -.22], r: 0, l: 1 },
  bronca: { w: .118, s: -.034, a: .03, b: .034, d: 2, p: .25, i: 1.1, q: .08, u: .8, g: 1.06, c: [-.036, .62], r: 1, l: 0 },
  risa: { w: .136, s: .04, a: .10, b: 0, d: 1, p: 0, i: 0, q: .62, u: 1, g: 1.08, c: [.028, -.08], r: .15, l: 0 },
  fuerza: { w: .120, s: .012, a: .026, b: .026, d: 2, p: .2, i: .7, q: .2, u: .9, g: 1, c: [-.024, .40], r: .25, l: 0 },
  mareo: { w: .078, s: -.01, a: .045, b: .006, d: 0, p: 0, i: 0, q: 0, u: 1, g: 1.14, c: [.034, -.42], r: 0, l: .8, x: 1 },
  triste: { w: .084, s: -.045, a: .008, b: .006, d: 0, p: .24, i: -.9, q: 0, u: 1.1, g: 1, c: [.012, -.60], r: 0, l: .3 },
  canchero: { w: .130, s: .046, a: .058, b: 0, d: 1, p: 0, i: 0, q: .12, u: 1, g: 1.04, c: [.024, .04], r: 0, l: 0, n: 1 },
};
export const EXPS = Object.keys(EXP);
const VERT = `attribute float mt;attribute vec3 tinta;uniform vec3 piv,oc;uniform vec4 cj;uniform float ab,ojs;varying float q0;varying vec3 n,c,w,o;varying float z;
void main(){n=normalize(mat3(modelMatrix)*normal);c=tinta;q0=mt;vec3 p=position;o=p+piv;float id=floor(mt+.5),ax=abs(o.x);
if(id==6.&&cj.z>1.&&abs(o.y-cj.z)<.072&&o.z>.045&&ax<.235){p.y+=cj.x+cj.y*(ax-.125);p.z+=.012*step(.002,abs(cj.x)+abs(cj.y));}
if(id==5.&&(ojs==1.||ojs==3.)&&abs(o.y-oc.y)<.1&&ax>.03&&o.z<.15){vec3 e=vec3(sign(o.x)*oc.x,oc.y,ojs==3.?.026:.07)-piv;p=e+(p-e)*ab;}
if(cj.w!=0.&&(id==2.||id==5.)&&abs(o.y-oc.y)<.13)p.y+=cj.w;
vec4 a=modelMatrix*vec4(p,1.);w=a.xyz;vec4 v=viewMatrix*a;z=-v.z;gl_Position=projectionMatrix*v;}`;
const FC = `uniform vec3 oc,piel,bor,iris;uniform vec4 bo,bc,oj,om,cj;uniform vec2 ru;uniform float ojs;varying vec3 o;
vec3 pinta(vec3 c,float id){if(o.z<-.12)return c;float ax=abs(o.x);
if(id==1.&&cj.z>1.&&bc.z>.5){float q=(1.-smoothstep(.034,.056,abs(o.y-cj.z)))*(1.-smoothstep(.20,.235,ax))*step(.03,o.z);c=mix(c,piel,q);}
if(id==1.&&bc.w>.5){c=mix(c,vec3(.90,.30,.22),ru.x*.30*smoothstep(1.16,1.36,o.y));c=mix(c,vec3(.80,.87,.95),ru.y*.42*smoothstep(1.34,1.62,o.y));}
if(bc.z>.5&&(id==6.||(id==1.&&bc.w>.5))&&o.z>.02){float x=ax,y=o.y-bc.x,u=clamp(x/bo.x,0.,1.),m=sqrt(1.-u*u),me=bo.y*(u*u-.35),up=me+bo.w*m,lo=me-bo.z*m;
if(id==1.&&x<.165&&y<.052&&y>-.10)c=mix(bor,c,smoothstep(.13,.165,x));float d=max(max(y-up,lo-y),x-bo.x);c=mix(c,vec3(.17,.06,.05),1.-smoothstep(.008,.014,d));
if(d<-.001){vec3 k=vec3(.36,.09,.09);k=mix(k,vec3(.93,.42,.46),smoothstep(.004,-.004,y-lo-(up-lo)*.36));if(bc.y>.5&&bc.y<1.5&&y>up-.026)k=vec3(1.,.985,.95);if(bc.y>1.5){k=vec3(1.,.985,.95);float g=min(abs(y-(up+lo)*.5),abs(fract(x/.036+.5)-.5)*.036);k=mix(vec3(.45,.24,.22),k,smoothstep(.002,.006,g));}c=mix(c,k,smoothstep(.0,-.004,d));}}
if(id==5.&&ojs>0.&&abs(o.y-oc.y)<.1&&ax>.035&&o.z<.17){float s=sign(o.x),x=o.x-s*oc.x,y=o.y-oc.y,xi=s*x,h=oc.z;if(ojs<2.5){vec2 g=vec2(x-oj.z,(y-oj.w)*.93);float r=length(g),ri=ojs==2.?.024:oc.y>1.45?.042:.0295,k=ri*om.x;if(ojs<1.5)c=vec3(1.,.99,.97);else if(r<.052)c=vec3(.91,.945,.915);
c=mix(c,iris,1.-smoothstep(ri-.002,ri+.002,r));c=mix(c,vec3(.04,.027,.02),1.-smoothstep(k*.60-.002,k*.60+.002,r));c=mix(c,vec3(1.),1.-smoothstep(.008,.012,length(g-vec2(.011,.013))));if(ojs<1.5)c=mix(c,vec3(.11,.06,.04),smoothstep(h*.60,h*.68,y+.10*abs(xi)));}
if(om.y>.5){if(ojs<1.5||max(abs(x),abs(y))<.05)c=vec3(1.,.99,.97);float e=abs(abs(x)-abs(y));c=mix(vec3(.12,.07,.05),c,max(smoothstep(.009,.014,e),smoothstep(.042,.047,max(abs(x),abs(y)))));}
float cie=om.z*step(0.,s),p=max(oj.x,0.),q=max(oj.y,cie*.60),eu=h*(1.-2.*p)+om.w*xi*.55*step(.01,p),ed=-h+2.*h*q-5.5*x*x*step(.3,q);bool den=ojs!=2.||max(abs(x)-.066,abs(y)-h)<0.;
if(den&&p>.01){if(y>eu)c=piel*.94;c=mix(vec3(.13,.07,.05),c,smoothstep(.005,.010,abs(y-eu)));}if(den&&q>.03){if(y<ed)c=piel;c=mix(vec3(.13,.07,.05),c,smoothstep(.006,.011,abs(y-ed)));}}
return c;}
`;
const memo = {};
/* material de la cabeza: el mismo dibujo que el resto más la cara. base: material común de los corredores */
export function matCara(id, base, piv) {
  if (memo[id]) return memo[id].m; const p = PJ[id]; if (!p) return base; const v = (...a) => ({ value: a.length === 2 ? new T.Vector2(...a) : a.length === 3 ? new T.Vector3(...a) : new T.Vector4(...a) }), u = { piv: v(...piv), oc: v(...p.c), cj: v(0, 0, p.ce, 0), ab: { value: 1 }, ojs: { value: p.oj }, piel: { value: C(p.piel) }, bor: { value: C(p.bo) }, iris: { value: C(p.iris) }, bo: v(.1, 0, 0, 0), bc: v(p.b[0], 0, 0, 0), oj: v(0, 0, 0, 0), om: v(1, 0, 0, 0), ru: v(0, 0) };
  const m = new T.ShaderMaterial({ uniforms: { ...base.uniforms, ...u }, vertexShader: VERT, fragmentShader: base.fragmentShader.replace('varying vec3 n,c,w;varying float z,q0;', 'varying vec3 n,c,w;varying float z,q0;' + FC).replace('vec3 k=c*', 'vec3 k=pinta(c,id)*') });
  memo[id] = { m, u, p, e: { ...EXP.normal, c: [0, 0] }, gx: 0, gy: 0 }; return m;
}
/* pone la expresión; con dt chico se va mezclando */
export function ponCara(id, ex, dt = 1, gx = 0, gy = 0, par = 0) {
  const M = memo[id]; if (!M) return; const e = M.e, o = EXP[ex] || EXP.normal, f = 1 - Math.exp(-dt * 17), U = M.u, k = M.p.b[1]; for (const q of ['w', 's', 'a', 'b', 'p', 'i', 'q', 'u', 'g', 'r', 'l']) e[q] += (o[q] - e[q]) * f; for (const q of [0, 1]) e.c[q] += (o.c[q] - e.c[q]) * f; M.gx += (gx - M.gx) * f; M.gy += (gy - M.gy) * f;
  const hay = o.w > 0; U.bo.value.set(Math.max(.02, e.w * k), e.s * k, e.a * k, e.b * k); U.bc.value.set(M.p.b[0], o.d, hay ? 1 : 0, M.p.ce ? 1 : 0); U.oj.value.set(o.q > .3 ? 0 : Math.max(e.p, par), e.q, M.gx * .022, M.gy * .018); U.om.value.set(e.u, o.x || 0, o.n || 0, e.i); U.cj.value.set(e.c[0], e.c[1], M.p.ce, M.p.ga && ex === 'susto' ? .028 : 0); U.ab.value = e.g; U.ru.value.set(e.r, e.l);
}

/* —— ánimo de cada kart —— */
export const nuevoAnimo = () => ({ e: 'normal', t: 9, dur: 0, pri: 0, de: -1, par: 2 + Math.random() * 3, mira: 2 + Math.random() * 4, mt: 0, mo: -1, pu: 0, cd: 0, yaw: 0, tor: 0, cx: 0, pit: 0, reb: 0, bd: 0, bi: 0, ex: 'normal', ico: '' });
export function siente(N, e, dur, de = -1, pri = 1, ico = '') { if (!N || (N.t < N.dur && N.pri > pri)) return false; Object.assign(N, { e, dur, de, pri, t: 0 }); if (ico) { N.ico = ico; N.it = 0; } return true; }
/* cada cuadro: decide y deja en N los ángulos del cuerpo. ry: hacia dónde apunta el sprite */
export function animo(N, K, k, C, dt, ry, yo, o = {}) {
  N.t += dt; N.cd -= dt; N.it = (N.it ?? 9) + dt; const act = N.t < N.dur, lejos = o.d > 70; let ex = act ? N.e : 'normal', yaw = 0, tor = 0, cx = 0, pit = 0, reb = 0, bd = 0, bi = 0, gx = 0, gy = 0; const s = N.t, on = act ? Math.min(1, s * 9, (N.dur - s) * 6) : 0;
  const hacia = (i, max = 2.35) => { const q = C && C.K[i]; if (!q || q === k) return 0; return lim(vu(Math.atan2(q.x - k.x, q.z - k.z) - ry), -max, max); };
  /* sin nada especial: parpadea, mira de reojo al que tiene al lado y aprieta los dientes con el turbo */
  if (!act) { if (k.trompo > .05 && !k.ahogo) { ex = 'mareo'; bd = bi = .55 + Math.sin(s * 21) * .35; } else if (k.fin) { ex = k.puesto <= 3 ? 'risa' : 'triste'; if (k.puesto > 3) cx = .26; } else if (k.jacob > 0) { ex = 'risa'; bd = bi = .8 + Math.sin(s * 8) * .15; } else if (k.star > 0) ex = 'risa'; else if (k.turbo > .1 || (k.der && k.niv > 1)) { ex = 'fuerza'; pit = k.turbo > .1 ? -.07 : .05; } else if (k.chico > 0) ex = 'triste';
    if ((N.mira -= dt) < 0 && C && !lejos) { N.mira = 2.2 + Math.random() * 3.4; N.mo = -1; let m = 64; for (const q of C.K) if (q !== k) { const d = (q.x - k.x) ** 2 + (q.z - k.z) ** 2; if (d < m && Math.abs(hacia(q.i, 3.2)) > .5) { m = d; N.mo = q.i; } } N.mt = N.mo >= 0 ? .95 : 0; } if (N.mt > 0) { N.mt -= dt; if (C.K[N.mo] && !(k.trompo > 0)) { yaw = hacia(N.mo, 1.35) * .85; gx = Math.sign(yaw); } } }
  else if (N.e === 'susto') { bd = bi = on * (.78 + Math.sin(s * 30) * .1); pit = -.16 * on; yaw = N.de >= 0 ? hacia(N.de) * .7 * on : Math.sin(s * 26) * .12; cx = o.arriba ? -.5 * on : -.08; }
  else if (N.e === 'bronca') { yaw = hacia(N.de) * on; tor = lim(yaw, -.6, .6); bd = on * (.66 + Math.abs(Math.sin(s * 11)) * .34); cx = .06; reb = Math.abs(Math.sin(s * 11)) * .02; }
  else if (N.e === 'risa') { yaw = hacia(N.de) * on; tor = lim(yaw, -.45, .45); reb = Math.abs(Math.sin(s * 15)) * .045 * on; cx = -.16 * on + Math.sin(s * 15) * .05; if (N.br) bd = on * (.8 + Math.sin(s * 9) * .2); }
  else if (N.e === 'canchero') { yaw = hacia(N.de) * on; tor = lim(yaw, -.9, .9); bd = on * (.78 + Math.sin(s * 13) * .22); cx = -.06; reb = Math.abs(Math.sin(s * 13)) * .02; }
  else if (N.e === 'triste') { cx = .3 * on; }
  yaw = lim(yaw - tor, -1.55, 1.55); const f = 1 - Math.exp(-dt * 13); for (const [q, v] of [['yaw', yaw], ['tor', tor], ['cx', cx], ['pit', pit], ['reb', reb], ['bd', bd], ['bi', bi]]) N[q] += (v - N[q]) * f;
  N.par -= dt; if (N.par < -.13) N.par = 1.8 + Math.random() * 3.6; const par = N.par < 0 && ex !== 'susto' && ex !== 'mareo' ? 1 : 0; if (!gx) gx = lim(-(k.stv || 0) * .8 + N.yaw * .5, -1, 1); N.ex = ex; if (!lejos) ponCara(k.id, ex, dt, gx, gy, par); K.ge = N; return ex;
}
/* dibujitos que saltan arriba de la cabeza, en grilla de 16 */
const TX = {}; const GR = {
  susto: ['................', '......kkkk......', '......krrk......', '......krrk......', '......krrk......', '......krrk......', '......krrk......', '......krrk......', '......krrk......', '......krrk......', '......kkkk......', '......kkkk......', '......krrk......', '......krrk......', '......kkkk......', '................'],
  bronca: ['................', '................', '.kkkkkkkkkkkkkk.', '.krrrrrrrrrrrrk.', '.krrwwwrrwwwrrk.', '.krwrrrrrwrrwrk.', '.krwrrrrrwrrwrk.', '.krwrwwrrwwwrrk.', '.krwrrwrrwrwrrk.', '.krrwwwrrwrrwrk.', '.krrrrrrrrrrrrk.', '.kkkkkkrkkkkkkk.', '......krk.......', '......kkk.......', '................', '................'],
  risa: ['................', '................', '.kkkkkkkkkkkkkk.', '.kyyyyyyyyyyyyk.', '.kyyyykyyykyyyk.', '.kyyyykyykykyyk.', '.kyyyykyykykyyk.', '.kykyykyykkkyyk.', '.kykyykyykykyyk.', '.kyykkyyykykyyk.', '.kyyyyyyyyyyyyk.', '.kkkkkkykkkkkkk.', '......kyk.......', '......kkk.......', '................', '................'],
  triste: ['................', '.......kk.......', '......kcck......', '......kcck......', '.....kccwck.....', '.....kccwck.....', '....kccccwck....', '....kccccwck....', '...kccccccwck...', '...kccccccwck...', '...kccccccwck...', '...kcccccccck...', '....kcccccck....', '.....kkkkkk.....', '................', '................'],
};
export function dibujito(n) { if (TX[n]) return TX[n]; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'), P = { k: '#17132a', r: '#ff4d5e', y: '#ffd23f', c: '#4fb8ff', w: '#ffffff' }; GR[n].forEach((f, j) => [...f].forEach((q, i) => { if (P[q]) { x.fillStyle = P[q]; x.fillRect(i, j, 1, 1); } })); const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return TX[n] = new T.SpriteMaterial({ map: t, alphaTest: .5, transparent: true, fog: false, depthWrite: false }); }
