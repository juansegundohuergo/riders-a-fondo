/* Trazado: de unos pocos puntos de control sale la pista entera (alturas, peralte, bordes y límites).
   No sabe nada de gráficos: lo usan igual el motor, los rivales y el dibujo. */
export const PI2 = Math.PI * 2;
export const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const mez = (a, b, t) => a + (b - a) * t;
export const vuelta = a => { a = (a + Math.PI) % PI2; return a < 0 ? a + Math.PI : a - Math.PI; };
export const suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function azar(s) { s = s >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PASO = 2;                       // metros entre muestras

/* Convención: rumbo h → adelante (sin h, cos h); derecha = (-cos h, sin h). d>0 es la derecha. */
export class Trazado {
  constructor(def) {
    this.def = def; const e = def.escala || 1;
    const C = def.pts.map(p => [p[0] * e, p[2] || 0, p[1] * e, p[3] || def.ancho || 8]);
    const nC = C.length, den = [];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < nC; i++) { const p = [C[(i + nC - 1) % nC], C[i], C[(i + 1) % nC], C[(i + 2) % nC]]; for (let q = 0; q < 40; q++) den.push([0, 1, 2, 3].map(k => cr(p[0][k], p[1][k], p[2][k], p[3][k], q / 40))); }
    let largo = 0; const ac = [0]; for (let i = 0; i < den.length; i++) { const a = den[i], b = den[(i + 1) % den.length]; largo += Math.hypot(b[0] - a[0], b[2] - a[2]); ac.push(largo); }
    const n = this.n = Math.round(largo / PASO); this.L = largo; this.paso = largo / n;
    const F = () => new Float32Array(n);
    Object.assign(this, { x: F(), y: F(), z: F(), hw: F(), tx: F(), tz: F(), k: F(), bk: F(), ld: F(), li: F(), lin: F(), rumbo: F() });
    for (let i = 0, j = 0; i < n; i++) { const s = i * this.paso; while (ac[j + 1] < s) j++; const t = (s - ac[j]) / (ac[j + 1] - ac[j] || 1), a = den[j], b = den[(j + 1) % den.length]; this.x[i] = mez(a[0], b[0], t); this.y[i] = mez(a[1], b[1], t); this.z[i] = mez(a[2], b[2], t); this.hw[i] = mez(a[3], b[3], t); }
    this._alisa(this.y, 4, 3);
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; let dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a]; const l = Math.hypot(dx, dz); this.tx[i] = dx / l; this.tz[i] = dz / l; this.rumbo[i] = Math.atan2(dx, dz); }
    for (let i = 0; i < n; i++) this.k[i] = vuelta(this.rumbo[(i + 1) % n] - this.rumbo[(i + n - 1) % n]) / (2 * this.paso);
    this._alisa(this.k, 3, 2); this.bk.set(this.k); this._alisa(this.bk, 6, 2);
    for (let i = 0; i < n; i++) this.bk[i] = lim(this.bk[i] * (def.peralte ?? 2.6), -.13, .13);
    /* banquina: todo lo que se pueda manejar a cada lado, sin pisar otro tramo ni doblarse en la curva */
    const bq = def.banquina ?? 7;
    for (const [arr, sg] of [[this.ld, 1], [this.li, -1]]) {
      for (let i = 0; i < n; i++) {
        let m = this.hw[i] + bq; const dentro = -this.k[i] * sg; if (dentro > .004) m = Math.min(m, .86 / dentro);
        for (let d = this.hw[i] + 1; d < m; d += 1) { const px = this.x[i] - this.tz[i] * d * sg, pz = this.z[i] + this.tx[i] * d * sg; let mal = false; for (let j = 0; j < n; j += 2) { let q = Math.abs(j - i); q = Math.min(q, n - q); if (q * this.paso < 45) continue; if (Math.hypot(this.x[j] - px, this.z[j] - pz) < d + 1.2) { mal = true; break; } } if (mal) { m = d - 1; break; } }
        arr[i] = Math.max(m, this.hw[i] * .8);
      }
      for (let r = 0; r < 3; r++) { const c = arr.slice(); for (let i = 0; i < n; i++) arr[i] = Math.min(c[i], c[(i + 1) % n] + .6, c[(i + n - 1) % n] + .6); }
      this._alisa(arr, 2, 1);
    }
    /* línea ideal para los rivales */
    this.lin.set(this.k); this._alisa(this.lin, 7, 2); for (let i = 0; i < n; i++) this.lin[i] = -Math.tanh(this.lin[i] * 70) * (this.hw[i] - 2.2); this._alisa(this.lin, 8, 2);
    const zona = (l, f) => { for (const z of l || []) { const a = Math.floor(z[0] * n), b = Math.ceil(z[1] * n); for (let i = a; i < b; i++) f((i + n) % n, z[2]); } };
    this.sup = new Uint8Array(n); zona(def.superficie, (i, v) => this.sup[i] = v === 'hielo' ? 1 : v === 'arena' ? 2 : v === 'madera' ? 3 : 0);
    this.abD = new Uint8Array(n); this.abI = new Uint8Array(n); zona(def.abiertoD, i => this.abD[i] = 1); zona(def.abiertoI, i => this.abI[i] = 1);
    this.hue = new Uint8Array(n); zona(def.huecos, i => this.hue[i] = 1);
    const L = this.L; this.rampas = (def.rampas || []).map(r => ({ s: r.s * L, l: r.l || 10, a: r.a || 2.2, d: r.d || 0, w: r.w || 99 }));
    this.pads = (def.pads || []).map(r => ({ s: r[0] * L, d: r[1], w: 1.7, l: 4 }));
    this.cajas = []; for (const c of def.cajas || []) { const s = c[0] * L, m = c[1] || 5, w = this.hw[Math.floor(c[0] * n) % n] - 1.8; for (let i = 0; i < m; i++) { const d = c[2] !== undefined ? c[2] + (i - (m - 1) / 2) * 2.6 : mez(-w, w, m > 1 ? i / (m - 1) : .5); const p = this.punto(s, d); this.cajas.push({ i: this.cajas.length, s, d, x: p.x, y: p.y, z: p.z }); } }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, this.x[i]); x1 = Math.max(x1, this.x[i]); z0 = Math.min(z0, this.z[i]); z1 = Math.max(z1, this.z[i]); } this.caja = { x0, x1, z0, z1 };
    this.agua = def.agua ?? -30;
  }
  _alisa(a, r, v) { const n = a.length; for (; v > 0; v--) { const c = a.slice(); for (let i = 0; i < n; i++) { let s = 0; for (let j = -r; j <= r; j++) s += c[(i + j + n) % n]; a[i] = s / (2 * r + 1); } } }
  ds(a, b) { let d = (a - b) % this.L; if (d > this.L / 2) d -= this.L; else if (d < -this.L / 2) d += this.L; return d; }
  idx(s) { s = (s % this.L + this.L) % this.L; return s / this.paso; }
  /* punto del mundo a s metros de la largada y d a la derecha */
  punto(s, d = 0) { const q = this.idx(s), i = Math.floor(q) % this.n, j = (i + 1) % this.n, f = q - Math.floor(q); const tx = mez(this.tx[i], this.tx[j], f), tz = mez(this.tz[i], this.tz[j], f); return { x: mez(this.x[i], this.x[j], f) - tz * d, z: mez(this.z[i], this.z[j], f) + tx * d, y: this.piso(i, f, d), h: Math.atan2(tx, tz), i, f }; }
  piso(i, f, d, conRampa = true) { const j = (i + 1) % this.n; let y = mez(this.y[i], this.y[j], f) + mez(this.bk[i], this.bk[j], f) * lim(d, -this.hw[i], this.hw[i]); if (conRampa && this.rampas.length) { const s = (i + f) * this.paso; for (const r of this.rampas) { const e = this.ds(s, r.s); if (e >= 0 && e <= r.l && Math.abs(d - r.d) < r.w) y += r.a * Math.pow(e / r.l, 1.25); } } return y; }
  /* dónde estoy: busca cerca de la última muestra (h). o se reutiliza para no generar basura */
  ubica(x, z, h, o = {}) {
    const n = this.n; let m = 1e18, b = h;
    if (h < 0) { for (let i = 0; i < n; i++) { const dx = this.x[i] - x, dz = this.z[i] - z, q = dx * dx + dz * dz; if (q < m) { m = q; b = i; } } }
    else for (let q = -9; q <= 9; q++) { const i = (h + q + n) % n, dx = this.x[i] - x, dz = this.z[i] - z, e = dx * dx + dz * dz; if (e < m) { m = e; b = i; } }
    let t = ((x - this.x[b]) * this.tx[b] + (z - this.z[b]) * this.tz[b]) / this.paso; let i = b; if (t < 0) { i = (b + n - 1) % n; t += 1; } t = lim(t, 0, 1); const j = (i + 1) % n;
    const px = mez(this.x[i], this.x[j], t), pz = mez(this.z[i], this.z[j], t), tx = mez(this.tx[i], this.tx[j], t), tz = mez(this.tz[i], this.tz[j], t);
    o.b = b; o.i = i; o.f = t; o.s = (i + t) * this.paso; o.d = -(x - px) * tz + (z - pz) * tx; o.dist = Math.sqrt(m); o.tx = tx; o.tz = tz; return o;
  }
  lejos(x, z, salto = 2) { let m = 1e18, b = 0; for (let i = 0; i < this.n; i += salto) { const dx = this.x[i] - x, dz = this.z[i] - z, q = dx * dx + dz * dz; if (q < m) { m = q; b = i; } } return [Math.sqrt(m), b]; }
}
