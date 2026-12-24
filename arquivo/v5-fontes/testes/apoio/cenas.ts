/** Instantes fotografados por testes/capturas.mjs. `titulo` é uma rodada comum da galeria; `ensaio`, uma demonstração provocada. */
import type { Ensaio } from '../../src/sim/ensaio.ts';

/** `metros` é a largura enquadrada em torno de `onde`; 0 mostra o mapa todo. */
export interface Cena { nome: string; titulo?: string; ensaio?: Ensaio; t: number; onde: [x: number, z: number]; metros: number }

export const CENAS: readonly Cena[] = [
  { nome: '1-visao-geral', titulo: 'A ladeira sem briga', t: 8, onde: [0, 0], metros: 0 },
  { nome: '2-escada', titulo: 'Escada abaixo', t: 33.8, onde: [14, 1], metros: 15 },
  { nome: '3-pela-vidraca', titulo: 'Pela vidraça, até o teto do carro', t: 31.4, onde: [6, 6], metros: 15 },
  { nome: '4-capotou', titulo: 'Da janela ao carro em chamas', t: 56.1, onde: [2, 6], metros: 17 },
  { nome: '5-explodiu', titulo: 'Da janela ao carro em chamas', t: 59.7, onde: [4, 6], metros: 20 },
  { nome: '6-bombeiros', titulo: 'Fogo e bombeiros', t: 71.6, onde: [17, 8], metros: 20 },
  { nome: '7-caos-intenso', titulo: 'Caos intenso na ladeira', t: 40, onde: [0, 0], metros: 0 },
  { nome: '10-cadeira-provocada', ensaio: 'cadeira', t: 6.75, onde: [-8, 14], metros: 16 },
];
