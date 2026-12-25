import { criarMundo as criarRodada, rodadaPadrao } from '../jogo/partida.ts';
import { hostil } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';

/** Um número é a vila com tantos moradores; o texto é a ladeira com 120, inteira no quadro ou de perto. */
export type Cena = number | 'ladeira' | 'ladeira-perto';

/** O que é medido e quanto. Os mesmos números valem no Node e no navegador. */
export interface Plano {
  semente: number;
  cargas: Cena[];
  /** Passos descartados: aquecem o código e levam a rodada até a confusão começar. */
  aquecimento: number;
  /** Cada amostra é um lote de passos, porque o relógio do navegador não enxerga um passo sozinho. */
  lotes: number; passosPorLote: number;
  lotesDesenho: number; quadrosPorLote: number; aquecimentoDesenho: number;
  /** Moradores só desenhados, sem ninguém decidindo nada. */
  sinteticos: number[];
  largura: number; altura: number;
}
export const PLANO: Plano = {
  semente: 8, cargas: ['ladeira', 'ladeira-perto', 100, 250, 500, 1000],
  aquecimento: 1800, lotes: 60, passosPorLote: 20,
  lotesDesenho: 30, quadrosPorLote: 5, aquecimentoDesenho: 20,
  sinteticos: [1000], largura: 1920, altura: 1080,
};

export const criarMundo = (semente: number, cena: Cena) => (
  criarRodada(typeof cena === 'number' ? { ...rodadaPadrao('vila', semente), moradores: cena } : rodadaPadrao('ladeira', semente))
);
export const nomeDaCena = (c: Cena) => (
  typeof c === 'number' ? `${c} na vila` : `120 na ladeira, ${c === 'ladeira-perto' ? 'de perto' : 'inteira no quadro'}`
);
export const brigando = (m: Mundo) => m.pessoas.filter(hostil).length;
