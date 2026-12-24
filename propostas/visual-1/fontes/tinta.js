// Pintura em pixels: tudo é feito numa tela de 640×360, a mesma grade do pixel art do jogo, e ampliado 3×.
export const W = 640, H = 360;
export const nova = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; return x; };
export const imagem = (src) => new Promise((ok, ruim) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ruim; i.src = src; });
const rgb = new Map(), cor = (c) => { let v = rgb.get(c); if (!v) { const n = parseInt(c.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; rgb.set(c, v); } return v; };
/** Acaso fixo: a mesma imagem sai igual toda vez. */
export const acaso = (x, y = 0, s = 0) => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647 | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Mancha suave, para desgaste. */
export function mancha(x, y, t, s = 0) { const a = Math.floor(x / t), b = Math.floor(y / t), u = x / t - a, v = y / t - b, k = (q) => q * q * (3 - 2 * q), m = (p, q, r) => p + (q - p) * r; return m(m(acaso(a, b, s), acaso(a + 1, b, s), k(u)), m(acaso(a, b + 1, s), acaso(a + 1, b + 1, s), k(u)), k(v)); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
/** Degradê de poucas cores, com pontilhado entre uma e outra. mole diz quanto da faixa é pontilhado. */
export const degrade = (cores, de, ate, mole = 0.6) => (x, y) => { const t = Math.min(0.9999, Math.max(0, (y - de) / (ate - de))) * (cores.length - 1), i = Math.floor(t), f = (t - i - 0.5) / mole + 0.5; return cores[i + (f > bayer(x, y) ? 1 : 0)]; };

/** Um desenho de um tom só, que depois recebe tinta. */
export class Molde {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); }
  em(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  static de(w, h, f) { const m = new Molde(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m.d[y * w + x] = f(x, y) ? 1 : 0; return m; }
  static da(ctx, corte = 118) { const { width: w, height: h } = ctx.canvas, a = ctx.getImageData(0, 0, w, h).data, m = new Molde(w, h); for (let i = 0; i < w * h; i++) m.d[i] = a[i * 4 + 3] > corte ? 1 : 0; return m; }
  /** Engorda n pixels e devolve com margem n em volta. */
  gordo(n, redondo = true) { const m = new Molde(this.w + 2 * n, this.h + 2 * n); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.d[y * this.w + x]) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (!redondo || i * i + j * j <= n * n + 1) m.d[(y + n + j) * m.w + x + n + i] = 1; return m; }
  menos(o, dx, dy) { return Molde.de(this.w, this.h, (x, y) => this.em(x, y) && !o.em(x - dx, y - dy)); }
  justo() { let a = this.w, b = this.h, c = -1, d = -1; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.d[y * this.w + x]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return c < 0 ? new Molde(1, 1) : Molde.de(c - a + 1, d - b + 1, (x, y) => this.em(x + a, y + b)); }
}
/** Pinta o molde. tinta é uma cor ou uma função (x, y) dentro da tela de destino; sem cor, não pinta. */
export function pintar(ctx, m, px, py, tinta) {
  px = Math.round(px); py = Math.round(py); const w = ctx.canvas.width, h = ctx.canvas.height, i = ctx.getImageData(0, 0, w, h), d = i.data;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (!m.d[y * m.w + x]) continue; const X = x + px, Y = y + py; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const c = typeof tinta === 'string' ? tinta : tinta(X, Y, d, (Y * w + X) * 4); if (!c) continue; const v = cor(c), k = (Y * w + X) * 4; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255; }
  ctx.putImageData(i, 0, 0);
}
/** Escurece o que já está pintado: sombra sem transparência borrada. */
export const sombra = (f = 0.5, azul = 1.12) => (x, y, d, k) => { if (!d[k + 3]) return null; const q = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); return `#${q(d[k] * f)}${q(d[k + 1] * f)}${q(d[k + 2] * f * azul)}`; };
export const caixa = (ctx, x, y, w, h, tinta) => pintar(ctx, Molde.de(w, h, () => 1), x, y, tinta);

