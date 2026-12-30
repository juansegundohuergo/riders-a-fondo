/* Los corredores: modelos 3D hechos en código que después se dibujan como sprites pixelados (ver sprites.js).
   Adelante es +z, la derecha del piloto es -x. */
import * as T from '../lib/three.js';
import { Masa, lienzo } from './masa.js';
import { MODELOS, creaModelo } from './modelo.js';
const TAU = Math.PI * 2;
const PIEL = { agus: '#e3a57e', nacho: '#dfa078', benja: '#dd9a6e', alfre: '#efb487', mateo: '#e2a47c', juanse: '#d99c72' };
const PELO = { agus: '#5b3622', nacho: '#17130f', benja: '#46291a', alfre: '#9c6a3a', mateo: '#4a2c1a', juanse: '#43281a' };

/* —— clases de material: el color base de cada pieza dice de qué está hecha —— */
export const CLASES = { tela: 0, piel: 1, goma: 2, metal: 3, pintura: 4, vidrio: 5, pelo: 6 };
const _cl = new Map(); const clasifica = (k, l) => l.forEach(c => _cl.set(c, CLASES[k]));
clasifica('piel', [...Object.values(PIEL), '#c98544', '#6d6a6c', '#fff1da']); clasifica('goma', ['#22242b', '#3a3e49', '#3f434f', '#23252d']); clasifica('metal', ['#8d96a6', '#dfe6ee', '#5d6575', '#e8edf3', '#3a3f4a', '#2c2f38']); clasifica('vidrio', ['#1b1d24', '#8d97ab']); clasifica('pelo', [...Object.values(PELO), '#7d4e30', '#6b4128', '#3a2115', '#8a5a2e', '#40261a', '#6b4228', '#120e0c', '#2b1910', '#4a2c1b', '#23242c', '#c8843f']);
const clase = c => _cl.get(c) ?? 0, MasaS = class extends Masa { constructor() { super(clase); } };
/* —— material de sprite: tonos en escalones con trama, luz de borde, reflejo del cielo de la pista, translucidez de piel;
   en alfa va la profundidad para dibujar contornos. sal elige qué mapa sale: 0 color, 1 normal, 2 oclusión/rugosidad/metal, 3 brillo/borde —— */
export const luzSprite = { dir: { value: new T.Vector3(.4, .8, .45).normalize() }, sol: { value: new T.Color('#ffffff') }, som: { value: new T.Color('#8a86b8') }, cerca: { value: 1 }, rango: { value: 8 }, fis: { value: 1 }, cA: { value: new T.Color('#5fb4ff') }, cH: { value: new T.Color('#eaf6ff') }, cS: { value: new T.Color('#6a6258') }, sal: { value: 0 }, vis: { value: new T.Matrix3() } };
export function matSprite(map) { return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...luzSprite, map: { value: map || null } }, defines: map ? { MAPA: 1 } : {}, vertexColors: !map, vertexShader: `attribute float mt;varying float q0;varying vec3 n;varying vec3 c;varying vec2 u;varying float z;varying vec3 w;varying vec3 lo;void main(){n=normalize(mat3(modelMatrix)*normal);lo=position;q0=mt;
#ifdef MAPA
c=vec3(1.);u=uv;q0=1.;
#else
c=color;u=vec2(0.);
#endif
vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;vec4 p=viewMatrix*a;z=-p.z;gl_Position=projectionMatrix*p;}`, fragmentShader: `uniform vec3 dir,sol,som,cA,cH,cS;uniform float cerca,rango,fis,sal;uniform mat3 vis;varying vec3 n;varying vec3 c;varying vec2 u;varying float z;varying float q0;varying vec3 w;varying vec3 lo;
#ifdef MAPA
uniform sampler2D map;
#endif
vec3 aS(vec3 q){return mix(1.055*pow(max(q,0.),vec3(1./2.4))-.055,q*12.92,step(q,vec3(.0031308)));}
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 k=c;
#ifdef MAPA
k=texture2D(map,u).rgb;
#endif
float id=floor(q0+.5);vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;vec3 V=normalize(cameraPosition-w);
if(id==1.&&dot(k,vec3(.3,.6,.1))<.16)id=6.;
float g=h3(floor(lo*34.))-.5;if(fis>.5){if(id==0.)m=normalize(m+(vec3(g,h3(floor(lo*34.)+7.)-.5,g))*.16);k*=1.+g*(id==0.?.12:id==2.?.1:id==6.?.18:.03);}
float l=dot(m,dir)*.5+.5;if(id==1.)l=mix(l,.62,.22);l+=m.y*.08;float d=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)*.036-.018;l+=d;
float t=l>.86?1.24:l>.6?1.:l>.38?.76:l>.2?.56:.42;vec3 q=k*mix(som,sol,smoothstep(.4,1.,t))*t;float ao=mix(.72,1.,smoothstep(-.75,.35,m.y));float rug=id==3.?.28:id==4.?.22:id==5.?.05:id==2.?.88:id==6.?.6:id==1.?.55:.92,met=id==3.?.9:0.;
if(fis>.5){q*=mix(vec3(1.),mix(cS,cA,m.y*.5+.5)*1.5,.16)*ao;vec3 R=reflect(-V,m),H=normalize(V+dir);float nv=max(dot(m,V),0.),fr=pow(1.-nv,3.),nh=max(dot(m,H),0.)+d*.4;vec3 en=mix(cS*.55,cH,smoothstep(-.12,.1,R.y));en=mix(en,cA,smoothstep(.22,.8,R.y));
if(id==3.)q=q*.62+en*k*.75+sol*step(.965,nh)*.6;else if(id==4.||id==5.){q+=en*(id==5.?.045:.1)+en*fr*(id==5.?.16:.45)+sol*(step(.955,nh)*.5+step(.985,nh)*.4);}else if(id==2.)q+=en*fr*.14+sol*step(.9,nh)*.035;else if(id==6.)q+=sol*k*step(.88,nh)*.8;else if(id==0.)q+=en*fr*.08;
if(id==1.){float te=smoothstep(.3,.46,l)*(1.-smoothstep(.5,.72,l));q+=vec3(.2,.045,.02)*te*sol;q+=vec3(.55,.13,.06)*pow(max(dot(-V,dir),0.),2.)*fr;}
q+=sol*pow(1.-nv,2.5)*smoothstep(.15,.7,dot(m,dir)*.5+.35)*.1;}
vec3 o=aS(min(q,vec3(1.)));if(sal>.5){if(sal<1.5)o=normalize(vis*m)*.5+.5;else if(sal<2.5)o=vec3(ao,rug,met);else{float e=pow(1.-max(dot(m,V),0.),2.5);o=vec3(id==3.||id==4.?.0:0.,step(.55,e),id==5.?1.:0.);}}
gl_FragColor=vec4(o,clamp(1.-(z-cerca)/rango,.02,1.)*.9+.1);}` }); }
export const sprSolido = matSprite();

