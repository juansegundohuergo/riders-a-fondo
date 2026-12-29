/* Ruido de valores 2D, compartido por el terreno y los materiales. */
export const hs = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const ruido = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), m = (p, q, w) => p + (q - p) * w; return m(m(hs(a, b), hs(a + 1, b), s), m(hs(a, b + 1), hs(a + 1, b + 1), s), t) * 2 - 1; };
