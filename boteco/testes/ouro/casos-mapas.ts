import type { Ensaio } from '../../src/sim/ensaio.ts';
import type { Ajustes } from '../../src/sim/parametros.ts';

/** Rodadas dos mapas do jogo que só podem mudar de propósito. ate: em segundos; sem isto, vai até o fim. */
export interface Caso { mapa: 'ladeira' | 'vila'; semente: number; moradores?: number; ensaio?: Ensaio; ajustes?: Partial<Ajustes>; ate?: number }
/** De quantos em quantos segundos a rodada deixa uma marca. É o que diz quando uma rodada mudou, e não só que mudou. */
export const CADA = 10;
/** Nenhuma rodada da ladeira chega perto disto. */
export const LIMITE = 300;

export const CASOS: Caso[] = [
  // Uma mais comprida que a outra, para as threads terminarem juntas.
  { mapa: 'vila', semente: 1, ate: 60 }, { mapa: 'vila', semente: 4, ate: 60 }, { mapa: 'vila', semente: 9, ate: 60 },
  ...[3, 7, 12, 101, 118].map((semente): Caso => ({ mapa: 'ladeira', semente })),
  { mapa: 'ladeira', semente: 5, moradores: 146 },
  { mapa: 'ladeira', semente: 88, ensaio: 'janela' },
  { mapa: 'ladeira', semente: 2, ensaio: 'incendio' },
  // Briga morna, sem tiro: mais conversa, mais gente fugindo a pé e de carro.
  { mapa: 'ladeira', semente: 21, ajustes: { tiroteio: 0, contagio: 1, teimosia: 1, fragilidade: 1, letalidade: 1 } },
];
export const nome = (c: Caso) => `${c.mapa} ${c.semente}${c.moradores ? ` com ${c.moradores}` : ''}${c.ensaio ? `, ${c.ensaio}` : ''}${c.ajustes ? ', morna' : ''}`;