/* —— caras (nariz en x=256, y=262 del lienzo) —— */
function cara(id) {
  const P = PIEL[id], CX = 256, pelo = PELO[id], el = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
  return lienzo(1024, 512, g => {
    g.fillStyle = P; g.fillRect(0, 0, 1024, 512); g.fillStyle = 'rgba(150,70,40,.18)'; g.fillRect(CX - 170, 350, 340, 160); el(g, CX - 70, 278, 26, 16, 'rgba(230,100,70,.22)'); el(g, CX + 70, 278, 26, 16, 'rgba(230,100,70,.22)');
    const barba = (y0, c, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(CX - 138, y0 - 70); g.lineTo(CX - 104, y0 - 40); g.bezierCurveTo(CX - 100, y0 + 14, CX - 74, y0 + 20, CX - 54, y0 + 6); g.quadraticCurveTo(CX, y0 - 12, CX + 54, y0 + 6); g.bezierCurveTo(CX + 74, y0 + 20, CX + 100, y0 + 14, CX + 104, y0 - 40); g.lineTo(CX + 138, y0 - 70); g.lineTo(CX + 160, 430); g.lineTo(CX - 160, 430); g.closePath(); g.fill(); g.restore(); };
    if (id === 'agus') barba(300, '#6b4228'); if (id === 'juanse') barba(298, '#4a2c1b');
    /* boca */
    const boca = (w, h, y) => { g.fillStyle = '#5e1f1c'; g.beginPath(); g.moveTo(CX - w, y); g.quadraticCurveTo(CX, y + 4, CX + w, y); g.quadraticCurveTo(CX + w * .7, y + h, CX, y + h); g.quadraticCurveTo(CX - w * .7, y + h, CX - w, y); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(CX - w, y - 3, w * 2, h * .66); g.restore(); };
    if (id === 'benja') boca(40, 30, 318); else if (id === 'alfre') boca(44, 30, 312); else if (id === 'agus' || id === 'juanse') { g.fillStyle = '#c0705a'; g.fillRect(CX - 24, 322, 48, 11); g.fillStyle = '#6b2a22'; g.fillRect(CX - 24, 320, 48, 5); } else if (id === 'mateo') { g.fillStyle = '#7d352a'; g.fillRect(CX - 32, 320, 64, 7); g.fillStyle = '#c0705a'; g.fillRect(CX - 24, 328, 48, 7); } else { g.fillStyle = '#7d352a'; g.fillRect(CX - 22, 334, 44, 7); }
    /* bigote */
    if (id === 'nacho' || id === 'benja') { g.fillStyle = id === 'nacho' ? '#120e0c' : '#2b1910'; g.beginPath(); g.moveTo(CX, 288); g.quadraticCurveTo(CX + 40, 280, CX + 66, 312); g.quadraticCurveTo(CX + 58, 328, CX + 40, 320); g.quadraticCurveTo(CX + 20, 312, CX, 314); g.quadraticCurveTo(CX - 20, 312, CX - 40, 320); g.quadraticCurveTo(CX - 58, 328, CX - 66, 312); g.quadraticCurveTo(CX - 40, 280, CX, 288); g.fill(); } if (id === 'agus' || id === 'juanse') { g.fillStyle = id === 'agus' ? '#5b3622' : '#3a2115'; g.fillRect(CX - 44, 296, 88, 16); }
    /* ojos */
    if (id !== 'juanse') for (const s of [-1, 1]) { const x = CX + s * 45; g.fillStyle = '#ffffff'; g.fillRect(x - 23, 216, 46, 32); g.fillStyle = '#140c08'; g.fillRect(x - 15 - s * 2, 212, 31, 40); g.fillRect(x - 28, 204, 56, 14); }
    g.fillStyle = id === 'nacho' ? '#120e0c' : pelo; for (const s of [-1, 1]) { g.save(); g.translate(CX + s * 47, 180); g.rotate(s * .1); g.fillRect(-32, -9, 64, id === 'alfre' ? 14 : 20); g.restore(); }
    if (id === 'agus') { g.strokeStyle = '#e6ebf2'; g.lineWidth = 11; for (const s of [-1, 1]) g.strokeRect(CX + s * 50 - 41, 198, 82, 66); g.beginPath(); g.moveTo(CX - 14, 226); g.lineTo(CX + 14, 226); g.moveTo(CX - 82, 224); g.lineTo(CX - 150, 220); g.moveTo(CX + 82, 224); g.lineTo(CX + 150, 220); g.stroke(); }
  });
}
/* —— cabezas (radio .5, después se achican) —— */
const RC = .5, nar = (m, id) => { m.bola(.085, 0, -.03, RC * 1.0, PIEL[id], { s: [.95, 1.1, 1.1], q: 8 }); for (const s of [-1, 1]) m.bola(.1, s * RC * .97, -.03, -.03, PIEL[id], { s: [.6, 1.15, .85], q: 8 }); };
const pelar = (m, p, p2, l) => { m.casq(RC * 1.06, 0, .02, -.05, p, { a: [0, TAU, 0, 1.78], c2: p2, r: [-.62, 0, 0] }); for (const [x, y, z, r, a, sy] of l) m.bola(r, x, y, z, p, { s: [1.25, sy || .62, 1.05], r: [-.3, 0, a], c2: p2, q: 9 }); };
const lentes = (m, y, z, rx) => { for (const s of [-1, 1]) m.caja(.33, .19, .09, s * .2, y, z, '#1b1d24', { r: [rx, s * .22, 0], c2: '#3a3f4d' }).caja(.1, .06, .1, s * .2 - .06, y + .03, z + .008, '#8d97ab', { r: [rx, s * .22, .3] }); m.caja(.12, .05, .08, 0, y + .04, z + .01, '#1b1d24', { r: [rx, 0, 0] }); };
const CAB = {
  agus(m) { nar(m, 'agus'); const p = '#4a2b1b', p2 = '#7d4e30'; m.casq(RC * 1.12, 0, .05, -.03, '#24262d', { a: [0, TAU, 0, 1.36], r: [-.12, 0, 0], c2: '#4b4f5b' }); m.toro(RC * 1.06, .045, 0, .17, -.05, '#3a3d47', { r: [Math.PI / 2 - .12, 0, 0], q: 20 }); m.bola(.34, 0, .06, -.6, '#24262d', { s: [1, .16, .85], r: [.1, 0, 0], c2: '#4b4f5b' }); m.bola(.17, 0, .28, .42, p, { s: [1.15, .85, .5], r: [-.45, 0, 0], c2: p2 }); m.toro(.18, .035, 0, .27, .455, '#4b4f5b', { r: [-.45, 0, 0], arco: Math.PI, q: 14, s: [1.1, .95, 1] }); m.caja(.42, .06, .04, 0, .2, .5, '#5d6272', { r: [-.3, 0, 0] }); m.bola(.06, 0, .62, -.09, '#4b4f5b', { q: 6 }); for (const s of [-1, 1]) { m.bola(.2, s * .46, -.24, -.06, p, { s: [.6, 2, 1.15], c2: p2 }); m.bola(.17, s * .47, -.62, 0, p2, { s: [.8, 1.3, 1], c2: p }); } m.bola(.45, 0, -.32, -.25, p, { s: [1.04, 1.2, .68], c2: p2 }); m.bola(.4, 0, -.68, -.26, p2, { s: [1.05, .7, .62], c2: p }); m.bola(.3, 0, -.44, .24, '#6b4228', { s: [1.02, .62, .68], c2: '#7d5033' }); },
  benja(m) { nar(m, 'benja'); m.casq(RC * 1.05, 0, 0, -.04, '#46291a', { a: [0, TAU, 0, 1.85], r: [-.75, 0, 0], c2: '#6b4128' }); m.casq(RC * 1.14, 0, .12, -.02, '#d8c9a0', { a: [0, TAU, 0, 1.45], c2: '#fbf4da' }); m.toro(RC * 1.1, .035, 0, .18, -.02, '#c6b586', { r: [Math.PI / 2, 0, 0], q: 20 }); m.bola(.44, 0, .22, .5, '#d8c9a0', { s: [1, .13, .85], r: [.12, 0, 0], q: 16, c2: '#efe5c2' }); for (const a of [-1, 0, 1]) m.toro(RC * 1.13, .012, 0, .12, -.02, '#cbbb8f', { r: [0, a * 1.05, 0], arco: Math.PI, q: 16 }); m.bola(.055, 0, .69, -.02, '#c6b586', { q: 6 }); m.bola(.13, 0, -.12, .51, '#2b1910', { s: [1.9, .5, .5], r: [.2, 0, 0], q: 9 }); },
  juanse(m) { nar(m, 'juanse'); pelar(m, '#3a2115', '#6b4229', [[-.26, .37, .24, .19, .7], [-.04, .45, .27, .21, .3], [.2, .42, .25, .19, -.1], [-.15, .34, -.02, .3, .2], [.18, .34, -.04, .3, -.15], [-.43, .14, .1, .13, 1.3], [.43, .14, .1, .13, -1.3]]); lentes(m, .085, .49, 0); for (const s of [-1, 1]) m.palo([s * .36, .1, .42], [s * .5, .07, 0], .03, '#1b1d24'); m.bola(.3, 0, -.36, .2, '#4a2c1b', { s: [1.12, .55, .85], c2: '#5e3a25' }); },
  nacho(m) { nar(m, 'nacho'); const c = '#262a33', c2 = '#454b58'; m.casq(RC * 1.24, 0, .0, -.08, c, { a: [Math.PI / 2 + .95, TAU - 1.9, 0, 2.45], c2, s: [1, 1.1, 1.02], q: 20 }); m.casq(RC * 1.24, 0, .0, -.08, c2, { a: [Math.PI / 2 - .95, 1.9, 0, .72], c2, s: [1, 1.1, 1.02], q: 12 }); m.toro(.47, .09, 0, .02, .24, c2, { s: [.98, 1.16, 1], q: 18 }); m.bola(.42, 0, -.52, -.1, c, { s: [1.25, .55, 1.1], c2 }); m.bola(.17, 0, .37, .34, '#17130f', { s: [2, .5, .6] }); m.bola(.13, 0, -.13, .5, '#120e0c', { s: [1.95, .5, .5], r: [.2, 0, 0], q: 9 }); },
  alfre(m) { nar(m, 'alfre'); pelar(m, '#8a5a2e', '#d09a5c', [[-.26, .37, .25, .17, .7], [-.05, .44, .3, .19, .25], [.18, .42, .28, .18, -.2], [.32, .33, .2, .14, -.8], [-.14, .34, .0, .29, .2], [.16, .34, -.04, .29, -.2]]); },
  mateo(m) { nar(m, 'mateo'); pelar(m, '#40261a', '#7a4d30', [[-.3, .34, .22, .2, .7], [-.05, .43, .24, .22, .2], [.22, .38, .24, .21, -.4], [-.17, .34, -.06, .3, .3], [.18, .33, -.1, .3, -.3], [-.43, .14, .08, .14, 1.2], [.43, .14, .08, .14, -1.2]]); lentes(m, .4, .5, -.62); for (const s of [-1, 1]) m.palo([s * .34, .42, .36], [s * .5, .2, -.1], .03, '#1b1d24'); },
};
/* —— ropa —— */
const ROPA = { agus: { a: '#5a5f6b', b: '#8a909e', p: '#2d313b', m: .5 }, benja: { a: '#1f9f8c', b: '#58d6b8', p: '#2b4368', m: .45 }, juanse: { a: '#c4a878', b: '#ecd9b0', p: '#b39a6c', m: 1 }, nacho: { a: '#262a33', b: '#454b58', p: '#23262e', m: 1 }, alfre: { a: '#6a2fa8', b: '#9a5ce0', p: '#2d2f3a', m: 0 }, mateo: { a: '#7a4b2a', b: '#b0774a', p: '#34557e', m: 1 } };
const HOM = [.33, .62, .0];
function torso(m, id) {
  const r = ROPA[id], pi = PIEL[id]; m.bola(.36, 0, .34, -.02, r.a, { s: [1.02, 1.12, .82], c2: r.b, q: 14 }); m.bola(.3, 0, .1, -.02, r.a, { s: [1.02, .8, .9], q: 12 }); for (const s of [-1, 1]) m.bola(.145, s * HOM[0], HOM[1] - .02, 0, id === 'alfre' ? pi : r.b, { q: 9 }); m.cil(.13, .15, .16, 0, .72, .01, pi, { q: 10 });
  /* piernas */ for (const s of [-1, 1]) { m.palo([s * .16, .06, .02], [s * .26, .2, .5], .15, r.p, .125); m.bola(.13, s * .26, .2, .5, r.p, { q: 8 }); m.palo([s * .26, .2, .5], [s * .2, -.06, .86], .12, r.p, .095); m.bola(.12, s * .2, -.06, .93, id === 'mateo' ? '#6b4128' : '#23262e', { s: [.85, .7, 1.45], q: 8 }); }
  if (id === 'juanse') { m.bola(.27, 0, .42, .13, '#ffffff', { s: [.5, .95, .7] }); for (const s of [-1, 1]) m.caja(.1, .44, .05, s * .15, .42, .27, '#b39a6c', { r: [-.1, 0, s * .25] }); }
  if (id === 'alfre') { for (const s of [-1, 1]) m.palo([s * .2, .66, .1], [0, .42, .3], .025, '#e8d4ff'); m.bola(.2, 0, .6, .12, pi, { s: [.8, .8, .8] }); }
  if (id === 'mateo') { for (const [y, rr] of [[.5, .35], [.3, .385]]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.caja(.07, .07, .05, Math.sin(a) * rr, y + (i % 2) * .06, Math.cos(a) * rr * .8, i % 2 ? '#f0d3a0' : '#4e2d18', { r: [0, a, .78] }); } m.toro(.2, .07, 0, .68, 0, '#b0774a', { r: [Math.PI / 2, 0, 0], q: 12 }); }
  if (id === 'benja') { for (let i = 0; i < 18; i++) { const a = i * 2.4, y = .12 + (i * .37 % .5); m.bola(.055, Math.sin(a) * .35, y, Math.cos(a) * .28, ['#f2c65a', '#ffd98a', '#e8a83c'][i % 3], { q: 6, s: [1, 1, .7] }); } for (const s of [-1, 1]) m.caja(.13, .09, .1, s * .12, .7, .15, '#58d6b8', { r: [.3, 0, s * -.5] }); }
  if (id === 'agus') { m.bola(.24, 0, .6, -.2, '#6d7280', { s: [1.25, .6, .7], c2: '#8a909e' }); }
  if (id === 'nacho') { m.caja(.04, .5, .03, 0, .34, .29, '#8d97ab', { r: [-.12, 0, 0] }); }
}
/* brazo: arranca en el hombro (0,0,0) y agarra el volante */
function brazo(m, id, s) { const r = ROPA[id], pi = PIEL[id], co = [s * .1, -.25, .2], ma = [-s * .13, -.13, .56]; m.palo([0, 0, 0], co, .115, r.m ? r.a : pi, .1); if (r.m === .5 || r.m === .45) m.palo([0, 0, 0], [co[0] * .62, co[1] * .62, co[2] * .62], .135, r.b, .13); m.bola(.1, ...co, r.m === 1 ? r.a : pi, { q: 8 }); m.palo(co, ma, .09, r.m === 1 ? r.a : pi, .078); m.bola(.1, ...ma, pi, { q: 8 }); m.bola(.04, ma[0] + -s * .05, ma[1] + .08, ma[2], pi, { q: 6 }); }

