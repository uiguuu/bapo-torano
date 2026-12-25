/** Instantes fotografados por testes/capturas.mjs. `titulo` é uma rodada comum da galeria; `ensaio`, uma demonstração provocada. */
import type { Ensaio } from '../../src/sim/ensaio.ts';

/** `metros` é a largura enquadrada em torno de `onde`; 0 mostra o mapa todo. */
export interface Cena { nome: string; titulo?: string; ensaio?: Ensaio; t: number; onde: [x: number, z: number]; metros: number }

export const CENAS: readonly Cena[] = [
  { nome: '1-visao-geral', titulo: 'Briga lotada', t: 30, onde: [0, 0], metros: 0 },
  { nome: '2-briga-lotada', titulo: 'Briga lotada', t: 25, onde: [1.6, -0.8], metros: 9 },
  { nome: '3-embarque', titulo: 'Dois amigos pegam um carro', t: 14.7, onde: [-0.6, 10.4], metros: 7 },
  { nome: '4-fugiu-de-carro', titulo: 'Fugiu de carro', t: 44.4, onde: [5, 11.2], metros: 8 },
  { nome: '5-botijoes', titulo: 'Dos botijões ao carro', t: 40.68, onde: [18.4, 6.6], metros: 11 },
  { nome: '6-carro-explode', titulo: 'Dos botijões ao carro', t: 41.35, onde: [18.4, 6.6], metros: 11 },
  { nome: '7-capotou', titulo: 'Capotou, e quem dirigia voou', t: 24.15, onde: [17, 10.5], metros: 9 },
];
