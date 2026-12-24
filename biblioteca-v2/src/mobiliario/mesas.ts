import type { Caneta } from '../base/caneta.ts';

/** Assentos e mesas. Tudo de frente para +Z, com a origem no chão, no centro do móvel. */

export function cadeira(c: Caneta, cor: string): void {
  c.objeto('cadeira', 'mobiliario', () => {
    c.s(cor, 0.42, 0.05, 0.42, 0, 0.4, 0);
    for (const k of [-1, 1]) c.p(cor, 0.045, 0.4, 0.045, k * 0.17, 0, 0.17).p(cor, 0.045, 0.86, 0.045, k * 0.18, 0, -0.185);
    c.p(cor, 0.33, 0.11, 0.035, 0, 0.73, -0.185).p(cor, 0.33, 0.07, 0.035, 0, 0.56, -0.185);
  });
}
export function banqueta(c: Caneta, cor: string, pe = '#3a3d45', alto = 0.62): void {
  c.objeto('banqueta', 'mobiliario', () => { c.disco(pe, 0.17, 0.055, 0, 0, 0).p(pe, 0.06, alto - 0.04, 0.06, 0, 0.04, 0).disco(cor, 0.19, 0.08, 0, alto, 0, 2, true); });
}
export function banco(c: Caneta, w: number, cor: string, pe: string): void {
  c.objeto('banco', 'mobiliario', () => {
    for (const z of [-0.13, 0.03, 0.19]) c.p(cor, w, 0.05, 0.13, 0, 0.42, z);
    c.p(cor, w, 0.12, 0.05, 0, 0.7, -0.22).p(cor, w, 0.08, 0.05, 0, 0.56, -0.22);
    for (const k of [-1, 1]) c.s(pe, 0.07, 0.42, 0.4, k * (w / 2 - 0.2), 0, 0.03).p(pe, 0.07, 0.38, 0.05, k * (w / 2 - 0.2), 0.42, -0.24);
    c.s(pe, w - 0.3, 0.05, 0.3, 0, 0.36, 0.03);
  });
}
export function mesa(c: Caneta, cor: string, toalha: string, w = 0.86, d = 0.86): void {
  c.objeto('mesa', 'mobiliario', () => {
    c.s(cor, w, 0.06, d, 0, 0.68, 0).p(toalha, w * 0.6, 0.008, d * 0.6, 0, 0.74, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) c.p(cor, 0.055, 0.68, 0.055, x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07));
  });
}
export interface Conjunto { mesa: string; toalha: string; cadeira: string | string[]; lados?: number[]; uso?: string; nome?: string }
/** Mesa quadrada com cadeiras nos lados pedidos: 0 fundo, 1 esquerda, 2 frente, 3 direita. Cada cadeira traz o seu ponto. */
export function conjunto(c: Caneta, o: Conjunto, emCima?: () => void): void {
  mesa(c, o.mesa, o.toalha);
  (o.lados ?? [0, 1, 2, 3]).forEach((k, i) => c.em(0, 0, k, () => {
    c.em(0, -0.64, 0, () => cadeira(c, Array.isArray(o.cadeira) ? o.cadeira[i % o.cadeira.length] : o.cadeira));
    c.ponto(0.56, -0.78, o.uso ?? 'sentar', o.nome ?? 'Sentar à mesa', 0, [0, 0.45, -0.64]);
  }));
  if (emCima) c.objeto('servico-de-mesa', 'detalhe', () => c.em(0, 0, 0, emCima, 0.742));
}
export function sofa(c: Caneta, w: number, cor: string, almofada: string, pe = '#3a2a24'): void {
  c.objeto('sofa', 'mobiliario', () => {
    c.s(cor, w, 0.3, 0.72, 0, 0.08, 0).p(cor, w, 0.42, 0.2, 0, 0.38, -0.26).p(pe, w - 0.1, 0.08, 0.6, 0, 0, 0);
    for (const k of [-1, 1]) c.p(cor, 0.16, 0.24, 0.72, k * (w / 2 - 0.08), 0.38, 0);
    const n = Math.max(1, Math.round((w - 0.32) / 0.65)), l = (w - 0.32) / n;
    for (let i = 0; i < n; i++) c.p(almofada, l - 0.03, 0.09, 0.5, -w / 2 + 0.16 + (i + 0.5) * l, 0.38, 0.1);
  });
}

// miudezas de mesa e balcão, com a base em y = 0 do lugar atual
export const garrafa = (c: Caneta, cor: string, x: number, z: number, y = 0, tampa = '#f7d25a') => c.p(cor, 0.085, 0.2, 0.085, x, y, z).p(cor, 0.04, 0.11, 0.04, x, y + 0.2, z).p(tampa, 0.05, 0.025, 0.05, x, y + 0.31, z);
export const copo = (c: Caneta, cor: string, x: number, z: number, y = 0, espuma = '#fff6dd') => c.p(cor, 0.065, 0.1, 0.065, x, y, z).p(espuma, 0.07, 0.025, 0.07, x, y + 0.1, z);
export const prato = (c: Caneta, comida: string, x: number, z: number, y = 0) => c.disco('#fbf7ec', 0.12, 0.016, x, y, z).p(comida, 0.12, 0.05, 0.1, x, y + 0.016, z);
export const xicara = (c: Caneta, x: number, z: number, y = 0) => c.p('#ffffff', 0.12, 0.012, 0.12, x, y, z).p('#ffffff', 0.065, 0.06, 0.065, x, y + 0.012, z).p('#5b3216', 0.045, 0.004, 0.045, x, y + 0.072, z);
export function vaso(c: Caneta, pote: string, alto = 0.9): void {
  c.objeto('planta', 'detalhe', () => {
    c.disco(pote, 0.19, 0.34, 0, 0, 0, 2, true).p('#5a3a26', 0.26, 0.01, 0.26, 0, 0.34, 0);
    const v = ['#2f8f4e', '#46ad5c', '#3a9d55'];
    c.p('#5a7a3a', 0.05, alto * 0.88 - 0.3, 0.05, 0, 0.34, 0);
    ([[0, 0.42, 0, 0.5, 0.16], [0, 0.5, 0, 0.16, 0.5], [0, 0.62, 0, 0.4, 0.13], [0, 0.7, 0, 0.13, 0.4], [0, 0.82, 0, 0.24, 0.1], [0, 0.88, 0, 0.1, 0.22]] as const).forEach(([x, y, z, w, d], i) => c.p(v[i % 3], w, 0.045, d, x, alto * y + 0.03, z));
  });
}
export function lixeira(c: Caneta, cor: string): void {
  c.objeto('lixeira', 'detalhe', () => c.s(cor, 0.34, 0.56, 0.34, 0, 0, 0).p('#2b2f36', 0.38, 0.06, 0.38, 0, 0.56, 0).p('#11151a', 0.2, 0.01, 0.12, 0, 0.62, 0));
}
export function botijao(c: Caneta, cor = '#2f6fb3'): void {
  c.objeto('botijao', 'mobiliario', () => c.disco(cor, 0.17, 0.36, 0, 0.04, 0, 3, true).disco(cor, 0.12, 0.08, 0, 0.4, 0).disco('#24425f', 0.14, 0.04, 0, 0, 0).p('#e9b44c', 0.07, 0.08, 0.07, 0, 0.48, 0).p('#24425f', 0.2, 0.12, 0.03, 0, 0.46, -0.105).p('#24425f', 0.2, 0.12, 0.03, 0, 0.46, 0.105));
}
