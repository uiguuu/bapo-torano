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
  /** Tempo entre decidir e acertar. 1 é o da versão 3; perto de 0,25 o golpe sai quase na hora. O que vem depois do contato não muda. */
  preparo: number;
  /** O quanto ver uma briga puxa mais gente: alcance, amigos, rixas antigas e lotação. */
  contagio: number;
  /** O quanto cada um insiste antes de cansar, fugir ou deixar pra lá. */
  teimosia: number;
  /** Dano recebido, sem mudar o tamanho dos empurrões. */
  fragilidade: number;
  /** Botijões que explodem. De 0,5 para cima, ligados. */
  perigos: number;
  /** Um carro passando pela rua. De 0,5 para cima, ligado. */
  transito: number;
  /** Só na ladeira: alguns moradores armados. De 0,5 para cima, ligado. */
  tiroteio: number;
  /** Só na ladeira: a briga da versão 6, com combinação, esquiva, chute, voadora e cadeirada. Em 0, a da versão 5, idêntica. */
  briga: number;
  /** Só na ladeira: fuga que sai do lugar, conhecidos que acodem e quem cobra o prejuízo. Em 0, como na versão 5. */
  espalha: number;
  /** Só na ladeira, com trânsito: moradores dirigem, pegam carona, estacionam e fogem de carro. Em 0, os carros da versão 6, sem ninguém dentro. */
  motoristas: number;
}
export const AJUSTES_PADRAO: Readonly<Ajustes> = { agressividade: 1, coragem: 1, forca: 1, arremesso: 1, agarrao: 1, gravidade: 1, desmaio: 1, letalidade: 1, preparo: 1, contagio: 1, teimosia: 1, fragilidade: 1, perigos: 0, transito: 0, tiroteio: 0, briga: 0, espalha: 0, motoristas: 0 };
/** Faixa aceita por ajuste. O painel e o endereço da página usam os mesmos limites. */
export const LIMITES_AJUSTE: Readonly<Record<keyof Ajustes, readonly [min: number, max: number]>> = {
  agressividade: [0.2, 2.5], coragem: [0.2, 2.5], forca: [0.4, 2.5], arremesso: [0, 3], agarrao: [0, 5], gravidade: [0.2, 2], desmaio: [0.2, 3], letalidade: [0, 3],
  preparo: [0.2, 1.5], contagio: [0, 4], teimosia: [0.4, 4], fragilidade: [0.4, 3], perigos: [0, 1], transito: [0, 1], tiroteio: [0, 1], briga: [0, 1], espalha: [0, 1], motoristas: [0, 1],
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

/** Escadas, beiradas e quedas do andar de cima. Só vale nos mapas com relevo. */
export const LADEIRA = {
  /** Subida por metro a partir da qual um corpo caído rola, o embalo para começar e a velocidade em que para. */
  ingreme: 0.35, embalo: 0.7, para: 0.55,
  puxa: 0.62, atrito: 1, tonto: 0.9,
  /** Uma batida a cada tantos radianos rolados, e quanto dói. */
  pancada: 4, dano: 3.2,
  /** Tropeço de quem corre na escada, por segundo. */
  tropeco: 0.2,
  /** Queda de um andar machuca mais que um tombo de jogado: até onde a conta vai. */
  quedaMaxima: 2.2,
  /** Chegou no chão mais depressa que isto: caiu de um andar para o outro. */
  quedaAlta: 8,
  /** Subir cansa: parte da velocidade perdida por unidade de subida. */
  subida: 0.55,
  /** Quanto a descida puxa um carro sem controle, e a derrapagem de lado que faz a roda bater na guia e virar. */
  carro: 5, guia: 2.7,
  /** Arrancada de quem levou um corpo no teto com o carro parado. */
  susto: 3.4,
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

/** Vidraça. Energia é massa vezes velocidade ao quadrado, com o corpo valendo 1: um empurrão forte ou um arremesso passa, uma corrida não. */
export const VIDRO = {
  resistencia: 10, arranhao: 2.2,
  massa: { corpo: 1, cadeira: 0.42, mesa: 1, garrafa: 0.12 },
  /** Parte da energia gasta para quebrar que sai do impulso, e o mínimo que sempre segue adiante. */
  custo: 0.6, sobraMinima: 0.12,
  dano: 7, danoMaximo: 18,
} as const;

/** Botijão e outras explosões. */
export const EXPLOSAO = {
  raio: 3.6, dano: 12, danoPorForca: 95, empurrao: 3, empurraoPorForca: 8, levanta: 0.25,
  /** Velocidade de impacto que faz um botijão começar a chiar, e quantos segundos ele aguenta. */
  pancada: 2.8, pavio: [1.6, 2.6] as [number, number], cadeia: 0.25, susto: 1.6, alcanceNoVidro: 1.25,
} as const;

/** O carro que passa na rua. Metros, segundos e metros por segundo. */
export const TRANSITO = {
  pista: 10, velocidade: 6.4, freio: 9, arranque: 2.4, margem: 4, intervalo: [12, 26] as [number, number],
  raio: 0.74, contorno: [-1.05, 0, 1.05] as readonly number[], frente: 1.8, altura: 1.2,
  /** A partir daqui o contato machuca em vez de só empurrar, e a partir daqui o motorista se assusta. */
  atropela: 1.7, assusta: 3.6,
  dano: 8, danoPorVelocidade: 6.5,
  /** Velocidade de um objeto ou de um corpo contra o carro que faz perder a linha. */
  vidroDoCarro: 5, corpoNoCarro: 3.2,
  /** Acima desta velocidade, quem surge na frente faz o motorista desviar em vez de só frear. */
  desvia: 4,
  guinada: 1.5, susto: 0.9, capota: 3.4,
  danoQueQueima: 26, pavio: [2.2, 3.6] as [number, number], explosao: 4.2, fuga: 1.8,
} as const;

/** O que muda quando ver briga puxa mais briga (contágio acima de 1). Cada unidade a mais soma estes valores. */
export const CONTAGIO = {
  alcance: 0.2, amigo: 0.6, lotacao: 0.35, esbarrao: 0.2,
  /** Um em cada tantos pares de moradores já não se bicava antes da rodada. Vendo briga, pode aproveitar a deixa. */
  rixas: 7, chanceDeRixa: 0.16, alcanceDaRixa: 3.4,
} as const;

/** Rotina e fuga no quarteirão. Nada disto vale no boteco clássico nem no pátio. */
export const BAIRRO = {
  /** Chance por gesto de ir embora de uma parada e de levantar da cadeira. Cresce a cada gesto. */
  vontadeDeSair: 0.12, vontadeDeLevantar: 0.03,
  /** Continua na mesma região ao escolher o próximo destino. */
  ficaNaRegiao: 0.45, senta: 0.25,
  clienteSai: 0.015,
  /** Quanto vale, no caminho, cada metro de asfalto fora da faixa para quem não tem pressa. */
  pesoDaRua: 4, pesoDeSentado: 70, folgaDeSentado: 0.32, desiste: 4,
  /** Até onde alguém pensa em fugir, a pé e passando pelas portas. É mais ou menos o comprimento do boteco. */
  fugaMaxima: 15,
  /** Segundos tentando chegar a um lugar antes de desistir. */
  paciencia: 45,
  /** Só no modo de rotas novas: bônus de uma região intocada e quanto uma rota pode perder para a melhor e ainda ser plausível. */
  bonusRegiaoNova: 5, margemPlausivel: 4,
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
  /** O quanto uma beirada tenta quem está com alguém nas mãos. Uma mesa vale 1,5. */
  beiral: 1.75,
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
  peso: { golpe: 0.6, empurrao: 0.4, esbarrao: 0.4, tropeco: 0.7, escorregao: 0.7, cadeira: 0.9, mesa: 1.2, garrafa: 1.2, arremessado: 1.4, parede: 1.5, vidro: 1.1, explosao: 1.2, atropelado: 1.2, escada: 0.9, rodas: 0.9, fogo: 0.8, tiro: 1, batida: 1 } satisfies Record<CausaDano, number>,
  pesadas: new Set<CausaDano>(['cadeira', 'garrafa', 'mesa', 'parede', 'arremessado', 'explosao', 'atropelado']),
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
    vidro: 3,       // vidraça quebrada
    nocaute: 6,
    eliminacao: 8,  // no lugar do nocaute, nunca os dois
  } satisfies Record<Feito, number>,
} as const;
