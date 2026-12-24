import { criarMundo as criarRodada, mundoDeCarga, rodadaPadrao } from '../jogo/partida.ts';
import { hostil } from '../sim/estados.ts';
import { Mundo } from '../sim/mundo.ts';

/** null é o boteco clássico, um número é o pátio de carga e o texto é um bairro com 120, inteiro no quadro ou de perto. */
export type Cena = null | number | 'ladeira' | 'ladeira-perto' | 'quarteirao' | 'quarteirao-perto';

/** O que é medido e quanto. Os mesmos números valem no Node, no navegador e no painel do jogo. */
export interface Plano {
  semente: number;
  cargas: Cena[];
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
  semente: 8, cargas: ['ladeira', 'ladeira-perto', 'quarteirao', 'quarteirao-perto', 26, 50, 100, 250, 500, 1000],
  aquecimento: 1800, lotes: 60, passosPorLote: 20,
  lotesDesenho: 30, quadrosPorLote: 5, aquecimentoDesenho: 20,
  sinteticos: [1000, 2500], largura: 1920, altura: 1080,
};
/** Versão curta, para conferir pelo painel sem esperar tanto. */
export const PLANO_RAPIDO: Plano = { ...PLANO, cargas: ['ladeira', 'ladeira-perto', 'quarteirao', 'quarteirao-perto', 100, 250, 500, 1000], aquecimento: 1200, lotes: 25, lotesDesenho: 16, aquecimentoDesenho: 10, sinteticos: [1000] };

export const criarMundo = (semente: number, cena: Cena) => (cena === null ? new Mundo(semente) : typeof cena === 'number' ? mundoDeCarga(semente, cena) : criarRodada(rodadaPadrao(cena.startsWith('ladeira') ? 'ladeira' : 'quarteirao', semente)));
export const nomeDaCena = (c: Cena) => (c === null ? '26 no boteco' : typeof c === 'number' ? `${c} no pátio` : `120 ${c.startsWith('ladeira') ? 'na ladeira' : 'no quarteirão'}, ${c.endsWith('perto') ? 'de perto' : 'inteiro no quadro'}`);
export const brigando = (m: Mundo) => m.pessoas.filter(hostil).length;
