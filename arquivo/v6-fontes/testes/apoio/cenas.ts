/** Instantes fotografados por testes/capturas.mjs. `titulo` é uma rodada comum da galeria; `ensaio`, uma demonstração provocada. */
import type { Ensaio } from '../../src/sim/ensaio.ts';

/** `metros` é a largura enquadrada em torno de `onde`; 0 mostra o mapa todo. */
export interface Cena { nome: string; titulo?: string; ensaio?: Ensaio; t: number; onde: [x: number, z: number]; metros: number }

export const CENAS: readonly Cena[] = [
  { nome: '1-visao-geral', titulo: 'Só porrada', t: 18, onde: [0, 0], metros: 0 },
  { nome: '2-porrada-no-bar', titulo: 'Só porrada', t: 26.3, onde: [2.5, 1], metros: 12 },
  { nome: '3-cadeirada', titulo: 'Só porrada', t: 59.2, onde: [1, 0], metros: 14 },
  { nome: '4-briga-no-bairro', titulo: 'A briga dá a volta no bairro', t: 74, onde: [0, 0], metros: 0 },
  { nome: '5-tiro', titulo: 'Tiro escada abaixo', t: 43.7, onde: [14, 6], metros: 14 },
  { nome: '6-capotou', titulo: 'Capotou na porta do bar', t: 27.6, onde: [8, 7], metros: 14 },
  { nome: '7-escada', titulo: 'Três na escada', t: 51.8, onde: [14, 1], metros: 13 },
];
