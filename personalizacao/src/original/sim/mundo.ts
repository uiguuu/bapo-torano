import type { Ajustes } from './parametros.ts';
import type { Pessoa } from './tipos.ts';

/** O pedaço do Mundo que as poses leem. O guarda-roupa monta um destes de mentira para cada animação; a simulação de verdade fica no jogo. */
export interface Mundo {
  t: number; briga: boolean; pessoas: Pessoa[]; ajustes: Ajustes;
  objetos: { tipo: string }[];
  rodados: { vx: number; vz: number; empurrador: number }[];
  carros: { estado: string; tEstoura: number; giro: number; vx: number; vz: number; fuga: boolean }[];
  brigada: { jatos: { quem: number; ligado: boolean }[] } | null;
  chao: (x: number, z: number) => number;
}
