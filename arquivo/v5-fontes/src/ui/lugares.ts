import type { Mapa } from '../jogo/partida.ts';

/** Como cada lugar é chamado na tela de abertura, e para onde o botão discreto leva. */
export const LUGARES: Record<Mapa, { onde: string; outro: Mapa; convite: string }> = {
  ladeira: { onde: 'na ladeira', outro: 'quarteirao', convite: 'Abrir o quarteirão' },
  quarteirao: { onde: 'no quarteirão', outro: 'boteco', convite: 'Abrir o boteco clássico' },
  boteco: { onde: 'no boteco', outro: 'ladeira', convite: 'Abrir a ladeira' },
  patio: { onde: 'no pátio', outro: 'ladeira', convite: 'Abrir a ladeira' },
};
