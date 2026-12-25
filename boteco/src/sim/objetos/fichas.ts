/**
 * O que cada tipo de objeto é, em números. As regras leem a ficha e nunca o nome do tipo: um objeto novo é uma ficha nova.
 * null quer dizer "não dá". O desenho fica em cena/objetos.ts e o nome na tela em ui/objetos.ts.
 */
export type TipoObjeto = 'mesa' | 'cadeira' | 'garrafa';

/** O que fica no chão, ocupa lugar e desliza quando empurrado. */
export interface Movel {
  atrito: number;
  /** Quanto resiste a uma cadeira de rodas ou carrinho que bate nele, de 0 a 1, e quanto a água da mangueira leva. */
  firme: number; agua: number;
  /** No cálculo de caminho: fecha a passagem ou só atrapalha, e o espaço que pede em volta. */
  fecha: boolean; folga: number;
}
export interface Ficha {
  raio: number;
  /** Até onde para uma bala, de pé e caído. */
  altura: { pe: number; caido: number };
  /** Um corpo vale 1. Conta contra vidro, e entre dois móveis o mais leve é que sai do lugar. */
  massa: number;
  /** Quanto da pancada dele passa para um botijão. */
  noBotijao: number;
  /** null é coisa pequena, que fica em cima de mesa ou balcão e cai com qualquer tranco. */
  movel: Movel | null;
}

export const FICHAS: Readonly<Record<TipoObjeto, Ficha>> = {
  mesa: {
    raio: 0.5, altura: { pe: 0.75, caido: 0.5 }, massa: 1, noBotijao: 1,
    movel: { atrito: 6, firme: 0.85, agua: 0.25, fecha: true, folga: 0.2 },
  },
  cadeira: {
    raio: 0.24, altura: { pe: 0.75, caido: 0.5 }, massa: 0.42, noBotijao: 1,
    movel: { atrito: 5, firme: 0.3, agua: 0.5, fecha: false, folga: 0.18 },
  },
  garrafa: {
    raio: 0.09, altura: { pe: 0.4, caido: 0.4 }, massa: 0.12, noBotijao: 0.45,
    movel: null,
  },
};
