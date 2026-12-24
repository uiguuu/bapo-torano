import { type Golpe, GOLPES } from './tabela.ts';
/** Igual ao do jogo, em golpe.ts, sem trazer a simulação junto. */
export const ehGolpe = (a: string): a is Golpe => a in GOLPES;
