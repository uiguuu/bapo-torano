import { acaso, mancha, Molde } from './molde.ts';

/** Pintura em pixels. Tudo é feito pequeno, na grade do desenho, e ampliado por um número inteiro pelo estilo da página. */
export type Tela = CanvasRenderingContext2D;
export type Cor = string | null;
/** Uma cor, ou uma função que decide cor por cor dentro da tela de destino. Sem cor, não pinta. */
export type Tinta = Cor | ((x: number, y: number) => Cor);

export function nova(w: number, h: number): Tela {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingEnabled = false; return x;
}
const lidas = new Map<string, readonly number[]>();
function cor(c: string): readonly number[] { let v = lidas.get(c); if (!v) { const n = parseInt(c.slice(1, 7), 16); v = [n >> 16, (n >> 8) & 255, n & 255, c.length > 7 ? parseInt(c.slice(7), 16) : 255]; lidas.set(c, v); } return v; }

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
/** Degradê de poucas cores, com pontilhado entre uma e outra. mole diz quanto da faixa é pontilhado. */
export const degrade = (cores: string[], de: number, ate: number, mole = 0.6) => (x: number, y: number): string => { const t = Math.min(0.9999, Math.max(0, (y - de) / (ate - de))) * (cores.length - 1), i = Math.floor(t), f = (t - i - 0.5) / mole + 0.5; return cores[i + (f > bayer(x, y) ? 1 : 0)]; };
/** Sombra sobre o que estiver atrás da peça, sem borrão. */
export const SOMBRA = '#1a0f1e73';

export function pintar(ctx: Tela, m: Molde, px: number, py: number, tinta: Tinta): void {
  px = Math.round(px); py = Math.round(py); const x0 = Math.max(0, px), y0 = Math.max(0, py), w = Math.min(ctx.canvas.width, px + m.w) - x0, h = Math.min(ctx.canvas.height, py + m.h) - y0; if (w <= 0 || h <= 0) return;
  const i = ctx.getImageData(x0, y0, w, h), d = i.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y + y0 - py) * m.w + x + x0 - px; if (!m.d[o]) continue;
    const c = typeof tinta === 'function' ? tinta(x + x0, y + y0) : tinta; if (!c) continue;
    const v = cor(c), k = (y * w + x) * 4; if (v[3] < 255 && d[k + 3]) continue; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = v[3];
  }
  ctx.putImageData(i, x0, y0);
}
export const caixa = (ctx: Tela, x: number, y: number, w: number, h: number, tinta: Tinta): void => { if (w > 0 && h > 0) pintar(ctx, Molde.de(w, h, () => 1), x, y, tinta); };

function moldeDa(ctx: Tela, corte = 118): Molde { const { width: w, height: h } = ctx.canvas, a = ctx.getImageData(0, 0, w, h).data, m = new Molde(w, h); for (let i = 0; i < w * h; i++) m.d[i] = a[i * 4 + 3] > corte ? 1 : 0; return m; }

