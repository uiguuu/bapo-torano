/**
 * O que cada tipo de objeto é, em números. As regras leem a ficha e nunca o nome do tipo: um objeto novo é uma ficha nova.
 * null quer dizer "não dá". O desenho fica em cena/objetos.ts e o nome na tela em ui/objetos.ts.
 */
export type TipoObjeto = 'mesa' | 'cadeira' | 'halter' | 'garrafa';

/** O que fica no chão, ocupa lugar e desliza quando empurrado. */
export interface Movel {
  atrito: number;
  /** Quanto resiste a uma cadeira de rodas ou carrinho que bate nele, de 0 a 1, e quanto a água da mangueira leva. */
  firme: number; agua: number;
  /** Quem esbarra: quanto do caminho ele cede, e quanto da velocidade ele leva, de pé e caído. */
  cede: number; leva: { pe: number; caido: number };
  /** No cálculo de caminho: fecha a passagem ou só atrapalha, e o espaço que pede em volta. */
  fecha: boolean; folga: number;
}
/** Vira com efeito: o que está em cima voa e quem está na frente se machuca. */
export interface Vira { peso: number; dano: number; empurrao: number }
export interface Pega {
  /** A que distância a mão chega, e metros a mais que ele parece estar na hora de escolher entre dois. */
  alcance: number; atras: number;
  /** Quem tem menos força que isto nem tenta. */
  forca: number;
  /** Quanto o preparo continua demorado mesmo com o golpe rápido. Ver regras/ritmo.ts. */
  peso: number;
}
export interface Arremesso {
  velocidade: number; giro: readonly [min: number, max: number];
  dano: number; empurrao: number;
  /** Folga para acertar um corpo, e o tranco em quem apara com um escudo. */
  raio: number; tranco: number;
}
export interface Ficha {
  // corpo
  raio: number;
  /** Até onde para uma bala, de pé e caído. */
  altura: { pe: number; caido: number };
  /** Um corpo vale 1. Conta contra vidro, e entre dois móveis o mais leve é que sai do lugar. */
  massa: number;
  /** Quanto da pancada dele passa para um botijão. */
  noBotijao: number;
  /** null é coisa pequena, que fica em cima de mesa ou balcão e cai com qualquer tranco. */
  movel: Movel | null;
  vira: Vira | null;
  /** Dá para sentar. */
  assento: boolean;
  /** Tempo para pôr de volta no lugar depois da briga, e a distância que faz valer a pena arrumar este antes dos outros. */
  arruma: { tempo: number; antes: number } | null;
  // nas mãos de alguém
  pega: Pega | null;
  arremesso: Arremesso | null;
  /** Dá para bater com ele sem soltar, e levantar na frente do corpo como escudo. */
  bate: boolean; escudo: boolean;
  // estrago
  /** Quebra na primeira batida e deixa uma poça deste tamanho. */
  quebra: { poca: number } | null;
  queima: boolean;
  /** Quem corre tropeça nele: nunca, só depois de derrubado, ou sempre, de tão baixo. */
  tropeca: 'nunca' | 'caido' | 'sempre';
  /** Quanto do dano dele vira trauma. Ver LETALIDADE, em parametros.ts. */
  trauma: number;
}

export const FICHAS: Readonly<Record<TipoObjeto, Ficha>> = {
  mesa: {
    raio: 0.5, altura: { pe: 0.75, caido: 0.5 }, massa: 1, noBotijao: 1,
    movel: { atrito: 6, firme: 0.85, agua: 0.25, cede: 0.08, leva: { pe: 0.12, caido: 0.2 }, fecha: true, folga: 0.2 },
    vira: { peso: 0.34, dano: 9, empurrao: 3.2 }, assento: false, arruma: { tempo: 1.3, antes: 3 },
    pega: null, arremesso: null, bate: false, escudo: false,
    quebra: null, queima: true, tropeca: 'nunca', trauma: 1.2,
  },
  cadeira: {
    raio: 0.24, altura: { pe: 0.75, caido: 0.5 }, massa: 0.42, noBotijao: 1,
    movel: { atrito: 5, firme: 0.3, agua: 0.5, cede: 0.75, leva: { pe: 0.35, caido: 0.35 }, fecha: false, folga: 0.18 },
    vira: null, assento: true, arruma: { tempo: 0.6, antes: 0 },
    pega: { alcance: 0.6, atras: 0, forca: 0, peso: 0.36 },
    arremesso: { velocidade: 6.6, giro: [7, 13], dano: 27, empurrao: 5, raio: 0.24, tranco: 2.6 },
    bate: true, escudo: true,
    quebra: null, queima: true, tropeca: 'caido', trauma: 0.9,
  },
  halter: {
    raio: 0.18, altura: { pe: 0.2, caido: 0.2 }, massa: 0.8, noBotijao: 1,
    movel: { atrito: 9, firme: 0.9, agua: 0.04, cede: 0.15, leva: { pe: 0.06, caido: 0.06 }, fecha: false, folga: 0.12 },
    vira: null, assento: false, arruma: null,
    pega: { alcance: 0.6, atras: 0.1, forca: 0.6, peso: 0.6 },
    arremesso: { velocidade: 5.6, giro: [2, 5], dano: 36, empurrao: 4.4, raio: 0.16, tranco: 3 },
    bate: false, escudo: false,
    quebra: null, queima: false, tropeca: 'sempre', trauma: 1.3,
  },
  garrafa: {
    raio: 0.09, altura: { pe: 0.4, caido: 0.4 }, massa: 0.12, noBotijao: 0.45,
    movel: null, vira: null, assento: false, arruma: null,
    pega: { alcance: 0.95, atras: 0.35, forca: 0, peso: 0.08 },
    arremesso: { velocidade: 8.2, giro: [13, 20], dano: 21, empurrao: 2.9, raio: 0.1, tranco: 1.7 },
    bate: false, escudo: false,
    quebra: { poca: 0.34 }, queima: false, tropeca: 'nunca', trauma: 1.2,
  },
};

export const TIPOS_DE_OBJETO = Object.keys(FICHAS) as TipoObjeto[];
/** Os tipos que têm certa característica, para montar uma tabela uma vez só. */
export const tiposQue = (serve: (f: Ficha) => boolean): TipoObjeto[] => TIPOS_DE_OBJETO.filter((t) => serve(FICHAS[t]));
