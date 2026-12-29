/* Motor de la carrera: manejo, derrape, objetos, rivales y puestos. Sin gráficos ni sonido:
   avisa todo por eventos. Cada teléfono manda sobre sus karts (this.mios); los demás llegan por la red. */
import { Trazado, lim, mez, vuelta, azar, PI2 } from './trazado.js';
import { PISTAS } from './pistas.js';

/* vel, ace, man, peso: 1 es lo normal */
export const CORR = {
  agus:     { n: 'Agus',     k: 'La Bandeja',   c: '#8fb4ff', vel: 1.000, ace: 1.00, man: 1.05, peso: 1.00 },
  nacho:    { n: 'Nacho',    k: 'La Bañadera',  c: '#ff9166', vel: 1.022, ace: .86,  man: .95,  peso: 1.30 },
  benja:    { n: 'Benja',    k: 'El Carrito',   c: '#5fe08e', vel: .990,  ace: 1.12, man: 1.04, peso: .95 },
  alfre:    { n: 'Alfre',    k: 'La Norte',     c: '#ffd451', vel: 1.012, ace: 1.06, man: .98,  peso: .90 },
  mateo:    { n: 'Mateo',    k: 'El Jacob',     c: '#c5a2ff', vel: 1.028, ace: .90,  man: .97,  peso: 1.15 },
  juanse:   { n: 'Juanse',   k: 'La Mesa',      c: '#f2d79a', vel: 1.006, ace: 1.02, man: 1.00, peso: 1.05 },
  tornillo: { n: 'Tornillo', k: 'La Croc',      c: '#59d6c8', vel: .978,  ace: 1.24, man: 1.10, peso: .72 },
  huanaco:  { n: 'Huanaco',  k: 'El Fardo',     c: '#e6a45c', vel: 1.034, ace: .82,  man: .92,  peso: 1.22 },
};
export const IDS = Object.keys(CORR);
/* pr: qué tan seguido sale según el puesto (primero, medio, último) */
export const OBJ = {
  mate:    { n: 'Mate',               pr: [26, 26, 14] },
  termo:   { n: 'Termo',              pr: [0, 13, 26], cant: 3 },
  burger:  { n: 'Hamburguesa',        pr: [18, 24, 8] },
  burgers: { n: 'Hamburguesas x3',    pr: [0, 13, 10], cant: 3 },
  jabon:   { n: 'Jabón',              pr: [40, 12, 3] },
  huanaco: { n: 'Huanaco suelto',     pr: [0, 18, 12] },
  audio:   { n: 'Audio de 4:37',      pr: [7, 10, 7] },
  visto:   { n: 'Clavar el visto',    pr: [9, 8, 4] },
  porque:  { n: '¡PORQUEEEE!',        pr: [0, 2, 9] },
  sudes:   { n: 'La Sudestada',       pr: [0, 3, 8] },
  medalla: { n: 'Modo Hyrox',         pr: [0, 3, 12] },
  jacob:   { n: 'Jacob maneja solo',  pr: [0, 0, 14] },
};
export const NIVEL = { tranqui: { n: 'Tranqui', v: 25.5, bot: .9, hab: .45 }, picante: { n: 'Picante', v: 29.5, bot: .965, hab: .75 }, fondo: { n: 'A fondo', v: 33, bot: 1, hab: 1 } };
export const CARGA = [.85, 1.85, 3.05];
const TURBO = [0, .6, 1.05, 1.7], G = 27, ACC = 24, R = 1.15;
export const LARGADA = 4.2;

export class Carrera {
  /* o: {pista, nivel, vueltas, corr:[{id,u,n,bot}], mios:Set|null, semilla, objetos, sesion, al} */
  constructor(o) {
    this.o = o; this.def = PISTAS[o.pista]; this.T = o.trazado || new Trazado(this.def); this.niv = NIVEL[o.nivel || 'picante']; this.vueltas = o.vueltas || this.def.vueltas; this.al = o.al || (() => {}); this.rnd = azar(o.semilla || 1); this.t = -LARGADA; this.cta = 9; this.proy = []; this.nid = 0; this.ses = o.sesion || 'x'; this.nubes = []; this.termino = 0;
    const T = this.T; this.cajas = T.cajas.map(c => ({ ...c, off: 0 }));
    this.K = o.corr.map((c, i) => this._nuevo(c, i)); this.orden = this.K.slice(); this.tr = this._trafico(); this._mueveTrafico();
    this._puestos();
  }
  _nuevo(c, i) {
    const T = this.T, st = CORR[c.id], fila = -6 - i * 3.6, d = i % 2 ? 3 : -3, p = T.punto(fila, d);
    return { i, id: c.id, u: c.u, bot: !!c.bot, nom: c.n || st.n, st, mio: !this.o.mios || this.o.mios.has(i), x: p.x, y: p.y, z: p.z, h: p.h, m: p.h, v: 0, vy: 0, suelo: true, aire: 0, stv: 0, inc: 0, q: { b: p.i, i: p.i, f: p.f, s: (fila + T.L) % T.L, d, tx: 0, tz: 1 }, prog: fila, pas: fila, vta: 0, fuera: false,
      der: 0, carga: 0, niv: 0, turbo: 0, fza: 0, truco: 0, salto: 0, trompo: 0, trompoT: 0, inv: 0, chico: 0, star: 0, jacob: 0, visto: 0, audio: 0, reb: 0, resc: 0, chp: 0,
      item: null, cant: 0, rul: 0, arr: 0, pItem: false, pDer: false, gas0: null, fin: 0, tv: [], t0v: 0, best: 0, puesto: i + 1, espera: 0, pref: (this.rnd() - .5) * 3, prefT: 0, inp: { st: 0, gas: false, fre: false, der: false, item: false, atras: false }, rx: 0, ry: 0, rz: 0, rh: 0, ult: 0, suerte: this.rnd() };
  }
  ev(t, d) { this.al(t, d); }
  invul(k) { return k.inv > 0 || k.star > 0 || k.jacob > 0 || k.visto > 0 || k.resc > 0; }

