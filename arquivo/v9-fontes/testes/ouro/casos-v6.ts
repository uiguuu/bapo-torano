/** Rodadas da ladeira que precisam sair idênticas às da versão 6 quando ninguém dirige. */
export interface CasoV6 { semente: number; moradores?: number; ensaio?: string }
export const CASOS_V6: CasoV6[] = [...[101, 118, 124, 132, 12, 133, 7, 19].map((semente): CasoV6 => ({ semente })), { semente: 5, moradores: 146 }, { semente: 88, ensaio: 'janela' }, { semente: 2, ensaio: 'incendio' }];
