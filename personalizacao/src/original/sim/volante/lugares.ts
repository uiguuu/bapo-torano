/** Só o formato que tipos.ts e as poses usam. O resto do volante fica no jogo. */
export interface Carona { em: number; lugar: number; quer: number; fase: 'fora' | 'entrando' | 'dentro' | 'saindo'; x: number; z: number; susto: boolean }
