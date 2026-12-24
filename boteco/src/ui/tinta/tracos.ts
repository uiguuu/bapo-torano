import { acaso, Molde } from './molde.ts';

/** Letra de mão: cada letra é um caminho de pincel num quadro de 4×6. Serve para o giz, para o cartaz de preço e para as duas fontes de src/ui/letras. */
export const TRACOS: Record<string, string> = {
  A: 'M0 6L1.8 0L2.2 0L4 6M.7 4L3.3 4', B: 'M0 0L0 6M0 0L2 0Q3.6 0 3.6 1.4Q3.6 2.8 2 2.8L0 2.8M2 2.8Q4 2.8 4 4.4Q4 6 2 6L0 6', C: 'M4 1.1Q3.4 0 2.2 0Q0 0 0 3Q0 6 2.2 6Q3.4 6 4 4.9', D: 'M0 0L0 6L1.5 6Q4 6 4 3Q4 0 1.5 0L0 0', E: 'M3.6 0L0 0L0 6L3.6 6M0 2.9L2.9 2.9', F: 'M3.6 0L0 0L0 6M0 3L2.9 3',
  G: 'M3.9 1.1Q3.3 0 2.1 0Q0 0 0 3Q0 6 2.1 6Q4 6 4 3.4L2.4 3.4', H: 'M0 0L0 6M4 0L4 6M0 3L4 3', I: 'M.5 0L.5 6', J: 'M3 0L3 4.4Q3 6 1.5 6Q0 6 0 4.6', K: 'M0 0L0 6M3.8 0L0 3.4M1.2 2.6L4 6', L: 'M0 0L0 6L3.5 6', M: 'M0 6L.3 0L2.4 4L4.5 0L4.8 6', N: 'M0 6L0 0L4 6L4 0', O: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0', P: 'M0 6L0 0L2.1 0Q4 0 4 1.7Q4 3.4 2.1 3.4L0 3.4', Q: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0M2.4 4.4L4.2 6.6',
  R: 'M0 6L0 0L2.1 0Q3.9 0 3.9 1.6Q3.9 3.2 2.1 3.2L0 3.2M1.8 3.2L4 6', S: 'M3.8 1Q3.3 0 2 0Q.1 0 .1 1.5Q.1 2.7 2 3Q4 3.3 4 4.6Q4 6 2 6Q.5 6 0 4.9', T: 'M0 0L4 0M2 0L2 6', U: 'M0 0L0 4Q0 6 2 6Q4 6 4 4L4 0', V: 'M0 0L2 6L4 0', W: 'M0 0L1.2 6L2.5 1.6L3.8 6L5 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3L2 6', Z: 'M0 0L4 0L0 6L4 6',
  0: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0', 1: 'M0 1.2L1.6 0L1.6 6', 2: 'M.1 1.3Q.4 0 2 0Q3.9 0 3.9 1.6Q3.9 2.9 0 6L4 6', 3: 'M0 0L3.8 0L1.8 2.4Q4 2.5 4 4.2Q4 6 2 6Q.5 6 0 5', 4: 'M3 6L3 0L0 4.2L4 4.2', 5: 'M3.7 0L.4 0L.2 2.7Q4 1.9 4 4.2Q4 6 2 6Q.5 6 0 5', 6: 'M3.6 0Q0 .6 0 4Q0 6 2 6Q4 6 4 4.2Q4 2.6 2 2.6Q.4 2.6 .1 4', 7: 'M0 0L4 0L1.5 6', 8: 'M2 2.8Q.3 2.6 .3 1.4Q.3 0 2 0Q3.7 0 3.7 1.4Q3.7 2.6 2 2.8Q0 3 0 4.5Q0 6 2 6Q4 6 4 4.5Q4 3 2 2.8', 9: 'M3.9 2Q3.6 3.4 2 3.4Q0 3.4 0 1.7Q0 0 2 0Q4 0 4 2Q4 5.4 .6 6',
  '.': 'M.4 5.9L.5 5.9', ',': 'M.8 5.7L.2 6.9', _: 'M0 6.6L3.4 6.6', '-': 'M.2 3.2L2.4 3.2', '!': 'M.5 0L.5 3.8M.5 5.9L.5 5.95', '?': 'M0 1.2Q.4 0 1.9 0Q3.7 0 3.7 1.5Q3.7 2.7 1.8 3.4L1.8 4.1M1.8 5.9L1.8 5.95', ':': 'M.4 2L.5 2M.4 5.6L.5 5.6', '+': 'M2 1.4L2 5M.2 3.2L3.8 3.2', ' ': '',
  // só nas fontes: o resto do teclado, para nome de chat
  ';': 'M.8 2L.9 2M.8 5.6L.2 6.9', '(': 'M1.4 -.4Q0 1 0 3Q0 5 1.4 6.4', ')': 'M0 -.4Q1.4 1 1.4 3Q1.4 5 0 6.4', '/': 'M0 6.4L2.6 -.4', '\\': 'M0 -.4L2.6 6.4', '"': 'M.2 0L.2 1.5M2 0L2 1.5', "'": 'M.3 0L.3 1.5', '*': 'M2 .4L2 3.6M.5 1.2L3.5 2.8M3.5 1.2L.5 2.8', '#': 'M1.3 .4L.9 5.6M3.3 .4L2.9 5.6M0 2.1L4 2.1M0 4.1L4 4.1', '=': 'M.2 2.2L3.6 2.2M.2 4.2L3.6 4.2', '<': 'M3 1L.2 3.2L3 5.4', '>': 'M.2 1L3 3.2L.2 5.4', '[': 'M1.5 -.4L0 -.4L0 6.4L1.5 6.4', ']': 'M0 -.4L1.5 -.4L1.5 6.4L0 6.4', '|': 'M.4 -.4L.4 6.8', '~': 'M0 3.6Q1 2.2 2 3.2Q3 4.2 4 2.8', '^': 'M0 1.6L1.6 0L3.2 1.6', $: 'M3.8 1.2Q3.3 .5 2 .5Q.1 .5 .1 1.8Q.1 2.8 2 3Q4 3.3 4 4.3Q4 5.5 2 5.5Q.5 5.5 0 4.7M2 -.5L2 6.5', '%': 'M0 5.8L4 .2M.6 .4L.7 .4M3.4 5.6L3.5 5.6', '&': 'M4 6L.8 1.8Q.6 0 1.9 0Q3 0 2.9 1.2Q2.8 2.2 1.2 2.9Q0 3.4 0 4.5Q0 6 1.7 6Q3.4 6 3.9 3.4', '@': 'M3.2 4.2L3.2 2Q1.2 1.6 1.2 3.2Q1.2 4.6 3.2 4L4.6 4.2Q5.4 0 2.6 0Q0 0 0 3Q0 6 2.8 6L4 5.8', '{': 'M1.8 -.4Q.8 -.4 .8 1.6Q.8 3 0 3Q.8 3 .8 4.4Q.8 6.4 1.8 6.4', '}': 'M0 -.4Q1 -.4 1 1.6Q1 3 1.8 3Q1 3 1 4.4Q1 6.4 0 6.4',
  '×': 'M.2 1.6L3.4 4.8M3.4 1.6L.2 4.8', '·': 'M.4 3.2L.5 3.2', '…': 'M.4 5.9L.5 5.9M2.2 5.9L2.3 5.9M4 5.9L4.1 5.9', 'º': 'M1.2 0Q0 0 0 1.2Q0 2.4 1.2 2.4Q2.4 2.4 2.4 1.2Q2.4 0 1.2 0M0 4L2.4 4', 'ª': 'M.2 .1L2 .1L2.2 2.4M2 1.2Q0 1 0 1.8Q0 2.6 2 2.2M0 4L2.4 4', '–': 'M0 3.2L3.4 3.2', '—': 'M0 3.2L4.6 3.2', '“': 'M.2 0L.2 1.5M2 0L2 1.5', '”': 'M.2 0L.2 1.5M2 0L2 1.5', '‘': 'M.3 0L.3 1.5', '’': 'M.3 0L.3 1.5', '\u00a0': '',
};
export const ACENTOS: Record<string, string> = { '\u0301': 'M1.6 -1L2.8 -2', '\u0302': 'M.8 -1L2 -2.1L3.2 -1', '\u0303': 'M.6 -1.1Q1.4 -2.2 2 -1.6Q2.7 -1 3.4 -1.9', '\u0327': 'M2.2 6L2.6 7L1.5 7.6', '\u0300': 'M1.2 -2L2.4 -1', '\u0308': 'M.8 -1.5L.9 -1.5M3 -1.5L3.1 -1.5' };

