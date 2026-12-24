import type { CausaDano, Feito } from './tipos.ts';

/** Números que mudam o jeito da rodada. Mexa aqui antes de caçar valores nas regras. */

/** Passo fixo da simulação, em segundos. */
export const DT = 1 / 60;

/** Multiplicadores do painel de ajustes. 1 é o ritmo de base. */
export interface Ajustes {
  /** Pavio e vontade de continuar brigando. */
  agressividade: number;
  /** Encarar em vez de fugir. */
  coragem: number;
  /** Dano e distância dos empurrões. */
  forca: number;
  /** Vontade de pegar cadeira e garrafa. */
  arremesso: number;
  /** Vontade de agarrar e jogar outro morador. */
  agarrao: number;
  gravidade: number;
  /** Tempo apagado no chão. */
  desmaio: number;
  /** Facilidade de morrer. 0 desliga as mortes; 2 corta os limites pela metade. */
  letalidade: number;
}
export const AJUSTES_PADRAO: Readonly<Ajustes> = { agressividade: 1, coragem: 1, forca: 1, arremesso: 1, agarrao: 1, gravidade: 1, desmaio: 1, letalidade: 1 };
/** Faixa aceita por ajuste. O painel e o endereço da página usam os mesmos limites. */
export const LIMITES_AJUSTE: Readonly<Record<keyof Ajustes, readonly [min: number, max: number]>> = {
  agressividade: [0.2, 2.5], coragem: [0.2, 2.5], forca: [0.4, 2.5], arremesso: [0, 3], agarrao: [0, 5], gravidade: [0.2, 2], desmaio: [0.2, 3], letalidade: [0, 3],
};

/** Medidas do corpo, em metros. Todos os moradores usam o mesmo modelo. */
export const CORPO = {
  raio: 0.28,
  altura: 1.38, sentado: 1.5, abaixado: 0.78, deitado: 0.5,
  /** Altura em que um objeto ou uma pessoa fica quando erguido. */
  maos: 1.42,
} as const;

export const FISICA = {
  gravidade: 9.8,
  atritoEmPe: 4.4,
  /** Quem cai desliza mais do que quem está de pé. */
  atritoNoChao: 3.4,
  empurraoMaximo: 11,
  /** Velocidade de empurrão a partir da qual bater em parede ou balcão machuca. */
  pancadaNaParede: 2.6,
} as const;

export const BRIGA = {
  alcance: 0.98,
  /** Acima disto no mesmo salão, os outros pensam duas vezes antes de entrar. */
  lotacao: 8,
  chanceEmpurrao: 0.2,
} as const;

/** Uma pessoa empurrada derruba a próxima. */
export const CADEIA = {
  velocidadeMinima: 1.8,
  /** Quanto do empurrão passa adiante e quanto fica com quem bateu. */
  repasse: 0.8, sobra: 0.5,
  quedaBase: 0.12, quedaPorVelocidade: 0.24,
} as const;

/** Correr sem olhar para o chão. */
export const ACIDENTE = {
  velocidadeMinima: 1.9, intervalo: 2.5,
  chanceEscorregar: 0.38, chanceTropecar: 0.22,
  /** Dano do tombo por metro por segundo de corrida. */
  danoTropeco: 2, danoEscorregao: 2.6,
} as const;

export const AGARRAO = {
  chance: 0.13, alcancar: 0.3, erguer: 0.5, girar: 0.6,
  velocidade: 4.3, velocidadePorForca: 2.2, subida: 2.9, dano: 14,
} as const;

/** Levantar uma cadeira na frente do corpo. */
export const ESCUDO = { alcance: 0.95, chance: 0.4, porCoragem: 0.35, antecedencia: 0.34, duracao: 0.95, abertura: 1.15 } as const;

/**
 * Quando a vida zera, a pessoa desmaia. Morre em vez disso se valer uma destas regras, sem sorteio:
 * 1. o trauma acumulado na rodada chegou a traumaFatal;
 * 2. a pancada final foi pesada e passou da vida que restava em pelo menos sobraFatal.
 * A vida volta em parte depois do desmaio; o trauma não. Por isso o segundo apagão costuma ser o último.
 */
export const LETALIDADE = {
  traumaFatal: 88, sobraFatal: 14,
  /** Quanto de cada dano vira trauma. Soco conta menos; queda do alto e cabeça na parede contam mais. */
  peso: { golpe: 0.6, empurrao: 0.4, esbarrao: 0.4, tropeco: 0.7, escorregao: 0.7, cadeira: 0.9, mesa: 1.2, garrafa: 1.2, arremessado: 1.4, parede: 1.5 } satisfies Record<CausaDano, number>,
  pesadas: new Set<CausaDano>(['cadeira', 'garrafa', 'mesa', 'parede', 'arremessado']),
} as const;

/** Pontos do ranking. Só contam consequências; quem recebe não pontua. Regras em regras/bagunca.ts, classificação em placar.ts. */
export const BAGUNCA = {
  /** Um ponto a cada tanto de dano causado, somando todas as vítimas. */
  danoPorPonto: 10,
  /** Cada tombo entra numa linha só: queda, jogado, cadeia ou armadilha. Se apagou, vale nocaute ou eliminação no lugar. */
  pontos: {
    objeto: 2,      // cadeira ou garrafa arremessada que acertou alguém
    queda: 2,       // derrubou alguém
    jogado: 4,      // jogou um morador no chão
    cadeia: 3,      // derrubou alguém usando o corpo de outra pessoa
    armadilha: 3,   // alguém caiu na bebida ou na cadeira que ficou no caminho
    mesa: 4,
    garrafa: 1,
    nocaute: 6,
    eliminacao: 8,  // no lugar do nocaute, nunca os dois
  } satisfies Record<Feito, number>,
} as const;
