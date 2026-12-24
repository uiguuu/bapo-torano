import type { Giro, Lado } from './tipos.ts';

/** Leva um ponto da peça para o mapa. Cada quarto de volta sobre Y leva a frente (+Z) para a direita (+X). */
export function girar(x: number, z: number, g: Giro): [number, number] {
  return g === 0 ? [x, z] : g === 1 ? [z, -x] : g === 2 ? [-x, -z] : [-z, x];
}
export const inverso = (g: Giro): Giro => ((4 - g) % 4) as Giro;
export const somarGiro = (g: Giro, n: number): Giro => ((((g + n) % 4) + 4) % 4) as Giro;
export const NORMAL: Record<Lado, readonly [number, number]> = { frente: [0, 1], direita: [1, 0], fundo: [0, -1], esquerda: [-1, 0] };