export function largo(traco: string): number { let m = 0; for (const n of traco.matchAll(/[MLQ ](-?[\d.]+) (-?[\d.]+)/g)) m = Math.max(m, +n[1]); return m; }
/** Passa o pincel por um caminho, em unidades do quadro 4×6. passos por unidade garante que não sobra buraco. */
export function pincelar(caminho: string, passos: number, carimbo: (a: number, b: number) => void): void {
  let p = [0, 0];
  for (const [, op, r] of caminho.matchAll(/([MLQ])([^MLQ]*)/g)) {
    const v = r.trim().split(/ +/).map(Number); if (op === 'M') { p = v; continue; }
    const f = op === 'L' ? [(p[0] + v[0]) / 2, (p[1] + v[1]) / 2] : v, e = op === 'L' ? v : [v[2], v[3]];
    for (let i = 0; i <= passos; i++) { const t = i / passos, a = (1 - t) ** 2, b = 2 * t * (1 - t), q = t * t; carimbo(a * p[0] + b * f[0] + q * e[0], a * p[1] + b * f[1] + q * e[1]); }
    p = e;
  }
}

/** altura é a da maiúscula, em pixels; ponta é [largura, altura] do pincel; inclina entorta como letra de cartazista; treme desalinha um tiquinho cada letra. */
export interface Mao { altura: number; ponta: [number, number]; inclina?: number; estica?: number; treme?: number; espaco?: number; s?: number }
export function mao(texto: string, { altura, ponta, inclina = 0, estica = 1, treme = 0, espaco = 1.35, s = 1 }: Mao): Molde {
  const u = altura / 6, folga = Math.ceil(u * 2.6) + 4, d = new Molde(Math.ceil(texto.length * u * estica * 7) + folga * 2, Math.ceil(altura + folga * 2)); let x = folga;
  const carimbo = (px: number, py: number) => { const a = Math.round(px - ponta[0] / 2), b = Math.round(py - ponta[1] / 2); for (let j = 0; j < ponta[1]; j++) for (let i = 0; i < ponta[0]; i++) if (a + i >= 0 && b + j >= 0 && a + i < d.w && b + j < d.h) d.d[(b + j) * d.w + a + i] = 1; };
  [...texto].forEach((l, n) => {
    const [base, ...marcas] = l.normalize('NFD').toUpperCase(), g = TRACOS[base] ?? '', sobe = treme ? Math.round((acaso(n, 3, s) - 0.5) * 2 * treme) : 0;
    for (const c of [g, ...marcas.map((m) => ACENTOS[m] ?? '')]) pincelar(c, Math.ceil(u * 14), (a, b) => carimbo(x + a * u * estica + (6 - b) * u * inclina, folga + b * u + sobe));
    x += ((g ? largo(g) : 1.6) + espaco) * u * estica;
  });
  const j = d.justo(); let y0 = 0; while (y0 < d.h && !d.d.subarray(y0 * d.w, (y0 + 1) * d.w).some(Boolean)) y0++; j.acima = folga - y0; return j;
}
