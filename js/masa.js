/* Masa: junta muchas piezas simples en una sola malla con color por vértice (una llamada de dibujo). */
import * as T from '../lib/three.js';
import { mat, CAL } from './materiales.js';
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _n = new T.Matrix3(), _c = new T.Color(), _c2 = new T.Color();
const cache = new Map(), geo = (k, f) => { let g = cache.get(k); if (!g) { g = f(); cache.set(k, g); } return g; };
export let solido, doble, brillo, hoja, hojaD;
/* rehace los materiales compartidos según la calidad */
export function rehace() { solido = mat({ vertexColors: true, rug: .78 }); doble = mat({ vertexColors: true, side: T.DoubleSide, rug: .78 }); hoja = mat({ vertexColors: true, rug: .9, hoja: 1, micro: [.2, .22] }); hojaD = mat({ vertexColors: true, side: T.DoubleSide, rug: .7, hoja: 1.2, micro: [.12, .12] }); brillo = new T.MeshBasicMaterial({ vertexColors: true }); }
rehace(); export const esFijo = m => m === solido || m === doble || m === brillo || m === hoja || m === hojaD;
export class Masa {
  constructor(clase) { this.clase = clase; this.mt = []; this.p = []; this.no = []; this.c = []; this.i = []; this.u = []; this.pila = []; this.base = null; }
  /* todo lo que se agregue adentro de f queda movido */
  en(x, y, z, ry, f, esc = 1) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(esc, esc, esc)); const a = this.base; this.base = a ? a.clone().multiply(m) : m; f(this); this.base = a; return this; }
  /* o: {r:[rx,ry,rz], s:[sx,sy,sz], c2: color de arriba, luz} */
  pon(g, x, y, z, color, o = {}) {
    const r = o.r || [0, 0, 0], s = o.s || [1, 1, 1]; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2])); if (this.base) _m.premultiply(this.base); _n.getNormalMatrix(_m);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, b = this.p.length / 3; _c.set(color); if (o.c2) _c2.set(o.c2); const cm = this.clase ? this.clase(color) : 0; let y0 = 0, y1 = 1; if (o.c2) { if (!g.boundingBox) g.computeBoundingBox(); y0 = g.boundingBox.min.y; y1 = g.boundingBox.max.y; }
    for (let i = 0; i < P.count; i++) { const py = P.getY(i); if (this.clase) this.mt.push(cm); _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.no.push(_v.x, _v.y, _v.z); if (o.c2) { const t = (py - y0) / (y1 - y0 || 1); this.c.push(_c.r + (_c2.r - _c.r) * t, _c.g + (_c2.g - _c.g) * t, _c.b + (_c2.b - _c.b) * t); } else this.c.push(_c.r, _c.g, _c.b); if (o.uv) { const q = o.uv; this.u.push(q[0] + (q[2] - q[0]) * U.getX(i), q[1] + (q[3] - q[1]) * U.getY(i)); } else this.u.push(0, 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this;
  }
  caja(w, h, d, x, y, z, c, o) { return this.pon(geo('b', () => new T.BoxGeometry(1, 1, 1)), x, y, z, c, { ...o, s: [w, h, d] }); }
  bola(r, x, y, z, c, o = {}) { const s = o.s || [1, 1, 1], q = o.q || 12; return this.pon(geo('s' + q, () => new T.SphereGeometry(1, q, Math.round(q * .7))), x, y, z, c, { ...o, s: [r * s[0], r * s[1], r * s[2]] }); }
  roca(r, x, y, z, c, o = {}) { const s = o.s || [1, 1, 1], q = o.q ?? 1; return this.pon(geo('i' + q, () => new T.IcosahedronGeometry(1, q)), x, y, z, c, { ...o, s: [r * s[0], r * s[1], r * s[2]] }); }
  cil(r1, r2, h, x, y, z, c, o = {}) { const q = o.q || 12; return this.pon(geo('c' + [r1, r2, h, q, o.ab ? 1 : 0], () => new T.CylinderGeometry(r1, r2, h, q, 1, !!o.ab)), x, y, z, c, o); }
  cono(r, h, x, y, z, c, o = {}) { const q = o.q || 8; return this.pon(geo('k' + [r, h, q], () => new T.ConeGeometry(r, h, q)), x, y, z, c, o); }
  toro(r, t, x, y, z, c, o = {}) { return this.pon(geo('t' + [r, t, o.q || 14, o.arco || 0], () => new T.TorusGeometry(r, t, 7, o.q || 14, o.arco || Math.PI * 2)), x, y, z, c, o); }
  casq(r, x, y, z, c, o = {}) { const a = o.a || [0, 6.2832, 0, 1.5708]; return this.pon(geo('h' + a + (o.q || 16), () => new T.SphereGeometry(1, o.q || 16, 9, ...a)), x, y, z, c, { ...o, s: (o.s || [1, 1, 1]).map(v => v * r) }); }
  /* tubo entre dos puntos */
  palo(a, b, r, c, r2) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return this.pon(geo('p' + (r2 ? r2 / r : 1).toFixed(2), () => new T.CylinderGeometry(r2 ? r2 / r : 1, 1, 1, 8)), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, c, { r: [e.x, e.y, e.z], s: [r, l, r] }); }
  /* cara suelta con textura: 4 puntos en orden (abajo izq, abajo der, arriba der, arriba izq) */
  cara(P, uv, c = '#ffffff') { const b = this.p.length / 3; const a = new T.Vector3(...P[0]), e = new T.Vector3(...P[1]), f = new T.Vector3(...P[3]); const n = e.sub(a).cross(f.sub(a)).normalize(); _c.set(c); const U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; P.forEach((p, i) => { _v.set(...p); const m = n.clone(); if (this.base) { _v.applyMatrix4(this.base); m.applyMatrix3(_n.getNormalMatrix(this.base)).normalize(); } this.p.push(_v.x, _v.y, _v.z); this.no.push(m.x, m.y, m.z); this.c.push(_c.r, _c.g, _c.b); this.u.push(...U[i]); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  geom(uv) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.no, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); if (this.clase) g.setAttribute('mt', new T.Float32BufferAttribute(this.mt, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  /* oscurece la base de lo último que se agregó: oclusión de contacto */
  pie(n, f = .5) { for (let k = this.c.length - n * 12; k < this.c.length; k += 12) for (let i = 0; i < 6; i++) this.c[k + i] *= f; return this; }
  malla(mat, sombra) { const m = new T.Mesh(this.geom(!!(mat && mat.map)), mat || solido); if (sombra !== undefined) { m.castShadow = !!(sombra & 1); m.receiveShadow = !!(sombra & 2); } return m; }
}
export function lienzo(w, h, f, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (o.rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = o.an || 4; if (o.rep || o.duro) t.magFilter = T.NearestFilter; return t; }
