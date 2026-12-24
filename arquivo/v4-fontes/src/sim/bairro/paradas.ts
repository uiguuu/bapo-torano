import { cosseno, sen } from '../contas.ts';
import type { Gesto } from '../tipos.ts';
import { BECO, BOTECO_R, CALCADA_N, CALCADA_S, FARMACIA, MERCADO, PADARIA, PRACA } from './regioes.ts';
import type { Parada } from './tipos.ts';

/** Onde a vida do bairro acontece quando ninguém está brigando. */

const N = Math.PI, S = 0, L = Math.PI / 2, O = -Math.PI / 2; // para onde a pessoa olha: fundo, câmera, direita, esquerda
const VER: readonly Gesto[] = ['nada', 'nada', 'falar'], COMPRAR: readonly Gesto[] = ['falar', 'nada', 'servir'], PAPO: readonly Gesto[] = ['falar', 'rir', 'falar', 'nada'], BEBER: readonly Gesto[] = ['beber', 'falar', 'beber'];

const linha = (regiao: number, z: number, xs: number[], dir: number, gestos: readonly Gesto[]): Parada[] => xs.map((x) => ({ x, z, dir, regiao, gestos }));
const coluna = (regiao: number, x: number, zs: number[], dir: number, gestos: readonly Gesto[]): Parada[] => zs.map((z) => ({ x, z, dir, regiao, gestos }));
/** Gente de papo, virada uma para a outra. */
const roda = (regiao: number, x: number, z: number, n: number, giro = 0): Parada[] => Array.from({ length: n }, (_, i) => {
  const a = giro + (i / n) * 2 * Math.PI, r = n > 2 ? 0.62 : 0.48;
  return { x: x + sen(a) * r, z: z + cosseno(a) * r, dir: a + Math.PI, regiao, gestos: PAPO };
});

export const PARADAS: Parada[] = [
  // boteco: visita rápida, encostado no balcão ou de olho na TV
  ...linha(BOTECO_R, -2.72, [-5.8, -3.6, -1.5], N, BEBER), { x: 3.2, z: -3.6, dir: 2.2, regiao: BOTECO_R, gestos: VER },
  // padaria: fila do pão, estante e geladeira
  ...linha(PADARIA, -1.75, [-18.8, -17.4, -16.0, -14.6, -13.2], N, COMPRAR), ...coluna(PADARIA, -9.25, [-2.6, -1.0, 0.6], L, VER), { x: -10.2, z: -3.7, dir: N, regiao: PADARIA, gestos: VER }, ...roda(PADARIA, -13.4, 0.8, 2, 0.6),
  // farmácia
  ...linha(FARMACIA, -1.65, [14.4, 16.2, 18.0, 19.8], N, COMPRAR), ...coluna(FARMACIA, 12.2, [0.2, 1.8], L, VER), ...coluna(FARMACIA, 13.9, [0.2, 1.8], O, VER), ...coluna(FARMACIA, 17.8, [0.4, 1.9], L, VER), ...coluna(FARMACIA, 19.5, [0.4, 1.9], O, VER), { x: 12.1, z: 3.2, dir: O, regiao: FARMACIA, gestos: VER },
  // mercado: corredores, frios, caixas e bebidas
  ...[-19.2, -17.4, -16.2, -14.4, -13.2, -11.4, -10.2, -8.4].flatMap((x, i) => coluna(MERCADO, x, [21.3, 22.8], i % 2 ? O : L, VER)),
  ...coluna(MERCADO, -20.3, [18.2, 19.8], O, VER), ...linha(MERCADO, 24.4, [-17.0, -13.8, -10.8], S, VER), ...coluna(MERCADO, -15.1, [17.6, 18.6], L, COMPRAR), { x: -7.5, z: 18.1, dir: L, regiao: MERCADO, gestos: VER },
  // praça: fonte, quiosque, banca, rodinhas de papo e quem espia o dominó
  ...linha(PRACA, 18.4, [4.9, 6.6], S, VER), ...linha(PRACA, 22.2, [5.2, 6.7], N, VER), ...linha(PRACA, 21.1, [14.0, 15.0, 16.0], S, BEBER), ...linha(PRACA, 18.8, [17.2, 18.4, 19.6], N, VER),
  ...roda(PRACA, 1.6, 17.6, 3), ...roda(PRACA, 8.9, 20.6, 3, 1), ...roda(PRACA, 13.0, 18.9, 2, 0.4), ...roda(PRACA, 3.6, 24.0, 3, 0.3), ...roda(PRACA, 19.4, 24.2, 2, 1.2), ...roda(PRACA, -1.6, 23.2, 2, 0.8), { x: -3.9, z: 20.6, dir: 2.2, regiao: PRACA, gestos: VER }, { x: 2.3, z: 20.4, dir: O, regiao: PRACA, gestos: VER },
  // beco
  ...roda(BECO, 9.1, 0.4, 2, 1.4),
  // calçada de cima: vitrines, orelhão, papo na porta
  ...linha(CALCADA_N, 4.95, [-18.9, -17.0, -11.8, -9.6, 0.9, 2.2, 11.4, 13.4, 18.4, 20.2], N, VER), { x: -19.6, z: 5.2, dir: O, regiao: CALCADA_N, gestos: PAPO }, ...roda(CALCADA_N, -8.6, 6.1, 2, 1.5), ...roda(CALCADA_N, 6.4, 5.9, 2, 0.8), ...roda(CALCADA_N, 14.6, 6.1, 3, 0.5), ...roda(CALCADA_N, -14.4, 6.2, 2, 1.5),
  // calçada de baixo: ponto de ônibus, carrinho de pipoca, porta do mercado
  ...linha(CALCADA_S, 14.5, [4.9, 5.8, 6.7, 7.5], N, VER), ...linha(CALCADA_S, 13.7, [-4.1, -3.2], S, COMPRAR), ...linha(CALCADA_S, 15.1, [-20.0, -14.6, -11.8, -6.4], S, VER), ...roda(CALCADA_S, -15.2, 14.2, 2, 1.2), ...roda(CALCADA_S, 11.0, 14.4, 3), ...roda(CALCADA_S, 17.4, 14.4, 2, 1.5), ...roda(CALCADA_S, 20.3, 14.2, 2, 0.2),
];
