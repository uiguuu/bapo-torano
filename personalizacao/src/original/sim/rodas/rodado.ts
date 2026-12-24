/** Só os formatos que tipos.ts e as poses usam. O resto da física de rodas fica no jogo. */
export type TipoRodado = 'cadeira' | 'carrinho';
export interface Vinculo { em: number; empurra: number; quer: number; dona: number; cuida: number }