/* —— kart de carrera, como la lámina —— */
const COL = { agus: ['#565b67', '#868d9c', '#8d94a3', 'huella'], benja: ['#1fb9a8', '#7deadb', '#45cfd0', 'pelota', '#2fc268'], juanse: ['#cdb075', '#f0dcac', '#c9a355', 'raya'], nacho: ['#f07a1c', '#ffa84e', '#f07a1c', 'huella'], alfre: ['#a23fd6', '#d486ff', '#b95cf0', 'raya'], mateo: ['#8a5530', '#b98250', '#a0632f', 'arbol', '#dd8b42'], tornillo: ['#ff8f2d', '#ffc073', '#22b8a6', 'hueso'], huanaco: ['#d6473a', '#ff8570', '#f2c94c', 'sol'] };
function kart(m, id) {
  const [a, b, c, em] = COL[id]; for (const q of [a, b, c]) _cl.set(q, CLASES.pintura); const n = '#23252d', n2 = '#444955', g = '#8d96a6', g2 = '#dfe6ee';
  m.caja(.78, .07, 1.75, 0, .25, .02, n); /* piso */
  for (const s of [-1, 1]) { m.palo([s * .46, .27, -.62], [s * .5, .27, .62], .055, c); m.palo([s * .62, .24, -.34], [s * .62, .24, .42], .075, c); m.palo([s * .62, .24, .42], [s * .44, .26, .62], .06, c); m.palo([s * .62, .24, -.34], [s * .44, .26, -.55], .06, c); }
  /* trompa inclinada y paragolpes */
  m.caja(.56, .1, .82, 0, .62, .86, a, { r: [.62, 0, 0], c2: b }); m.caja(.4, .1, .5, 0, .665, .84, b, { r: [.62, 0, 0] }); m.caja(.66, .16, .22, 0, .34, 1.18, a, { c2: b });
  m.palo([-.66, .27, 1.3], [.66, .27, 1.3], .075, c); m.palo([-.5, .42, 1.27], [.5, .42, 1.27], .05, c); for (const s of [-1, 1]) { m.palo([s * .66, .27, 1.3], [s * .52, .27, .98], .06, c); m.palo([s * .5, .42, 1.27], [s * .6, .27, 1.3], .05, c); }
  const N = (x, d, r, k, q = {}) => { const an = .62; m.bola(r, x, .72 - Math.sin(an) * d, .895 + Math.cos(an) * d, k, { s: [1, .35, 1], q: 8, r: [an, 0, 0], ...q }); };
  if (em === 'huella') { const k = id === 'nacho' ? '#2a2c34' : '#f2f5f9'; N(0, .06, .1, k); for (const x of [-.12, -.045, .045, .12]) N(x, -.09 + Math.abs(x) * .35, .042, k); } if (em === 'pelota') { N(0, 0, .13, '#c9f04a'); N(0, 0, .135, '#ffffff', { s: [.18, .37, 1] }); } if (em === 'raya') { for (const x of [-.09, .09]) m.caja(.05, .12, .5, x, .69, .85, '#ffffff', { r: [.62, 0, 0] }); } if (em === 'arbol') { N(0, 0, .15, '#ffffff'); N(0, -.03, .1, '#3e9a3a', { s: [1, .5, 1] }); N(0, .09, .035, '#6b4128', { s: [1, .6, 1.4] }); } if (em === 'hueso') { m.caja(.2, .1, .06, 0, .7, .86, '#fff', { r: [.62, 0, 0] }); for (const [x, d] of [[-.11, -.05], [-.11, .03], [.11, -.05], [.11, .03]]) N(x, d, .05, '#ffffff'); } if (em === 'sol') { N(0, 0, .12, '#ffe07a'); for (let i = 0; i < 8; i++) N(Math.sin(i / 8 * TAU) * .16, Math.cos(i / 8 * TAU) * .16, .03, '#ffe07a'); }
  /* ejes */ m.palo([-.74, .33, .84], [.74, .33, .84], .05, g); m.palo([-.8, .42, -.78], [.8, .42, -.78], .06, g);
  /* butaca */ m.caja(.66, .12, .56, 0, .36, -.22, n); m.caja(.66, .62, .12, 0, .66, -.52, n, { r: [-.22, 0, 0], c2: n2 }); for (const s of [-1, 1]) m.caja(.09, .32, .5, s * .34, .48, -.26, n, { c2: n2 });
  /* motor y escapes */ m.caja(.52, .34, .34, 0, .5, -.86, g, { c2: g2 }); for (let i = 0; i < 4; i++) m.caja(.56, .03, .37, 0, .42 + i * .075, -.86, '#5d6575'); m.caja(.34, .16, .26, 0, .74, -.84, '#5d6575', { c2: g }); for (const s of [-1, 1]) { m.palo([s * .24, .5, -.78], [s * .3, .78, -1.02], .06, g2); m.palo([s * .3, .76, -.98], [s * .36, .98, -1.24], .1, g, .085); m.palo([s * .345, .93, -1.18], [s * .375, 1.03, -1.3], .07, '#3a3f4a', .062); }
  m.palo([-.56, .36, -1.14], [.56, .36, -1.14], .06, c); m.palo([-.32, .52, -1.12], [.32, .52, -1.12], .05, c); for (const s of [-1, 1]) { m.palo([s * .56, .36, -1.14], [s * .42, .3, -.6], .05, c); m.palo([s * .32, .52, -1.12], [s * .5, .36, -1.14], .045, c); }
  /* columna */ m.palo([0, .3, .72], [0, .72, .42], .035, g);
}
function rueda(r, w, c) { _cl.set(c, CLASES.pintura); const m = new MasaS(), g = { r: [0, 0, Math.PI / 2] }; m.cil(r, r, w * .74, 0, 0, 0, '#22242b', { ...g, q: 18 }); for (const s of [-1, 1]) m.cil(s > 0 ? r * .86 : r, s > 0 ? r : r * .86, w * .13, s * w * .435, 0, 0, '#3a3e49', { ...g, q: 18 }); m.cil(r * .56, r * .56, w + .015, 0, 0, 0, c, { ...g, q: 14 }); m.cil(r * .36, r * .36, w + .03, 0, 0, 0, '#2c2f38', { ...g, q: 12 }); m.cil(r * .17, r * .17, w + .06, 0, 0, 0, '#e8edf3', { ...g, q: 8 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; m.caja(w * .7, r * .09, r * .12, 0, Math.sin(a) * r * .985, Math.cos(a) * r * .985, '#3f434f', { r: [-a, 0, 0] }); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; m.caja(w + .04, r * .13, r * .13, 0, Math.sin(a) * r * .44, Math.cos(a) * r * .44, '#e8edf3'); } return m.geom(); }
/* —— animales —— */
function perro(cu, ca) { const n = '#23242c', n2 = '#4a4d5c', f = '#c98544', b = '#fff6e8'; cu.bola(.34, 0, .3, -.02, n, { s: [1, 1.2, .85], c2: n2 }); cu.bola(.24, 0, .32, .15, b, { s: [.8, 1.15, .75] }); for (const s of [-1, 1]) { cu.palo([s * .16, .06, .02], [s * .24, .1, .5], .13, n, .1); cu.bola(.15, s * .24, .08, .62, '#22b8a6', { s: [.95, .8, 1.35], c2: '#6fe8d8' }); } cu.palo([0, .2, -.26], [.12, .7, -.46], .06, n, .04); cu.bola(.07, .13, .74, -.47, b, { q: 7 });
  ca.bola(.42, 0, 0, 0, n, { s: [1.02, .94, .98], c2: n2, q: 16 }); ca.bola(.24, 0, -.12, .34, f, { s: [1, .78, 1.1], q: 12 }); ca.bola(.09, 0, -.01, .6, '#0d0d12', { s: [1.3, .9, .8] }); ca.bola(.12, 0, .16, .32, b, { s: [.42, 1.6, .7] }); for (const s of [-1, 1]) { ca.bola(.1, s * .17, .08, .34, '#ffffff', { s: [.9, 1.1, .6] }); ca.bola(.068, s * .165, .08, .39, '#2b170c', { s: [.9, 1.1, .6] }); ca.bola(.06, s * .18, .23, .33, f, { s: [1.3, .7, .6] }); ca.bola(.19, s * .42, .0, -.04, '#17181f', { s: [.42, 1.5, .95], r: [0, 0, s * .35], c2: n2 }); ca.bola(.1, s * .17, -.18, .4, f, { s: [1, .8, 1] }); } ca.bola(.085, .03, -.29, .42, '#ff6f7d', { s: [.85, 1.4, .45], r: [.35, 0, 0] }); }
export function cabHuanaco(ca) { const c = '#c8843f', b = '#fff1da', g = '#6d6a6c'; ca.bola(.27, 0, .04, 0, g, { s: [1, 1, 1.05], c2: '#9a9598' }); ca.bola(.19, 0, -.06, .28, g, { s: [.95, .85, 1.25] }); ca.bola(.17, 0, -.12, .36, b, { s: [.98, .62, .95] }); ca.bola(.05, 0, 0, .5, '#2b2422', { s: [1.5, .8, .8] }); for (const s of [-1, 1]) { ca.bola(.09, s * .19, .1, .14, '#ffffff', { s: [.8, 1.1, .9] }); ca.bola(.066, s * .215, .1, .18, '#17100d', { s: [.8, 1.1, .9] }); ca.cono(.09, .38, s * .16, .4, -.06, c, { r: [-.1, 0, -s * .28], s: [1, 1, .5], c2: '#e2a45c' }); ca.cono(.05, .26, s * .16, .38, -.03, b, { r: [-.1, 0, -s * .28], s: [1, 1, .5] }); } ca.bola(.13, 0, .24, .02, c, { s: [1.1, .9, 1] }); }
function huanaco(cu, ca) { const c = '#c8843f', c2 = '#e2a45c', b = '#fff1da'; cu.bola(.38, 0, .3, -.1, c, { s: [.98, .98, 1], c2 }); cu.bola(.29, 0, .24, .1, b, { s: [.9, .95, .85] }); for (const s of [-1, 1]) { cu.palo([s * .16, .06, .02], [s * .24, .14, .5], .12, c, .09); cu.palo([s * .24, .14, .5], [s * .2, -.04, .84], .085, c2, .06); cu.bola(.09, s * .2, -.05, .9, '#3b3330', { s: [1, .8, 1.3] }); } cu.palo([0, .45, .05], [0, 1.02, .16], .18, c, .14); cu.palo([0, .45, .15], [0, .98, .25], .14, b, .09); cabHuanaco(ca); }
function brazoAnimal(m, s, c, p) { const co = [s * .08, -.22, .2], ma = [-s * .13, -.13, .56]; m.palo([0, 0, 0], co, .1, c, .085); m.palo(co, ma, .085, c, .075); m.bola(.1, ...ma, p, { q: 8 }); }

const memo = {};
function piezas(id) {
  if (memo[id]) return memo[id]; const k = new MasaS(), cu = new MasaS(), ca = new MasaS(), bi = new MasaS(), bd = new MasaS(), vo = new MasaS(); kart(k, id); let tex = null;
  if (id === 'tornillo') { perro(cu, ca); brazoAnimal(bi, 1, '#2f313b', '#c98544'); brazoAnimal(bd, -1, '#2f313b', '#c98544'); } else if (id === 'huanaco') { huanaco(cu, ca); brazoAnimal(bi, 1, '#d1914c', '#3b3330'); brazoAnimal(bd, -1, '#d1914c', '#3b3330'); } else { torso(cu, id); CAB[id](ca); brazo(bi, id, 1); brazo(bd, id, -1); const tx = cara(id); tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tex = matSprite(tx); }
  vo.toro(.2, .042, 0, 0, 0, '#23252d', { q: 16 }); vo.caja(.36, .05, .03, 0, 0, 0, '#5d6575'); vo.caja(.05, .18, .03, 0, -.08, 0, '#5d6575'); vo.bola(.06, 0, 0, .01, COL[id][1], { q: 7 });
  const R = COL[id][4] || COL[id][2]; return memo[id] = { k: k.geom(), cu: cu.geom(), ca: ca.geom(), bi: bi.geom(), bd: bd.geom(), vo: vo.geom(), tex, r1: rueda(.28, .25, R), r2: rueda(.37, .37, R) };
}
const gCab = new T.SphereGeometry(RC, 24, 18);
export function creaKart(id) {
  if (MODELOS[id]) return creaModelo(id);
  const P = piezas(id), g = new T.Group(), cuerpo = new T.Group(), pil = new T.Group(), cab = new T.Group(), mk = (q, m = sprSolido) => new T.Mesh(q, m); g.add(cuerpo); { const q = mk(P.k); q.scale.set(.9, .96, .95); q.position.y = -.03; cuerpo.add(q); }
  pil.position.set(0, .4, -.24); pil.scale.setScalar(1.07); pil.rotation.x = -.1; pil.add(mk(P.cu)); const hy = id === 'huanaco' ? 1.2 : id === 'tornillo' ? .96 : 1.1; cab.position.set(0, hy, id === 'huanaco' ? .16 : .03); cab.scale.set(.72, .8, .76); if (id === 'tornillo') cab.scale.setScalar(.86); if (id === 'huanaco') cab.scale.setScalar(.92); cab.add(mk(P.ca)); if (P.tex) { const f = mk(gCab, P.tex); f.scale.set(.96, 1, .98); cab.add(f); } pil.add(cab);
  const bi = mk(P.bi), bd = mk(P.bd); bi.position.set(HOM[0], HOM[1], HOM[2]); bd.position.set(-HOM[0], HOM[1], HOM[2]); pil.add(bi, bd); cuerpo.add(pil); const vol = mk(P.vo); vol.position.set(0, .92, .35); vol.rotation.set(-.62, 0, 0); cuerpo.add(vol);
  const ru = []; for (const [x, z, del] of [[.66, .8, 1], [-.66, .8, 1], [.72, -.74, 0], [-.72, -.74, 0]]) { const p = new T.Group(), r = del ? .28 : .37; p.position.set(x, r, z); const w = mk(del ? P.r1 : P.r2); p.add(w); g.add(p); ru.push({ p, w, del, r }); }
  const mano = new T.Group(); mano.position.set(.13, -.13, .56); bd.add(mano);
  return { g, cuerpo, pil, cab, bi, bd, vol, ru, mano, id, saluda: 0, st: 0, sus: 0, sv: 0, cab0: cab.position.y };
}
/* brazo en alto: gira desde el volante hasta arriba y afuera, lejos de la cara */
const QD = new T.Quaternion().setFromUnitVectors(new T.Vector3(.13, -.13, .56).normalize(), new T.Vector3(-.62, .78, .3).normalize()), QI = new T.Quaternion().setFromUnitVectors(new T.Vector3(-.13, -.13, .56).normalize(), new T.Vector3(.62, .78, .3).normalize());
const lim15 = v => Math.max(-2.5, Math.min(2.5, v));
/* mueve el modelo: st dirección (-1..1), v velocidad, etc. */
export function mueveKart(K, dt, o) {
  const s = 1 - Math.exp(-dt * 14); K.st += ((o.st || 0) - K.st) * s; const v = o.v || 0, t = o.t || 0, f = Math.min(1, Math.abs(v) / 28);
  for (const r of K.ru) { r.w.rotation.x += v * dt / r.r; if (r.del) r.p.rotation.y = -K.st * .5 * (o.derr ? -.4 : 1); } K.vol.rotation.z = K.st * 1.1; K.vol.rotation.order = 'XYZ';
  for (let q = Math.min(dt, .1); q > 0; q -= .008) { const h = Math.min(q, .008); K.sv += (-(K.sus - (o.sus || 0)) * 260 - K.sv * 15) * h; K.sus += K.sv * h; } K.sus = Math.max(-1.2, Math.min(1.2, K.sus)); const vib = Math.sin(t * 47 + K.g.id) * .012 * (.35 + f); K.cuerpo.position.y = K.sus * .1 + vib; K.cuerpo.rotation.z = K.st * .06 * f; K.cuerpo.rotation.x = -K.sus * .05 + (o.acel || 0) * -.03;
  K.pil.rotation.z = -K.st * .2 * (.3 + f); K.pil.rotation.x = (K.incl ?? -.1) + (o.acel || 0) * -.05; K.cab.rotation.y = -K.st * .42 + (o.mira || 0); K.cab.rotation.z = -K.st * .1; K.cab.position.y = K.cab0 + Math.sin(t * 23 + K.g.id) * .012 * f - K.sus * .04;
  const N = K.ge; if (N && K.pil0 !== undefined) { K.pil.rotation.order = 'YXZ'; K.cab.rotation.order = 'YXZ'; K.pil.rotation.y = N.tor; K.pil.rotation.x += N.pit; K.pil.position.y = K.pil0 + N.reb; K.cab.rotation.y = lim15(K.cab.rotation.y + N.yaw); K.cab.rotation.x = N.cx; }
  K.saluda = Math.max(0, K.saluda - dt); const q = K.saluda > 0 ? Math.min(1, (K.dur - K.saluda) * 9, K.saluda * 7) : 0; const e = o.festeja ? .8 + Math.sin(t * 9) * .2 : q; const alza = (b, s, u) => { b.quaternion.identity().slerp(s < 0 ? K.QD || QD : K.QI || QI, u); b.rotateX(K.st * .22 * -s * (1 - u)); b.scale.setScalar(1 + u * .16); }; alza(K.bd, -1, Math.min(1, Math.max(e * (.94 + Math.sin(t * 16) * .06), N ? N.bd : 0))); alza(K.bi, 1, Math.min(1, Math.max(o.festeja ? .85 + Math.sin(t * 9 + 1) * .15 : 0, N ? N.bi : 0)));
}
/* pone un objeto derecho en la mano que se levanta */
export function enMano(K, m, e = .44) { const q = (K.QD || QD).clone().invert(); m.quaternion.copy(q); m.scale.setScalar(e); m.position.set(0, .3, 0).applyQuaternion(q); K.mano.add(m); }
export const saluda = (K, d = .7) => { K.saluda = K.dur = d; };
