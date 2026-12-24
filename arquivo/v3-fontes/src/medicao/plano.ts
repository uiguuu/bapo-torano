import { mundoDeCarga } from '../jogo/partida.ts';
import { hostil } from '../sim/estados.ts';
import { Mundo } from '../sim/mundo.ts';

/** O que é medido e quanto. Os mesmos números valem no Node, no navegador e no painel do jogo. */
export interface Plano {
  semente: number;
  cargas: number[];
  /** Passos descartados: aquecem o código e levam a rodada até a confusão começar. */
  aquecimento: number;
  /** Cada amostra é um lote de passos, porque o relógio do navegador não enxerga um passo sozinho. */
  lotes: number; passosPorLote: number;
  lotesDesenho: number; quadrosPorLote: number; aquecimentoDesenho: number;
  /** Bonecos só desenhados, sem ninguém decidindo nada. */
  sinteticos: number[];
  largura: number; altura: number;
}
export const PLANO: Plano = {
  semente: 8, cargas: [26, 50, 100, 250, 500, 1000],
  aquecimento: 1800, lotes: 60, passosPorLote: 20,
  lotesDesenho: 30, quadrosPorLote: 5, aquecimentoDesenho: 20,
  sinteticos: [1000, 2500], largura: 1920, altura: 1080,
};
/** Versão curta, para conferir pelo painel sem esperar tanto. */
export const PLANO_RAPIDO: Plano = { ...PLANO, cargas: [26, 100, 250, 500, 1000], aquecimento: 1200, lotes: 25, lotesDesenho: 16, aquecimentoDesenho: 10, sinteticos: [1000] };

/** null é o boteco de verdade, com 26; um número é o pátio de carga. */
export const criarMundo = (semente: number, carga: number | null) => (carga === null ? new Mundo(semente) : mundoDeCarga(semente, carga));
export const brigando = (m: Mundo) => m.pessoas.filter(hostil).length;