/** Letra de fonte em pixels secos. largura e altura, se dadas, esticam a linha para caber exatamente, como tipo de madeira. */
export function letra(texto, { fonte = 'Lilita', corpo = 40, largura = 0, altura = 0, espaco = 0, corte = 118 } = {}) {
  const F = 200, m = nova(10, 10); m.font = `${F}px ${fonte}`; m.letterSpacing = `${(espaco * F) / corpo}px`; const q = m.measureText(texto), lw = q.actualBoundingBoxLeft + q.actualBoundingBoxRight, lh = q.actualBoundingBoxAscent + q.actualBoundingBoxDescent;
  const sy = altura ? altura / lh : corpo / F, sx = largura ? largura / lw : sy, c = nova(Math.ceil(lw * sx) + 4, Math.ceil(lh * sy) + 4);
  c.font = m.font; c.letterSpacing = m.letterSpacing; c.imageSmoothingEnabled = true; c.setTransform(sx, 0, 0, sy, 2 + q.actualBoundingBoxLeft * sx, 2 + q.actualBoundingBoxAscent * sy); c.fillText(texto, 0, 0); return Molde.da(c, corte).justo();
}

// ---- Letra de mão: cada letra é um caminho de pincel num quadro de 4×6. Serve para o giz e para o cartaz de preço.
const T = {
  A: 'M0 6L1.8 0L2.2 0L4 6M.7 4L3.3 4', B: 'M0 0L0 6M0 0L2 0Q3.6 0 3.6 1.4Q3.6 2.8 2 2.8L0 2.8M2 2.8Q4 2.8 4 4.4Q4 6 2 6L0 6', C: 'M4 1.1Q3.4 0 2.2 0Q0 0 0 3Q0 6 2.2 6Q3.4 6 4 4.9', D: 'M0 0L0 6L1.5 6Q4 6 4 3Q4 0 1.5 0L0 0', E: 'M3.6 0L0 0L0 6L3.6 6M0 2.9L2.9 2.9', F: 'M3.6 0L0 0L0 6M0 3L2.9 3',
  G: 'M3.9 1.1Q3.3 0 2.1 0Q0 0 0 3Q0 6 2.1 6Q4 6 4 3.4L2.4 3.4', H: 'M0 0L0 6M4 0L4 6M0 3L4 3', I: 'M.5 0L.5 6', J: 'M3 0L3 4.4Q3 6 1.5 6Q0 6 0 4.6', K: 'M0 0L0 6M3.8 0L0 3.4M1.2 2.6L4 6', L: 'M0 0L0 6L3.5 6', M: 'M0 6L.3 0L2.4 4L4.5 0L4.8 6', N: 'M0 6L0 0L4 6L4 0', O: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0', P: 'M0 6L0 0L2.1 0Q4 0 4 1.7Q4 3.4 2.1 3.4L0 3.4', Q: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0M2.4 4.4L4.2 6.6',
  R: 'M0 6L0 0L2.1 0Q3.9 0 3.9 1.6Q3.9 3.2 2.1 3.2L0 3.2M1.8 3.2L4 6', S: 'M3.8 1Q3.3 0 2 0Q.1 0 .1 1.5Q.1 2.7 2 3Q4 3.3 4 4.6Q4 6 2 6Q.5 6 0 4.9', T: 'M0 0L4 0M2 0L2 6', U: 'M0 0L0 4Q0 6 2 6Q4 6 4 4L4 0', V: 'M0 0L2 6L4 0', W: 'M0 0L1.2 6L2.5 1.6L3.8 6L5 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3L2 6', Z: 'M0 0L4 0L0 6L4 6',
  0: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0', 1: 'M0 1.2L1.6 0L1.6 6', 2: 'M.1 1.3Q.4 0 2 0Q3.9 0 3.9 1.6Q3.9 2.9 0 6L4 6', 3: 'M0 0L3.8 0L1.8 2.4Q4 2.5 4 4.2Q4 6 2 6Q.5 6 0 5', 4: 'M3 6L3 0L0 4.2L4 4.2', 5: 'M3.7 0L.4 0L.2 2.7Q4 1.9 4 4.2Q4 6 2 6Q.5 6 0 5', 6: 'M3.6 0Q0 .6 0 4Q0 6 2 6Q4 6 4 4.2Q4 2.6 2 2.6Q.4 2.6 .1 4', 7: 'M0 0L4 0L1.5 6', 8: 'M2 2.8Q.3 2.6 .3 1.4Q.3 0 2 0Q3.7 0 3.7 1.4Q3.7 2.6 2 2.8Q0 3 0 4.5Q0 6 2 6Q4 6 4 4.5Q4 3 2 2.8', 9: 'M3.9 2Q3.6 3.4 2 3.4Q0 3.4 0 1.7Q0 0 2 0Q4 0 4 2Q4 5.4 .6 6',
  '.': 'M.4 5.9L.5 5.9', ',': 'M.8 5.7L.2 6.9', '_': 'M0 6.6L3.4 6.6', '-': 'M.2 3.2L2.4 3.2', '!': 'M.5 0L.5 3.8M.5 5.9L.5 5.95', '?': 'M0 1.2Q.4 0 1.9 0Q3.7 0 3.7 1.5Q3.7 2.7 1.8 3.4L1.8 4.1M1.8 5.9L1.8 5.95', ':': 'M.4 2L.5 2M.4 5.6L.5 5.6', '+': 'M2 1.4L2 5M.2 3.2L3.8 3.2', ' ': '',
};
const ACENTO = { '\u0301': 'M1.6 -1L2.8 -2', '\u0302': 'M.8 -1L2 -2.1L3.2 -1', '\u0303': 'M.6 -1.1Q1.4 -2.2 2 -1.6Q2.7 -1 3.4 -1.9', '\u0327': 'M2.2 6L2.6 7L1.5 7.6', '\u0300': 'M1.2 -2L2.4 -1' };
function largo(t) { let m = 0; for (const n of t.matchAll(/[MLQ ](-?[\d.]+) (-?[\d.]+)/g)) m = Math.max(m, +n[1]); return m; }
/** altura em pixels da letra maiúscula; ponta é [largura, altura] do pincel, e inclina entorta como letra de cartazista. treme desalinha um tiquinho cada letra. */
export function mao(texto, { altura = 12, ponta = [2, 2], inclina = 0, estica = 1, treme = 0, espaco = 1.35, s = 1 } = {}) {
  const u = altura / 6, folga = Math.ceil(u * 2.6) + 4, c = nova(Math.ceil(texto.length * u * estica * 6.6) + folga * 2, Math.ceil(altura + folga * 2)), d = new Molde(c.canvas.width, c.canvas.height); let x = folga;
  const carimbo = (px, py) => { const a = Math.round(px - ponta[0] / 2), b = Math.round(py - ponta[1] / 2); for (let j = 0; j < ponta[1]; j++) for (let i = 0; i < ponta[0]; i++) { const X = a + i, Y = b + j; if (X >= 0 && Y >= 0 && X < d.w && Y < d.h) d.d[Y * d.w + X] = 1; } };
  [...texto].forEach((l, n) => {
    const [base, ...marcas] = l.normalize('NFD').toUpperCase(), g = T[base] ?? '', sobe = treme ? Math.round((acaso(n, 3, s) - 0.5) * 2 * treme) : 0, P = (a, b) => [x + a * u * estica + (6 - b) * u * inclina, folga + b * u + sobe];
    for (const caminho of [g, ...marcas.map((m) => ACENTO[m] ?? '')]) { let p = [0, 0]; for (const [, op, r] of caminho.matchAll(/([MLQ])([^MLQ]*)/g)) { const v = r.trim().split(/ +/).map(Number); if (op === 'M') p = v; else { const f = op === 'L' ? [(p[0] + v[0]) / 2, (p[1] + v[1]) / 2] : [v[0], v[1]], e = op === 'L' ? v : [v[2], v[3]], N = Math.ceil(u * 14); for (let i = 0; i <= N; i++) { const t = i / N, a = (1 - t) ** 2, b = 2 * t * (1 - t), q = t * t; carimbo(...P(a * p[0] + b * f[0] + q * e[0], a * p[1] + b * f[1] + q * e[1])); } p = e; } } }
    x += ((g ? largo(g) : 1.6) + espaco) * u * estica;
  });
  const j = d.justo(); let y0 = 0; while (y0 < d.h && !d.d.slice(y0 * d.w, (y0 + 1) * d.w).some(Boolean)) y0++; j.acima = folga - y0; return j; // acima: quantas linhas de acento há antes do topo da maiúscula
}
/** Cola um papel pronto na cena, com uma tortura de poucos pixels, sombra curta e sem girar a grade. */
export function colar(ctx, papel, x, y, torto = 0, comSombra = 3) {
  const { width: w, height: h } = papel.canvas, o = papel.getImageData(0, 0, w, h).data, r = nova(w + Math.abs(torto) + 2, h + Math.abs(torto) + 2), i = r.createImageData(r.canvas.width, r.canvas.height), base = torto < 0 ? -torto : 0;
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const k = (b * w + a) * 4; if (!o[k + 3]) continue; const X = a + Math.round((-torto * b) / h) + (torto > 0 ? torto : 0), Y = b + Math.round((torto * a) / w) + base, q = (Y * r.canvas.width + X) * 4; for (let n = 0; n < 4; n++) i.data[q + n] = o[k + n]; }
  r.putImageData(i, 0, 0); if (comSombra) pintar(ctx, Molde.da(r), x + comSombra - 1, y + comSombra, sombra(0.55)); ctx.drawImage(r.canvas, x, y);
}
/** Etiqueta em estrela, de promoção de mercado. */
export const estrela = (r, pontas = 14, funda = 0.84, gira = 0, ach = 1) => Molde.de(r * 2 + 1, Math.round(r * 2 * ach) + 1, (x, y) => { const a = x - r, b = (y - r * ach) / ach, t = Math.atan2(b, a) + gira, f = ((((t / (Math.PI * 2)) * pontas) % 1) + 1) % 1, k = Math.abs(f - 0.5) * 2; return Math.hypot(a, b) <= r * (funda + (1 - funda) * k); });
export async function mostrar(ctx) { const v = document.getElementById('tela').getContext('2d'); v.imageSmoothingEnabled = false; v.drawImage(ctx.canvas, 0, 0, W * 3, H * 3); document.title = 'pronto'; }
export const fontes = () => Promise.all([document.fonts.load('40px Lilita', 'Aã'), document.fonts.load('40px Barlow', 'Aã')]);
/** Letreiro com o topo em arco: a letra do meio cresce, o pé fica reto. */
export function arco(texto, { fonte = 'Lilita', largura, altura, barriga = 0.25, espaco = 0 }) {
  const Z = 6, m = letra(texto, { fonte, largura: largura * Z, altura: altura * Z, espaco: espaco * Z, corpo: altura * Z }), a = nova(m.w, m.h); pintar(a, m, 0, 0, '#000000');
  const b = nova(largura, altura); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high';
  for (let x = 0; x < largura; x++) { const u = (2 * x) / largura - 1, h = altura * (1 - barriga * u * u); b.drawImage(a.canvas, (x * m.w) / largura, 0, m.w / largura, m.h, x, altura - h, 1, h); }
  return Molde.da(b, 128);
}
/** Piso de pedra portuguesa em onda, como a calçada do jogo. */
export function calcada(ctx, y, h) {
  caixa(ctx, 0, y, W, h, (x, Y) => { const v = Y - y; if (v < 2) return '#fff0cf'; if (v < 5) return '#c9ab84'; if (v === 5) return '#7d5d52'; const o = v + Math.sin(x / 13) * 4.4, f = ((o % 13) + 13) % 13; return f < 5.5 ? (acaso(x >> 1, Y >> 1, 4) > 0.9 ? '#a08474' : '#8d7265') : acaso(x >> 1, Y >> 1, 5) > 0.9 ? '#dcc6a4' : '#efdcbb'; });
}
