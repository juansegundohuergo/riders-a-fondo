/* Corredores modelados: lee el archivo que arma forja.py y lo dibuja con tonos planos, como la lámina. */
import * as T from '../lib/three.js';
import { luzSprite } from './corredores.js';
import { matCara } from './gesto.js';
export const MODELOS = {};
let _m;export const matLam = () => _m ||= new T.ShaderMaterial({ uniforms: { ...luzSprite }, vertexShader: `attribute float mt;attribute vec3 tinta;varying float q0;varying vec3 n,c,w;varying float z;void main(){n=normalize(mat3(modelMatrix)*normal);c=tinta;q0=mt;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;vec4 p=viewMatrix*a;z=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform vec3 dir,sol,som,cA,cH;uniform float cerca,rango,sal;uniform mat3 vis;varying vec3 n,c,w;varying float z,q0;
void main(){float id=floor(q0+.5);vec3 m=normalize(n),V=normalize(cameraPosition-w),H=normalize(V+dir),R=reflect(-V,m);float l=dot(m,dir)*.5+.5+m.y*.05,nv=max(dot(m,V),0.),nh=max(dot(m,H),0.);
if(id==1.)l=mix(l,.66,.25);float a=smoothstep(.40,.47,l),b=smoothstep(.20,.27,l),h=smoothstep(.86,.93,l);
vec3 som1=id==1.?vec3(.90,.76,.70):id==3.||id==2.?vec3(.74,.76,.82):vec3(.82,.77,.74),som2=id==1.?vec3(.76,.58,.52):vec3(.62,.58,.60);
vec3 k=c*mix(mix(som2,som1,b),vec3(1.),a);k=mix(k,min(k*1.07+.012,1.),h*(id==2.?.6:1.));
if(id==3.){k*=.90+.18*smoothstep(-.1,.5,R.y);k+=.20*smoothstep(.93,.95,nh);}else if(id==4.){k+=vec3(.09,.08,.05)*smoothstep(.90,.93,nh)+.16*step(.984,nh);}else if(id==5.){k+=.10*smoothstep(.0,.5,R.y);}else if(id==6.){k+=c*.35*smoothstep(.86,.95,nh);}else if(id==2.){k+=.05*smoothstep(.75,.9,nh);}
k*=mix(vec3(1.),mix(som,sol,a),.35);vec3 o=min(k*1.10,vec3(1.));
if(sal>.5){if(sal<1.5)o=normalize(vis*m)*.5+.5;else if(sal<2.5)o=vec3(1.,id==3.?.3:.7,id==3.?.9:0.);else o=vec3(0.,0.,id==5.?1.:0.);}
gl_FragColor=vec4(o,clamp(1.-(z-cerca)/rango,.02,1.)*.9+.1);}` });
/* primero entra la versión liviana (el juego ya arranca con esa) y la detallada llega atrás */
export async function carga(id, url, ya) {
  const b = await lee(url + '_l.bin'); const M = { h: b.h, l: b.g, g: {} }; for (const k in b.g) M.g[k] = b.g[k].clone(); MODELOS[id] = M;
  const alta = async () => { const a = await lee(url + '.bin'); for (const k in a.g) { const g = M.g[k], n = a.g[k]; g.dispose(); for (const t in n.attributes) g.setAttribute(t, n.attributes[t]); g.setIndex(n.index); g.computeBoundingSphere(); } };
  if (ya) await alta(); else M.alta = alta; return M;
}
export async function cargaTodos(ids, dir) {
  await Promise.all([...ids.map(i => carga(i, dir + i)), lee(dir + 'suelto_l.bin').then(m => { MODELOS.suelto = m; for (const k in m.g) { const g = m.g[k], c = g.attributes.tinta, f = new Float32Array(c.count * 3); for (let i = 0; i < f.length; i++) { const v = c.array[i] / 255; f[i] = v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; } g.setAttribute('color', new T.BufferAttribute(f, 3)); } })]);
  (async () => { for (const i of ids) try { await MODELOS[i].alta(); } catch (e) { console.warn('detalle', i, e); } MODELOS.listo = 1; })();
}
export function creaSuelto() { const G = MODELOS.suelto.g, g = new T.Group(), mk = q => new T.Mesh(q, matLam()), h = mk(G.h), pa = []; h.position.set(0, 2.14, .9); g.add(mk(G.a), h); for (const [x, z] of [[.2, .48], [-.2, .48], [.2, -.48], [-.2, -.48]]) { const q = mk(G.p); q.position.set(x, 1, z); g.add(q); pa.push(q); } return { g, h, pa }; }
async function lee(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), U = new Uint8Array(b), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(U.subarray(4, 4 + n))), o = 4 + n, M = { h, g: {} };
  for (const k in h.g) {
    const e = h.g[k], N = e.nv, I = e.nt * 3, g = new T.BufferGeometry(), p = new Float32Array(N * 3), nn = new Int8Array(N * 3), cc = new Uint8Array(N * 3), ix = new (N > 65535 ? Uint32Array : Uint16Array)(I);
    for (let a = 0; a < 3; a++) { const lo = o + e.v + a * 2 * N, hi = lo + N; let s = 0, u = 0, w = 0; for (let i = 0; i < N; i++) { s = (s + (U[lo + i] | U[hi + i] << 8)) << 16 >> 16; p[i * 3 + a] = s / 32767 * e.q; u = (u + U[o + e.n + a * N + i]) << 24 >> 24; nn[i * 3 + a] = u; w = (w + U[o + e.c + a * N + i]) & 255; cc[i * 3 + a] = w; } }
    let m = -1; const t = o + e.t; for (let i = 0; i < I; i++) { const q = m + 1 - (U[t + i] | U[t + I + i] << 8 | U[t + 2 * I + i] << 16); ix[i] = q; if (q > m) m = q; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3, true)); g.setAttribute('tinta', new T.BufferAttribute(cc, 3, true)); g.setAttribute('mt', new T.BufferAttribute(new Float32Array(U.subarray(o + e.m, o + e.m + N)), 1)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); M.g[k] = g;
  }
  if (!M.g.bi) return M;
  const d = M.g.bi.clone(); for (const k of ['position', 'normal']) { const q = d.attributes[k]; for (let i = 0; i < q.count; i++) q.setX(i, -q.getX(i)); } const ix = d.index.array.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } d.setIndex(new T.BufferAttribute(ix, 1)); M.g.bd = d; return M;
}
export function creaModelo(id) {
  const { h, g: G, l: B } = MODELOS[id], P = h.piv, g = new T.Group(), cuerpo = new T.Group(), pil = new T.Group(), cab = new T.Group(), mk = (k, m = matLam()) => { const a = new T.Mesh(G[k], m), b = new T.Mesh(B[k], m), g = new T.Group(); a.layers.set(1); b.layers.set(2); g.add(a, b); return g; }, re = p => p.map((v, i) => v - P.cu[i]); g.add(cuerpo); cuerpo.add(mk('k')); pil.position.set(...P.cu); pil.add(mk('cu')); cab.position.set(...re(P.ca)); cab.add(mk('ca', matCara(id, matLam(), P.ca))); pil.add(cab);
  const bi = mk('bi'), bd = mk('bd'), H = re(P.bi); bi.position.set(...H); bd.position.set(-H[0], H[1], H[2]); pil.add(bi, bd); cuerpo.add(pil); const vol = mk('vo'); vol.position.set(...h.vol.p); vol.rotation.set(h.vol.r, 0, 0); cuerpo.add(vol);
  const ru = []; for (const [k, s] of [['r1', 1], ['r1', -1], ['r2', 1], ['r2', -1]]) { const p = new T.Group(), w = mk(k), [x, r, z] = h.rue[k]; p.position.set(x * s, r, z); p.add(w); g.add(p); ru.push({ p, w, del: k === 'r1', r }); }
  const mano = new T.Group(), a = h.anc.mano; mano.position.set(-a[0], a[1], a[2]); bd.add(mano); const u = new T.Vector3(...a).normalize(), v = new T.Vector3(-a[0], a[1], a[2]).normalize();
  return { g, cuerpo, pil, cab, bi, bd, vol, ru, mano, id, saluda: 0, st: 0, sus: 0, sv: 0, cab0: cab.position.y, pil0: pil.position.y, incl: 0, QD: new T.Quaternion().setFromUnitVectors(v, new T.Vector3(-.62, .78, .3).normalize()), QI: new T.Quaternion().setFromUnitVectors(u, new T.Vector3(.62, .78, .3).normalize()) };
}
