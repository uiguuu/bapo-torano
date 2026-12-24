import type { Mapa } from '../jogo/partida.ts';

/** Como cada lugar é chamado na tela de abertura. */
export const ONDE: Record<Mapa, string> = { ladeira: 'na ladeira', vila: 'na Vila São Jorge', quarteirao: 'no quarteirão', boteco: 'no boteco', patio: 'no pátio' };
