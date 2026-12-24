import { cosseno, sen } from '../contas.ts';
import type { Gesto } from '../tipos.ts';
import type { Parada } from './tipos.ts';

/** Atalhos para desenhar filas, colunas e rodas de conversa em qualquer mapa. */
export const N = Math.PI, S = 0, L = Math.PI / 2, O = -Math.PI / 2; // para onde a pessoa olha: fundo, câmera, direita, esquerda
export const VER: readonly Gesto[] = ['nada', 'nada', 'falar'], COMPRAR: readonly Gesto[] = ['falar', 'nada', 'servir'], PAPO: readonly Gesto[] = ['falar', 'rir', 'falar', 'nada'], BEBER: readonly Gesto[] = ['beber', 'falar', 'beber'];

export const linha = (regiao: number, z: number, xs: number[], dir: number, gestos: readonly Gesto[]): Parada[] => xs.map((x) => ({ x, z, dir, regiao, gestos }));
export const coluna = (regiao: number, x: number, zs: number[], dir: number, gestos: readonly Gesto[]): Parada[] => zs.map((z) => ({ x, z, dir, regiao, gestos }));
/** Gente de papo, virada uma para a outra. */
export const roda = (regiao: number, x: number, z: number, n: number, giro = 0): Parada[] => Array.from({ length: n }, (_, i) => {
  const a = giro + (i / n) * 2 * Math.PI, r = n > 2 ? 0.62 : 0.48;
  return { x: x + sen(a) * r, z: z + cosseno(a) * r, dir: a + Math.PI, regiao, gestos: PAPO };
});