  paso(dt, humano) {
    this.t += dt; const seg = Math.ceil(-this.t); if (this.t < 0 && seg < this.cta && seg <= 3) { this.cta = seg; this.ev('cuenta', { n: seg }); } if (this.t >= 0 && this.cta > 0) { this.cta = 0; this.ev('largada', {}); }
    this._mueveTrafico();
    for (const k of this.K) {
      if (!k.mio) { this._remoto(k, dt); continue; }
      if (k.bot || k.fin || k.jacob > 0) this._ia(k, dt); if (!k.bot && !k.fin) { const h = humano || {}; if (k.jacob > 0) { k.inp.item = false; } else Object.assign(k.inp, h); }
      this._fisica(k, dt);
    }
    this._choques(); this._cajas(dt); this._proyectiles(dt); this._nubes(dt); this._puestos();
  }

  /* —— manejo —— */
  _fisica(k, dt) {
    const T = this.T, I = k.inp, def = this.def, q = k.q;
    for (const c of ['turbo', 'inv', 'chico', 'star', 'visto', 'audio', 'chp']) if (k[c] > 0) k[c] = Math.max(0, k[c] - dt);
    if (k.jacob > 0) { k.jacob = Math.max(0, k.jacob - dt); if (!k.jacob) { k.turbo = Math.max(k.turbo, .8); k.fza = 2; k.inv = 1; this.ev('jacobfin', { k: k.i }); } }
    if (k.resc > 0) { this._rescate(k, dt); return; }
    const larg = this.t < 0;
    if (larg) { /* turbo de largada: apretar justo después del 1 */ const a = I.der || (I.gas && I.toque); if (a && k.gas0 === null) k.gas0 = this.t; if (!a && !k.bot) k.gas0 = null; k.v = 0; k.pDer = I.der; return; }
    if (k.gas0 !== undefined) { if (k.gas0 !== null) { if (k.gas0 > -1.02) { k.turbo = 1.3; k.fza = 2; this.ev('largo', { k: k.i, ok: 1 }); } else { k.trompoT = .9; k.trompo = .9; k.ahogo = 1; this.ev('largo', { k: k.i, ok: 0 }); } } k.gas0 = undefined; }
    this._item(k, I, dt);
    const mal = k.trompo > 0; if (mal) { k.trompo = Math.max(0, k.trompo - dt); if (!k.trompo) { k.inv = k.ahogo ? 0 : 1.7; k.ahogo = 0; } }
    const nv = this.niv.v, banq = Math.abs(q.d) > T.hw[q.b] + .3, sup = T.sup[q.b], libre = k.turbo > 0 || k.star > 0 || k.jacob > 0;
    let vm = nv * k.st.vel * (k.bot && !k.fin ? this._goma(k) : 1) * (k.fin ? .8 : 1);
    if (banq && k.suelo && !libre) vm *= def.id === 'palermo' ? .74 : .56; if (k.chico > 0) vm *= .74; if (k.chp > 0 && !libre) vm *= .66; if (k.bot && k.audio > 0) vm *= .9;
    if (k.jacob > 0) vm *= 1.42; else if (k.turbo > 0) vm *= 1.2 + .05 * k.fza; else if (k.star > 0) vm *= 1.17;
    if (mal) { k.v *= Math.exp(-(k.ahogo ? 6 : 2.6) * dt); }
    else if (I.gas) { if (k.v < vm) k.v = Math.min(vm, k.v + (ACC * k.st.ace * Math.max(.07, 1 - Math.max(0, k.v) / vm) + (k.turbo > 0 || k.jacob > 0 ? 42 : k.v < 0 ? 20 : 0)) * dt); else k.v -= (k.v - vm) * (banq ? 3.4 : 1.9) * dt; }
    else k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), 9 * dt);
    if (I.fre && !mal) k.v = Math.max(-8, k.v - (k.v > 0 ? 40 : 14) * dt);
    /* dirección y derrape */
    k.stv += ((mal ? 0 : I.st) - k.stv) * Math.min(1, dt * 13);
    const apr = I.der && !k.pDer; k.pDer = I.der;
    if (apr && !mal) { if (k.suelo) { k.vy = 5.2; k.suelo = false; k.y += .02; k.salto = 1; this.ev('salto', { k: k.i }); } else if (k.aire > .12 && !k.truco && k.vol) { k.truco = 1; this.ev('truco', { k: k.i }); } }
    if (I.der && !k.der && !mal && k.v > nv * .42 && Math.abs(I.st) > .28 && (k.salto || k.suelo)) { k.der = Math.sign(I.st); k.carga = 0; k.niv = 0; }
    if (k.der) {
      if (k.suelo) k.carga += dt * (.72 + .5 * Math.max(0, k.stv * k.der)); let n = 0; while (n < 3 && k.carga >= CARGA[n]) n++; if (n !== k.niv) { k.niv = n; this.ev('chispa', { k: k.i, n }); }
      if (!I.der || mal || k.v < nv * .3) { if (!mal && k.niv && k.v > nv * .3) { k.turbo = Math.max(k.turbo, TURBO[k.niv]); k.fza = k.niv; this.ev('mini', { k: k.i, n: k.niv }); } k.der = 0; k.carga = 0; k.niv = 0; }
    }
    const av = Math.abs(k.v), fv = Math.min(1, av / 8) * (1 - .24 * Math.min(1, av / nv)) * Math.sign(k.v || 1); let w;
    if (k.der) w = -k.der * (.98 + .74 * k.stv * k.der) * k.st.man; else w = -k.stv * 1.62 * k.st.man * fv; if (!k.suelo) w *= .45; if (k.jacob > 0) w = -k.stv * 2.6;
    k.h = vuelta(k.h + w * dt);
    const ag = k.der ? 3.5 : sup === 1 && !banq ? 2.4 : sup === 2 ? 6 : 9.5, df = vuelta(k.h - k.m); k.m = vuelta(k.m + df * (1 - Math.exp(-(k.suelo ? ag : 1.2) * dt)));
    const x0 = k.x, z0 = k.z; k.x += Math.sin(k.m) * k.v * dt; k.z += Math.cos(k.m) * k.v * dt; T.ubica(k.x, k.z, q.b, q);
    /* bordes */
    const der = q.d > 0, sg = der ? 1 : -1, l = (der ? T.ld[q.b] : T.li[q.b]) - .9, ab = der ? T.abD[q.b] : T.abI[q.b];
    if (Math.abs(q.d) > l && !ab) {
      const e = Math.abs(q.d) - l; k.x += q.tz * e * sg; k.z -= q.tx * e * sg; let vx = Math.sin(k.m) * k.v, vz = Math.cos(k.m) * k.v; const nx = -q.tz * sg, nz = q.tx * sg, vn = vx * nx + vz * nz;
      if (vn > 0) { vx -= nx * vn * 1.32; vz -= nz * vn * 1.32; const s = Math.sign(k.v), v2 = Math.hypot(vx, vz); k.m = Math.atan2(vx * s, vz * s); k.v = s * v2 * (vn > 9 ? .8 : 1 - Math.min(.03, vn * .004)); k.h = vuelta(k.h + vuelta(k.m - k.h) * .4); if (vn > 7) { this.ev('pared', { k: k.i, f: vn }); if (k.der && vn > 13) { k.der = 0; k.carga = 0; k.niv = 0; } } else if (vn > 1.5) this.ev('roce', { k: k.i }); }
      T.ubica(k.x, k.z, q.b, q);
    }
    /* altura */
    const vacio = T.hue[q.b] || (Math.abs(q.d) > l + 1.6 && ab), g = vacio ? -99 : T.piso(q.i, q.f, q.d); k.g = g;
    const vy1 = k.vy - G * dt, yf = k.y + vy1 * dt;
    if (k.suelo ? g >= yf - .32 : g >= yf) { const eraAire = !k.suelo; if (eraAire) { if (k.aire > .3 || k.vy < -7) this.ev('cae', { k: k.i, f: Math.min(1, -k.vy / 14), p: q.sup }); if (k.truco && k.vol) { k.turbo = Math.max(k.turbo, .85); k.fza = 2; this.ev('mini', { k: k.i, n: 2 }); } k.truco = 0; k.vol = 0; } const vg = (g - k.y) / dt; k.vy = eraAire ? 0 : lim(mez(k.vy, vg, .5), -12, 12); k.y = g; k.suelo = true; k.aire = 0; k.salto = eraAire ? 0 : k.salto; }
    else { if (k.suelo && !k.salto) { k.vol = 1; this.ev('vuela', { k: k.i }); } k.suelo = false; k.vy = Math.max(-34, vy1); k.y += k.vy * dt; k.aire += dt; }
    if (k.y < T.agua - 1.2 || k.y < T.y[q.b] - 9) { this.ev('agua', { k: k.i }); this._pierde(k); k.resc = 2.6; k.v = 0; k.der = 0; k.turbo = 0; k.trompo = 0; let i = q.b; for (let a = 0; a < 60 && (T.hue[i] || T.hue[(i + 3) % T.n]); a++) i = (i + T.n - 1) % T.n; if (T.hue[q.b] || T.hue[(q.b + T.n - 6) % T.n]) i = (i + 9 + Math.round(12 / T.paso)) % T.n; if (T.hue[i]) i = (i + 14) % T.n; k.ri = i; return; }
    /* piso: aceleradores y charcos */
    if (k.suelo) { for (const p of T.pads) { if (Math.abs(T.ds(q.s, p.s)) < p.l && Math.abs(q.d - p.d) < p.w + .5) { if (k.turbo < .9) this.ev('pad', { k: k.i }); k.turbo = Math.max(k.turbo, 1.05); k.fza = 2; } } for (const c of def.charcos || []) if (Math.abs(T.ds(q.s, c[0] * T.L)) < 5 && Math.abs(q.d - c[1]) < 3) { if (k.chp <= 0) this.ev('charco', { k: k.i }); k.chp = .35; } }
    for (const o of this.tr) if (Math.abs(T.ds(q.s, o.s)) < o.ls + .8 && Math.abs(q.d - o.d) < o.ld + .75 && k.y - o.y < 2.6 && !this.invul(k) && k.trompo <= 0) this._golpe(k, 'trompo', o.t, -1);
    /* rebufo */
    if (av > nv * .8 && !k.turbo && k.suelo) { let r = false; for (const o of this.K) if (o !== k && !o.resc && o.v > nv * .7) { const dx = o.x - k.x, dz = o.z - k.z, a = dx * Math.sin(k.m) + dz * Math.cos(k.m), b = Math.abs(dx * Math.cos(k.m) - dz * Math.sin(k.m)); if (a > 2.5 && a < 13 && b < 1.7) r = true; } k.reb = r ? k.reb + dt : Math.max(0, k.reb - dt * 2); if (k.reb > 1.25) { k.reb = 0; k.turbo = 1; k.fza = 1; this.ev('rebufo', { k: k.i }); } } else k.reb = Math.max(0, k.reb - dt * 2);
    this._avance(k);
  }
  _avance(k) {
    const T = this.T, q = k.q, d = T.ds(q.s, ((k.prog % T.L) + T.L) % T.L); if (Math.abs(d) < 60) k.prog += d; k.contra = !k.fin && k.v > 4 && Math.cos(k.m) * q.tz + Math.sin(k.m) * q.tx < -.3;
    if (k.fin) return; const v = Math.floor(k.prog / T.L); if (v > k.vta) { k.vta = v; const tv = this.t - k.t0v; k.t0v = this.t; k.tv.push(tv); k.best = k.best ? Math.min(k.best, tv) : tv; if (v >= this.vueltas) { const ex = (k.prog - v * T.L) / Math.max(5, k.v); k.fin = Math.max(.01, this.t - ex); k.item = null; k.rul = 0; k.arr = 0; this.ev('llega', { k: k.i, t: k.fin, best: k.best }); } else this.ev('vuelta', { k: k.i, v: v + 1, t: tv }); }
  }
  _rescate(k, dt) { const T = this.T, i = k.ri, a = 2.6; k.resc = Math.max(0, k.resc - dt); const y = T.piso(i, 0, 0), u = 1 - k.resc / a; const e = lim((u - .25) / .5, 0, 1), s = e * e * (3 - 2 * e); if (k.rx0 === undefined) { k.rx0 = k.x; k.ry0 = Math.max(k.y, T.agua); k.rz0 = k.z; } k.x = mez(k.rx0, T.x[i], s); k.z = mez(k.rz0, T.z[i], s); k.y = u > .78 ? mez(y + 6, y + .3, (u - .78) / .22) : mez(k.ry0, y + 6, Math.min(1, u / .45)); k.h = k.m = T.rumbo[i]; T.ubica(k.x, k.z, i, k.q); if (!k.resc) { k.rx0 = undefined; k.y = y; k.v = 0; k.vy = 0; k.suelo = true; k.inv = 2; k.stv = 0; T.ubica(T.x[i], T.z[i], i, k.q); this._avance(k); this.ev('vuelve', { k: k.i }); } }
  _pierde(k) { if (k.arr || k.item) { k.item = null; k.cant = 0; k.arr = 0; } }
  _golpe(k, como, con, de) { if (this.invul(k) || k.trompo > 0) return false; k.trompoT = k.trompo = como === 'vuelo' ? 1.55 : 1.15; k.como = como; k.der = 0; k.carga = 0; k.niv = 0; k.turbo = 0; k.reb = 0; if (como === 'vuelo') { k.vy = 10; k.suelo = false; k.salto = 1; k.v *= .25; } else k.v *= .55; if (k.arr) { k.item = null; k.cant = 0; k.arr = 0; } this.ev('golpe', { k: k.i, como, con, de }); return true; }
  _choques() {
    const K = this.K; for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) { const p = K[a], q = K[b]; if ((!p.mio && !q.mio) || p.resc > 0 || q.resc > 0 || p.visto > 0 || q.visto > 0) continue; const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 > 4 * R * R || Math.abs(p.y - q.y) > 1.8) continue; const d = Math.sqrt(d2) || .01, nx = dx / d, nz = dz / d, e = 2 * R - d;
      const fp = p.star > 0 || p.jacob > 0, fq = q.star > 0 || q.jacob > 0; if (fp && !fq && q.mio) this._golpe(q, 'vuelo', p.jacob > 0 ? 'jacob' : 'medalla', p.i); if (fq && !fp && p.mio) this._golpe(p, 'vuelo', q.jacob > 0 ? 'jacob' : 'medalla', q.i);
      const wp = p.st.peso * (p.chico > 0 ? .4 : 1) * (fp ? 6 : 1), wq = q.st.peso * (q.chico > 0 ? .4 : 1) * (fq ? 6 : 1), sp = q.mio ? wq / (wp + wq) : 1, sq = p.mio ? wp / (wp + wq) : 1; const rel = (Math.sin(p.m) * p.v - Math.sin(q.m) * q.v) * nx + (Math.cos(p.m) * p.v - Math.cos(q.m) * q.v) * nz;
      const emp = (k, s, sx) => { if (!k.mio) return; k.x += nx * sx * e * s; k.z += nz * sx * e * s; if (rel > 0) { const j = Math.min(rel, 14) * s * .9; const vx = Math.sin(k.m) * k.v + nx * sx * j, vz = Math.cos(k.m) * k.v + nz * sx * j, sg = Math.sign(k.v || 1); k.v = sg * Math.hypot(vx, vz); if (Math.abs(k.v) > 1) k.m = Math.atan2(vx * sg, vz * sg); } }; emp(p, sp, -1); emp(q, sq, 1); if (rel > 3) this.ev('toque', { a: p.i, b: q.i, f: rel }); }
  }

  /* —— objetos —— */
  _cajas(dt) { if (this.o.objetos === false) return; for (const c of this.cajas) { if (c.off > 0) { c.off -= dt; continue; } for (const k of this.K) { if (!k.mio || k.resc > 0) continue; const dx = k.x - c.x, dz = k.z - c.z; if (dx * dx + dz * dz < 4.4 && Math.abs(k.y - c.y) < 3) { c.off = 4.5; this.ev('caja', { c: c.i, k: k.i }); if (!k.item && !k.rul && !k.fin) { k.rul = 2.1; k.ruT = 0; } break; } } } }
  sortea(k) { const n = this.K.length, p = n > 1 ? (k.puesto - 1) / (n - 1) : .5; let tot = 0; const w = []; for (const t in OBJ) { const a = OBJ[t].pr; let v = p < .5 ? mez(a[0], a[1], p * 2) : mez(a[1], a[2], p * 2 - 1); if (n === 1 && t !== 'mate' && t !== 'termo') v = 0; if ((t === 'sudes' || t === 'porque') && (this.t < 25 || this.t - (this['u' + t] || -99) < 22)) v = 0; if (t === 'visto' && !this.K.some(o => o !== k && o.item)) v *= .2; w.push([t, v]); tot += v; } let r = Math.random() * tot; for (const [t, v] of w) if ((r -= v) <= 0) return t; return 'mate'; }
  _item(k, I, dt) {
    if (k.rul > 0) { k.rul -= dt; if (I.item && !k.pItem && k.rul < 1.5) k.rul = 0; if (k.rul <= 0) { k.rul = 0; const t = this.sortea(k); k.item = t === 'burgers' ? 'burger' : t === 'termo' ? 'mate' : t; k.cant = OBJ[t].cant || 1; k.espera = 1.2 + Math.random() * 3.5; k.esp0 = this.t; this.ev('tiene', { k: k.i, t: k.item, c: k.cant }); } k.pItem = I.item; return; }
    const apr = I.item && !k.pItem, sue = !I.item && k.pItem; k.pItem = I.item; if (!k.item || k.trompo > 0) return;
    /* hamburguesa y jabón: apretado queda atrás como escudo, al soltar sale */
    if (k.item === 'burger' || k.item === 'jabon') { if (apr) { k.arr = 1; k.arrT = this.t; } if (k.arr && sue) { k.arr = 0; this.usa(k, I.atras); } return; }
    if (apr) this.usa(k, I.atras);
  }
  usa(k, atras) {
    const t = k.item; if (!t) return; k.cant--; if (k.cant <= 0) { k.item = null; k.cant = 0; } const d = { k: k.i, t };
    if (t === 'mate') { k.turbo = Math.max(k.turbo, 1.35); k.fza = 3; }
    else if (t === 'burger' || t === 'huanaco' || t === 'jabon') { const ad = t === 'jabon' ? !!I_ade(k) : !atras, h = ad ? k.h : k.h + Math.PI, e = t === 'jabon' && !ad ? 2.3 : 2.4; d.p = { id: this.ses + this.nid++, t, x: k.x + Math.sin(h) * e, y: k.y + .5, z: k.z + Math.cos(h) * e, a: h, v: t === 'jabon' ? (ad ? 22 : 0) : t === 'huanaco' ? this.niv.v * 1.42 : this.niv.v * 1.5 + (ad ? Math.max(0, k.v) * .2 : 0), b: k.q.b, de: k.i }; this._lanza(d.p); }
    else if (t === 'visto') { k.visto = 4.5; const c = this.K.filter(o => o !== k && o.item && !o.fin); if (c.length) { const o = c[Math.random() * c.length | 0]; d.a = o.i; d.r = o.item; d.rc = o.cant; k.item = o.item; k.cant = o.cant; k.espera = 2; k.esp0 = this.t; if (o.mio) { this._pierde(o); } } }
    else if (t === 'medalla') { k.star = 7; k.trompo = 0; k.chico = 0; } else if (t === 'jacob') { k.jacob = 4.6; k.der = 0; k.chico = 0; k.trompo = 0; }
    else if (t === 'sudes') { const l = this.orden.find(o => !o.fin) || this.orden[0]; d.a = l.i; this._nube(d); } else if (t === 'porque') this._porque(d); else if (t === 'audio') this._audio(d);
    this.ev('usa', d);
  }
  _porque(d) { this.uporque = this.t; const yo = this.K[d.k]; for (const k of this.K) if (k !== yo && k.mio && !this.invul(k) && !k.fin) { k.chico = 4 + (8 - k.puesto) * .35; k.v *= .6; k.der = 0; k.carga = 0; k.niv = 0; k.turbo = 0; this._pierde(k); } }
  _audio(d) { const yo = this.K[d.k]; for (const k of this.K) if (k !== yo && k.mio && k.puesto < yo.puesto && !k.fin) k.audio = 4.37; if (yo.puesto === 1) for (const k of this.K) if (k !== yo && k.mio && k.puesto === 2 && !k.fin) k.audio = 4.37; }
  _nube(d) { this.usudes = this.t; this.nubes.push({ a: d.a, de: d.k, t: 0, x: this.K[d.a].x, y: 0, z: this.K[d.a].z, ya: 0 }); }
  _nubes(dt) { for (const n of this.nubes) { n.t += dt; const k = this.K[n.a]; if (n.t < 2.6) { n.x = k.x; n.y = k.y; n.z = k.z; } if (n.t > 2.6 && !n.ya) { n.ya = 1; this.ev('ola', { a: n.a, x: n.x, y: n.y, z: n.z }); for (const o of this.K) if (o.mio && Math.hypot(o.x - n.x, o.z - n.z) < 6.5) this._golpe(o, 'vuelo', 'sudes', n.de); } } this.nubes = this.nubes.filter(n => n.t < 3.6); }
  _lanza(p) { p.vida = p.t === 'jabon' ? 60 : p.t === 'huanaco' ? 9 : 8; p.edad = 0; p.reb = 0; p.q = { b: p.b }; this.T.ubica(p.x, p.z, p.b, p.q); this.proy.push(p); if (this.proy.length > 40) { const i = this.proy.findIndex(q => q.t === 'jabon'); this.proy.splice(Math.max(0, i), 1); } }
  saca(id, x) { const i = this.proy.findIndex(p => p.id === id); if (i >= 0) { const p = this.proy[i]; this.proy.splice(i, 1); this.ev('rompe', { x: p.x, y: p.y, z: p.z, t: p.t, x2: x }); } }
  _proyectiles(dt) {
    const T = this.T; for (const p of this.proy.slice()) {
      p.edad += dt; p.vida -= dt; if (p.vida <= 0) { this.saca(p.id); continue; }
      if (p.t === 'huanaco') { /* corre por la pista hasta el próximo de adelante */ let m = null, md = 1e9; const due = this.K[p.de], s = p.q.s; for (const k of this.K) { if (k === due || k.fin || k.resc > 0 || k.visto > 0) continue; const e = T.ds(k.q.s, s); if (e > -3 && e < md) { md = e; m = k; } } let a; if (m && md < 26) a = Math.atan2(m.x - p.x, m.z - p.z); else { const c = T.punto(s + 12, T.lin[T.idx(s + 12) | 0] * .5); a = Math.atan2(c.x - p.x, c.z - p.z); } p.a = vuelta(p.a + lim(vuelta(a - p.a), -5 * dt, 5 * dt)); }
      if (p.v > 0) {
        p.x += Math.sin(p.a) * p.v * dt; p.z += Math.cos(p.a) * p.v * dt; T.ubica(p.x, p.z, p.q.b, p.q); const q = p.q, der = q.d > 0, l = (der ? T.ld[q.b] : T.li[q.b]) - .5;
        if (Math.abs(q.d) > l) { if (der ? T.abD[q.b] : T.abI[q.b]) { this.saca(p.id); continue; } const sg = der ? 1 : -1, e = Math.abs(q.d) - l; p.x += q.tz * e * sg; p.z -= q.tx * e * sg; if (p.t === 'burger') { const h = Math.atan2(q.tx, q.tz); p.a = vuelta(2 * h - p.a); if (++p.reb > 5) { this.saca(p.id); continue; } this.ev('rebota', { x: p.x, z: p.z }); } }
        if (T.hue[q.b]) { if (p.t !== 'huanaco') { this.saca(p.id); continue; } } else p.y = T.piso(q.i, q.f, q.d) + .5; if (p.t === 'jabon' && p.edad > .9) p.v = 0;
      }
      for (const k of this.K) { if (!k.mio || k.resc > 0 || (k.i === p.de && p.edad < (p.t === 'jabon' ? .8 : .45))) continue; const dx = p.x - k.x, dz = p.z - k.z, r = p.t === 'jabon' ? 2.4 : 3.2; if (dx * dx + dz * dz > r || Math.abs(p.y - k.y) > 2) continue; if (k.visto > 0) continue;
        const atras = dx * Math.sin(k.h) + dz * Math.cos(k.h) < 0; if (k.arr && atras && p.v > 0) { k.arr = 0; k.pItem = true; k.cant--; if (k.cant <= 0) { k.item = null; k.cant = 0; } this.ev('escudo', { k: k.i, id: p.id }); } else this._golpe(k, p.t === 'huanaco' ? 'vuelo' : 'trompo', p.t, p.de); this.ev('pum', { id: p.id, k: k.i }); this.saca(p.id, 1); break; }
      /* un proyectil rompe al jabón */
      if (p.v > 0 && p.t !== 'jabon') for (const o of this.proy) if (o.t === 'jabon' && o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 1.5) { this.saca(o.id); if (p.t === 'burger') this.saca(p.id); break; }
    }
  }

  /* —— tránsito: depende sólo del reloj, así todos ven lo mismo —— */
  _trafico() { const L = this.T.L, o = []; if (this.o.trafico === false) return o; for (const d of this.def.trafico || []) for (let i = 0; i < d.n; i++) o.push(d.t === 'huanaco' ? { t: d.t, base: d.s * L + i * 5, i, per: d.per, s: 0, d: 0, ls: .9, ld: 1.1, y: 0, dir: 1 } : { t: d.t, base: (i + .55) / d.n * L, v: d.v, d: d.d, s: 0, ls: d.t === 'colectivo' ? 3.7 : 2.2, ld: d.t === 'colectivo' ? 1.25 : 1, y: 0 }); return o; }
  _mueveTrafico() { const T = this.T, t = Math.max(0, this.t); for (const o of this.tr) { if (o.t === 'huanaco') { const u = ((t + o.i * 1.15) / o.per) % 2, a = u % 1, A = 12.5, e = lim(a / .62, 0, 1); o.dir = u < 1 ? 1 : -1; o.anda = e < 1; o.d = (u < 1 ? mez(-A, A, e) : mez(A, -A, e)); o.s = o.base; const i = T.idx(o.s) | 0; o.d = lim(o.d, -T.li[i] - 1.5, T.ld[i] + 1.5); } else o.s = (o.base + o.v * t) % T.L; const p = T.punto(o.s, o.d); o.x = p.x; o.y = p.y; o.z = p.z; o.h = p.h; } }

  /* —— rivales —— */
  _goma(k) { let r = -1e9; for (const o of this.K) if (!o.bot) r = Math.max(r, o.prog); if (r < -1e8) return this.niv.bot * (.985 + k.suerte * .03); const g = k.prog - r; const f = g > 0 ? 1 - Math.min(.11, g / 900) : 1 + Math.min(.075, -g / 1500); return this.niv.bot * f * (.985 + k.suerte * .03); }
  _ia(k, dt) {
    const T = this.T, I = k.inp, q = k.q, v = Math.max(6, k.v), n = T.n, hab = k.bot ? this.niv.hab : 1; I.gas = true; I.fre = false; I.atras = false;
    if (this.t < 0) { if (k.gas0 === null && this.t > -.95 && k.suerte < hab * .6) k.gas0 = this.t; I.der = false; return; }
    if ((k.prefT -= dt) < 0) { k.prefT = 1.5 + Math.random() * 3; k.pref = (Math.random() - .5) * 4.4; }
    const la = 7 + v * .42, i1 = T.idx(q.s + la) | 0; let d = lim(T.lin[i1] * (.55 + .4 * hab) + k.pref, -T.hw[i1] + 1.4, T.hw[i1] - 1.4);
    /* esquiva lo que tiene adelante */
    const evita = (s, od, an, dist) => { const e = T.ds(s, q.s); if (e > 0 && e < dist && Math.abs(od - q.d) < an) d = q.d >= od ? Math.min(od + an + .6, T.hw[i1] - .8) : Math.max(od - an - .6, -T.hw[i1] + .8), k._ev = 1; };
    k._ev = 0; if (k.jacob <= 0 && k.star <= 0) { if (hab > .3) for (const o of this.tr) evita(o.s, o.t === 'huanaco' ? o.d + (o.anda ? o.dir * 3 : 0) : o.d, o.t === 'huanaco' ? 2.6 : 2.5, o.t === 'huanaco' ? 22 : 16); for (const p of this.proy) if (p.t === 'jabon' && p.v === 0) evita(p.q.s, p.q.d, 1.8, 20 * hab); for (const c of this.def.charcos || []) evita(c[0] * T.L, c[1], 3.2, 24); for (const o of this.K) if (o !== k && o.v < k.v - 2) evita(o.q.s, o.q.d, 2, 9); }
    if (k.rul === 0 && !k.item && !k._ev) for (const c of this.cajas) { const e = T.ds(c.s, q.s); if (c.off <= 0 && e > 4 && e < 26 && Math.abs(c.d - q.d) < 3.5) { d = c.d; break; } }
    const p = T.punto(q.s + la, d), a = vuelta(Math.atan2(p.x - k.x, p.z - k.z) - k.h), ce = vuelta(Math.atan2(p.x - k.x, p.z - k.z) - k.m);
    let c = 0, cm = 0; const N = Math.round(v * .75 / T.paso); for (let j = 2; j < N; j++) { const w = T.k[(q.b + j) % n]; c += w; if (Math.abs(w) > Math.abs(cm)) cm = w; } c /= Math.max(1, N - 2);
    if (k.der) { I.st = lim(k.der * -.25 + -ce * 2.6, -1, 1); const sale = Math.abs(c) < .0095 || Math.sign(-c) !== k.der || ce * -k.der < -.42; I.der = !(sale || (k.niv >= 2 && Math.abs(c) < .016) || k.niv === 3); }
    else { I.st = lim(-a * 2.7, -1, 1); I.der = false; if (k.suelo && k.jacob <= 0 && k.trompo <= 0 && Math.abs(c) > .0165 && Math.abs(T.k[(q.b + 4) % n]) > .009 && hab > .4 + (k.suerte - .5) * .3 && !k.fin && v > this.niv.v * .6 && Math.abs(q.d) < T.hw[q.b]) { I.der = true; I.st = -Math.sign(c); } }
    const max = 1.42 * k.st.man / Math.max(.001, Math.abs(cm)); if (!k.der && k.v > max * 1.12) I.gas = false; if (Math.abs(a) > 1.15 && k.v > 13) I.fre = true;
    if (k.v < 1.5 && this.t > 3 && k.trompo <= 0) { k.atasc = (k.atasc || 0) + dt; if (k.atasc > 1.6) { k.h = k.m = T.rumbo[q.b]; k.x = T.x[q.b]; k.z = T.z[q.b]; k.atasc = 0; T.ubica(k.x, k.z, q.b, q); } } else k.atasc = 0;
    /* objetos */
    if (k.bot && k.item && !k.fin) { k.espera -= dt; let u = false; const t = k.item; if (k.espera <= 0) { if (t === 'mate' || t === 'medalla') u = Math.abs(c) < .012; else if (t === 'burger') { u = this.K.some(o => { const e = T.ds(o.q.s, q.s); return o !== k && e > 3 && e < 34 && Math.abs(vuelta(Math.atan2(o.x - k.x, o.z - k.z) - k.h)) < .13; }) || this.t - k.esp0 > 13; } else if (t === 'jabon') u = this.K.some(o => { const e = T.ds(o.q.s, q.s); return o !== k && e < -3 && e > -16; }) || this.t - k.esp0 > 14; else if (t === 'visto') u = this.K.some(o => o !== k && o.item) || this.t - k.esp0 > 9; else u = true; }
      if (u) { if (t === 'burger' || t === 'jabon') { k.arr = 0; } this.usa(k, false); k.espera = .7 + Math.random() * 1.6; k.esp0 = this.t; } else if ((t === 'burger' || t === 'jabon') && hab > .7 && k.suerte > .4) k.arr = 1; } I.item = false;
  }

  /* —— puestos y final —— */
  _puestos() { this.orden.sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog); this.orden.forEach((k, i) => { if (k.puesto !== i + 1) { k.pAnt = k.puesto; k.puesto = i + 1; } }); }
  resultado() { this._puestos(); const L = this.T.L * this.vueltas; return this.orden.map(k => ({ i: k.i, id: k.id, u: k.u, n: k.nom, bot: k.bot, t: k.fin || this.t + Math.max(.4, (L - k.prog) / (this.niv.v * .93)), est: !k.fin, best: k.best })); }

  /* —— red —— */
  foto(k) { const r = v => Math.round(v * 100) / 100; return [k.i, r(k.x), r(k.y), r(k.z), r(k.h), r(k.m), r(k.v), r(k.prog), (k.der + 1) | k.niv << 2 | (k.suelo ? 16 : 0) | (k.arr ? 32 : 0) | (k.truco ? 64 : 0) | (k.trompo > 0 ? 128 : 0) | (k.inp.fre ? 256 : 0), r(k.turbo), r(k.trompo), r(k.star), r(k.chico), r(k.jacob), r(k.visto), k.item || 0, k.cant, r(k.resc), r(k.stv), r(k.fin), r(k.best), r(k.inv), r(k.audio)]; }
  recibe(f, atraso) { const k = this.K[f[0]]; if (!k || k.mio) return; const [, x, y, z, h, m, v, prog, b, turbo, trompo, star, chico, jacob, visto, item, cant, resc, stv, fin, best, inv, audio] = f; const a = Math.min(.35, atraso || 0); if (trompo > k.trompo + .3) k.trompoT = trompo; k.rx = x + Math.sin(m) * v * a; k.rz = z + Math.cos(m) * v * a; k.ry = y; k.rh = h; k.rm = m; k.ult = 0; if (Math.hypot(k.rx - k.x, k.rz - k.z) > 14) { k.x = k.rx; k.z = k.rz; k.y = y; k.h = h; this.T.ubica(k.x, k.z, -1, k.q); } Object.assign(k, { v, turbo, trompo, star, chico, jacob, visto, item: item || null, cant, resc, stv, best, inv, audio, der: (b & 3) - 1, niv: b >> 2 & 3, suelo: !!(b & 16), arr: b & 32 ? 1 : 0, truco: b & 64 ? 1 : 0 }); k.inp.fre = !!(b & 256); k.progR = prog + v * a; if (fin && !k.fin) { k.fin = fin; k.vta = this.vueltas; this.ev('llega', { k: k.i, t: fin, best }); } const vt = Math.floor(prog / this.T.L); if (vt > k.vta && !k.fin) { k.vta = vt; } }
  _remoto(k, dt) { k.ult += dt; for (const c of ['turbo', 'trompo', 'star', 'chico', 'jacob', 'visto', 'inv', 'audio']) if (k[c] > 0) k[c] = Math.max(0, k[c] - dt); if (k.rm === undefined || this.t < 0) return; const v = k.ult < .8 ? k.v : k.v * Math.max(0, 1 - (k.ult - .8)); k.rx += Math.sin(k.rm) * v * dt; k.rz += Math.cos(k.rm) * v * dt; const s = 1 - Math.exp(-dt * 11); k.x += Math.sin(k.rm) * v * dt; k.z += Math.cos(k.rm) * v * dt; k.x += (k.rx - k.x) * s; k.z += (k.rz - k.z) * s; k.h = vuelta(k.h + vuelta(k.rh - k.h) * s); k.m = k.rm; this.T.ubica(k.x, k.z, k.q.b, k.q); if (k.suelo && !k.resc) k.y = this.T.hue[k.q.b] ? k.ry : this.T.piso(k.q.i, k.q.f, k.q.d); else k.y += (k.ry - k.y) * s; k.prog += this.T.ds(k.q.s, ((k.prog % this.T.L) + this.T.L) % this.T.L); if (k.progR !== undefined && Math.abs(k.progR - k.prog) > 60) k.prog = k.progR; }
  /* eventos que manda otro teléfono */
  evento(t, d) {
    const k = this.K[d.k];
    if (t === 'usa') { if (d.p) this._lanza({ ...d.p }); else if (d.t === 'sudes') this._nube(d); else if (d.t === 'porque') this._porque(d); else if (d.t === 'audio') this._audio(d); else if (d.t === 'visto' && d.a !== undefined && this.K[d.a].mio) this._pierde(this.K[d.a]); this.ev('usa', { ...d, red: 1 }); }
    else if (t === 'pum') this.saca(d.id, 1); else if (t === 'caja') { const c = this.cajas[d.c]; if (c) c.off = 4.5; this.ev('caja', { ...d, red: 1 }); } else if (k) { if (t === 'golpe') { k.como = d.como; k.trompoT = k.trompo = d.como === 'vuelo' ? 1.55 : 1.15; } this.ev(t, { ...d, red: 1 }); }
  }
  /* uno se fue: lo toma la compu */
  adopta(i, mio) { const k = this.K[i]; if (!k || k.mio) return; k.bot = true; if (mio) { k.mio = true; k.vy = 0; k.gas0 = undefined; k.pItem = false; } }
}
const I_ade = k => k.inp.adelante;
