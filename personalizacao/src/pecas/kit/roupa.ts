import { JUNTA } from '../../original/cena/modelos/medidas.ts';
import type { Parte } from '../tipos.ts';
import { BRACO, corte, FOLGA, LADOS, PERNA, peito, tecido, TRONCO } from './corpo.ts';
import type { Costura, Tinta } from './costura.ts';
import { aneis, placa, porAnel, type Ponto } from './formas.ts';
import { nasPernas, noQuadril, nosBracos, noTronco } from './montar.ts';

/** Moldes de roupa. Os lados do tronco: 7 é a frente, 0 e 6 são os vizinhos dela, 3 é as costas. */
export const FRENTE = 7, COSTAS = 3, BARRA = 0.375, GOLA = 0.79;

export interface Corpo { de?: number; ate?: number; folga?: number; abre?: number; cortes?: number[]; cor?: (y: number, lado: number) => Tinta }
/** Corpo da roupa. cor recebe a altura do meio de cada faixa e o lado. */
export function corpo(c: Costura, o: Corpo = {}): void {
  const { g, ys } = tecido(TRONCO, LADOS.tronco, { de: o.de ?? BARRA, ate: o.ate ?? GOLA, folga: o.folga ?? FOLGA.camisa, abre: o.abre, cortes: o.cortes });
  c.por(g, o.cor ? porAnel(LADOS.tronco, (a, l) => o.cor!(a === 0 ? ys[0] : (ys[a - 1] + (ys[a] ?? ys[a - 1])) / 2, l)) : 1);
}
/** Anel de tecido por cima do corpo: gola, cinto, barra, faixa refletiva. */
export function fita(c: Costura, tinta: Tinta, y: number, alto: number, folga: number): void {
  const a = corte(TRONCO, y, folga), b = corte(TRONCO, y + alto, folga); c.por(aneis([corte(TRONCO, y, 0), a, b, corte(TRONCO, y + alto, 0)], LADOS.tronco), tinta);
}
export interface Manga { ate: number; folga?: number; abre?: number; cor?: (y: number) => Tinta; cortes?: number[] }
export const mangas = (o: Manga): Parte => nosBracos((c, lado) => {
  const { g, ys } = tecido(BRACO, LADOS.braco, { de: o.ate, ate: 0.05, folga: o.folga ?? FOLGA.camisa - 0.004, abre: o.abre, cortes: o.cortes }, lado, true), n = LADOS.braco;
  c.por(g, o.cor ? (t) => { const a = Math.floor(t / 2 / n); return o.cor!(a === 0 ? ys[0] : a > ys.length - 1 ? 0 : (ys[a - 1] + ys[a]) / 2); } : 1);
});
export const CURTA = -0.13, LONGA = -0.27;

/** Recorte plano grudado no peito. As placas seguem a inclinação da frente do tronco. */
export function noPeito(c: Costura, tinta: Tinta, contorno: Ponto[], folga: number = FOLGA.camisa, alto = 0.008): void { c.por(placa(contorno, (_x, y) => peito(y, folga) + alto, alto + 0.012), tinta); }
export function nasCostas(c: Costura, tinta: Tinta, contorno: Ponto[], folga: number = FOLGA.camisa, alto = 0.008): void { c.por(placa(contorno, (_x, y) => peito(y, folga) + alto, alto + 0.012), tinta, { ry: Math.PI }); }
export const retangulo = (x: number, y: number, w: number, h: number): Ponto[] => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
export function botoes(c: Costura, tinta: Tinta, x: number, ys: number[], folga?: number, r = 0.013): void { for (const y of ys) noPeito(c, tinta, retangulo(x, y, r * 2, r * 2), folga, 0.016); }
/** Decote em V que mostra a cor de baixo. */
export const decote = (c: Costura, tinta: Tinta, fundo: number, meio = 0.075, folga?: number) => noPeito(c, tinta, [[-meio, GOLA], [0, fundo], [meio, GOLA]], folga, 0.004);
export function lapelas(c: Costura, tinta: Tinta, fundo: number, folga?: number, larga = 0.045): void { for (const l of [-1, 1]) noPeito(c, tinta, [[l * 0.055, GOLA], [l * (0.055 + larga), GOLA - 0.01], [l * (0.05 + larga), GOLA - 0.1], [l * 0.006, fundo], [l * 0.004, fundo + 0.035]], folga, 0.012); }

/** Pano que desce da cintura e acompanha as pernas. ys e folgas em altura do corpo; abre é quanto a barra se afasta. */
export function saia(ate: number, abre: number, cor?: (andar: number, lado: number) => Tinta, folga: number = FOLGA.camisa, lados: number = LADOS.tronco): Parte {
  return noQuadril((c) => {
    const alto = 0.44, y0 = JUNTA.quadrilY, meio = (alto + ate) / 2, [, x1, z1] = corte(TRONCO, alto, folga - 0.004), [, x2, z2] = corte(TRONCO, 0.4, folga);
    c.por(aneis([[ate - y0 + 0.012, x2 + abre - 0.03, z2 + abre - 0.03], [ate - y0, x2 + abre, z2 + abre], [meio - y0, x2 + abre * 0.55, z2 + abre * 0.55], [alto - y0, x1, z1]], lados), cor ? porAnel(lados, cor) : 1);
  });
}

export interface Perna { ate: number; folga?: number; abre?: number; cor?: (y: number, lado: number) => Tinta; cortes?: number[]; cos?: Tinta; alto?: number }
/** Calça: um cós no tronco e um tubo em cada perna. */
export const calca = (o: Perna): Parte[] => [
  noTronco((c) => { const { g, ys } = tecido(TRONCO, LADOS.tronco, { de: 0.294, ate: o.alto ?? 0.42, folga: o.folga ?? FOLGA.calca, cortes: [0.385] }); fita(c, o.cos ?? (o.cor ? o.cor(0.3, 0) : 1), (o.alto ?? 0.42) - 0.035, 0.035, (o.folga ?? FOLGA.calca) + 0.004); c.por(g, porAnel(LADOS.tronco, (a, l) => (a >= ys.length - 1 && o.cos ? o.cos : o.cor ? o.cor(0.3, l) : 1))); c.por(aneis([[0.286, 0.1, 0.095], [0.296, 0.163, 0.158]], LADOS.tronco, { baixo: true }), 1); }),
  nasPernas((c) => {
    const n = LADOS.perna, folga = o.folga ?? FOLGA.calca, abre = o.abre ?? 0, ys = [...new Set([o.ate, ...(o.cortes ?? []), 0.03])].sort((a, b) => a - b);
    // Abaixo de -0,09 o pé já é mais fundo que a perna: a boca da calça vai um pouco para a frente e passa por cima dele.
    const lista = ys.map((y) => { const k = (0.03 - y) / (0.03 - o.ate), cobre = Math.max(0, -0.07 - y), [, rx, rz] = corte(PERNA, y, folga + abre * k); return [y, rx + cobre * 0.32, rz + cobre * 0.62, 0, cobre * 0.42] as [number, number, number, number, number]; });
    c.por(aneis([[o.ate + 0.004, lista[0][1] - 0.02, lista[0][2] - 0.02, 0, lista[0][4]], ...lista], n, { cima: true }), (t) => { const a = Math.floor(t / 2 / n), l = Math.floor(t / 2) % n; return o.cor ? o.cor(a === 0 ? ys[0] : a >= ys.length ? 0 : (ys[a - 1] + ys[a]) / 2, l) : 1; });
  }),
];