export type Fonte = 'Lilita One' | 'Barlow Semi Condensed';
export interface Letra { fonte?: Fonte; corpo?: number; /** Estica a linha para caber exatamente, como tipo de madeira. */ largura?: number; altura?: number; espaco?: number }
const regua = nova(4, 4), F = 200;
const armar = (x: Tela, fonte: Fonte, espaco: number) => { x.font = `${fonte === 'Lilita One' ? 400 : 900} ${F}px "${fonte}", "Segoe UI Emoji", sans-serif`; x.letterSpacing = `${espaco}px`; };
/** Largura de um texto com a letra neste corpo. */
export function medir(texto: string, corpo: number, espaco = 0, fonte: Fonte = 'Barlow Semi Condensed'): number { armar(regua, fonte, (espaco * F) / corpo); return (regua.measureText(texto).width * corpo) / F; }
/** Uma linha de letra de fonte já pintada em pixels secos. Figurinhas ficam com as cores delas. */
export function escrever(texto: string, tinta: string, { fonte = 'Barlow Semi Condensed', corpo = 40, largura = 0, altura = 0, espaco = 0 }: Letra = {}): Tela {
  armar(regua, fonte, (espaco * F) / corpo); const q = regua.measureText(texto), lw = Math.max(1, q.actualBoundingBoxLeft + q.actualBoundingBoxRight), lh = Math.max(1, q.actualBoundingBoxAscent + q.actualBoundingBoxDescent);
  const sy = altura ? altura / lh : corpo / F, sx = largura ? largura / lw : sy, c = nova(Math.ceil(lw * sx) + 4, Math.ceil(lh * sy) + 4);
  armar(c, fonte, (espaco * F) / corpo); c.fillStyle = '#000'; c.imageSmoothingEnabled = true; c.setTransform(sx, 0, 0, sy, 2 + q.actualBoundingBoxLeft * sx, 2 + q.actualBoundingBoxAscent * sy); c.fillText(texto, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0);
  const i = c.getImageData(0, 0, c.canvas.width, c.canvas.height), d = i.data, t = cor(tinta);
  for (let k = 0; k < d.length; k += 4) { if (d[k + 3] <= 118) { d[k + 3] = 0; continue; } if (d[k] + d[k + 1] + d[k + 2] < 60) { d[k] = t[0]; d[k + 1] = t[1]; d[k + 2] = t[2]; } d[k + 3] = 255; }
  c.putImageData(i, 0, 0); return aparar(c);
}
/** Corta as bordas vazias. */
function aparar(c: Tela): Tela {
  const m = moldeDa(c), { w, h } = m; let a = w, b = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.d[y * w + x]) { a = Math.min(a, x); b = Math.min(b, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  if (x1 <= a) return nova(1, 1); const r = nova(x1 - a, y1 - b); r.drawImage(c.canvas, -a, -b); return r;
}
export const moldeDe = (c: Tela): Molde => moldeDa(c);
export const por = (ctx: Tela, o: Tela, x: number, y: number): void => ctx.drawImage(o.canvas, Math.round(x), Math.round(y));

/** Letreiro com o topo em arco: a letra do meio cresce, o pé fica reto. */
export function arco(texto: string, largura: number, altura: number, barriga: number): Molde {
  const Z = 6, a = escrever(texto, '#000000', { fonte: 'Lilita One', largura: largura * Z, altura: altura * Z, espaco: Z, corpo: altura * Z }), b = nova(largura, altura); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high';
  for (let x = 0; x < largura; x++) { const u = (2 * x) / largura - 1, h = altura * (1 - barriga * u * u); b.drawImage(a.canvas, (x * a.canvas.width) / largura, 0, a.canvas.width / largura, a.canvas.height, x, altura - h, 1, h); }
  return moldeDa(b, 128);
}
/** Etiqueta em estrela, de promoção de mercado. */
export const estrela = (r: number, pontas = 16, funda = 0.86, gira = 0.1): Molde => Molde.de(r * 2 + 1, r * 2 + 1, (x, y) => { const a = x - r, b = y - r, f = (((((Math.atan2(b, a) + gira) / (Math.PI * 2)) * pontas) % 1) + 1) % 1; return Math.hypot(a, b) <= r * (funda + (1 - funda) * Math.abs(f - 0.5) * 2); });

/** Entorta um papel poucos pixels, sem girar a grade, e põe a sombra curta. A folga é quanto sobra em volta. */
export function entortar(papel: Tela, torto: number, sombra: number): Tela {
  const { width: w, height: h } = papel.canvas, o = papel.getImageData(0, 0, w, h).data, t = Math.abs(torto), r = nova(w + t + sombra + 2, h + t + sombra + 2), W = r.canvas.width, i = r.createImageData(W, r.canvas.height), base = torto < 0 ? t : 0;
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const k = (b * w + a) * 4; if (!o[k + 3]) continue; const q = ((b + Math.round((torto * a) / w) + base) * W + a + Math.round((-torto * b) / h) + (torto > 0 ? torto : 0)) * 4; for (let n = 0; n < 4; n++) i.data[q + n] = o[k + n]; }
  r.putImageData(i, 0, 0); if (sombra) pintar(r, moldeDa(r, 200), sombra - 1, sombra, SOMBRA); return r;
}
/** Papel com beirada comida, rugas de cola e tinta falhando de leve. até diz até que altura há ruga. */
export function envelhecer(p: Tela, s: number, ate = 1): Tela {
  const { width: w, height: h } = p.canvas, i = p.getImageData(0, 0, w, h), d = i.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4; if (!d[k + 3]) continue; const b = Math.min(x, y, w - 1 - x, h - 1 - y), canto = Math.min(x + y, w - x + y, x + h - y, w - x + h - y), qual = (x < w / 2 ? 1 : 2) + (y < h / 2 ? 0 : 2);
    if ((b < 2 && mancha(x, y, 6, s) > 0.62 - b * 0.12) || (canto < 9 + acaso(s, qual) * 9 && acaso(s, qual, 5) > 0.45)) { d[k + 3] = 0; continue; }
    if (y >= h * ate) continue; const r = Math.abs(((x * 0.9 + y * 0.35 + mancha(x, y, 30, s) * 46) % 71) - 35), claro = r < 2 && mancha(x, y, 24, s + 4) > 0.56 ? (r < 1 ? 1.13 : 0.88) : 1;
    if (claro !== 1) for (let n = 0; n < 3; n++) d[k + n] = Math.min(255, d[k + n] * claro);
  }
  p.putImageData(i, 0, 0); return p;
}
