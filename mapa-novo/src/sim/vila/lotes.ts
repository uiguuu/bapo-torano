import type { Limite } from '../planta.ts';
import type { Lado, Obra, Tipo } from '../receitas/tipos.ts';
import { ALTO, N1, S1, S2 } from './terreno.ts';

/**
 * Os lotes da vila: onde ficam, para que lado abrem e o que cada lado aguenta. Isto não muda nunca.
 * O que ocupa cada um é sorteado por rodada, em sorteio.ts; o que existe lá dentro é assunto das receitas.
 */
export interface Lote extends Limite {
  base: number; rua: Lado; saidas?: Lado[]; janelas?: Lado[]; altas?: Lado[];
  /** Um lugar que já se sabe que cabe aqui, para o caso de o sorteio não achar nenhum. */
  reserva: readonly [tipo: Tipo, semente: number];
}
const lote = (tipo: Tipo, semente: number, x0: number, x1: number, z0: number, z1: number, base: number, rua: Lado, resto: Pick<Lote, 'saidas' | 'janelas' | 'altas'> = {}): Lote => ({ reserva: [tipo, semente], x0, x1, z0, z1, base, rua, ...resto });

/** O primeiro é sempre o do bar: é nele que mora o elenco e começa a desavença. */
export const LOTES: readonly Lote[] = [
  lote('bar', 3, -4.6, 11.2, -5, N1, ALTO, 'sul', { saidas: ['oeste', 'leste'], altas: ['norte'] }),
  lote('padaria', 1, -43.5, -31.5, -5, N1, ALTO, 'sul', { saidas: ['norte', 'leste'], altas: ['oeste'] }),
  lote('mercado', 2, -43.5, -27.5, -22, -10, ALTO, 'sul', { saidas: ['leste'], altas: ['norte', 'oeste'] }),
  lote('igreja', 1, -25, -12, -26, -10, ALTO, 'sul', { saidas: ['oeste', 'leste'], altas: ['norte'] }),
  lote('samba', 1, -10, 9, -26.5, -12.5, ALTO, 'sul', { saidas: ['oeste'], altas: ['norte'] }),
  lote('cinema', 4, 27.5, 43.5, -24, -10, 0, 'sul', { altas: ['norte'] }),
  lote('barbearia', 8, -16, -7, -2.9, N1, ALTO, 'norte', { saidas: ['oeste', 'leste'], janelas: ['sul'] }),
  lote('farmacia', 1, 29.5, 39.5, -3.9, N1, 0, 'sul', { saidas: ['norte', 'leste'] }),
  lote('academia', 1, -43.5, -29.5, 18.4, 28.4, ALTO, 'norte', { janelas: ['sul'], altas: ['oeste'] }),
  lote('restaurante', 1, 8.5, 23.5, 16.4, 28.4, 0, 'sul', { saidas: ['norte', 'oeste', 'leste'] }),
  lote('saude', 5, 25.8, 43.8, S1 + 0.9, 28.4, 0, 'sul', { saidas: ['norte'], janelas: ['leste'] }),
  lote('oficina', 1, -19.5, -5.5, S2, 50, 0, 'norte', { saidas: ['leste', 'sul'] }),
  lote('mercado', 5, -2.5, 10.5, S2, 50.4, 0, 'norte', { saidas: ['sul', 'oeste'] }),
  lote('restaurante', 6, 13.5, 26, S2, 50, 0, 'norte', { saidas: ['leste', 'oeste'] }),
  lote('padaria', 3, 29, 41, S2, 48.6, 0, 'norte', { saidas: ['sul', 'leste'] }),
];

/** Lugar pronto e posto no mapa. x e z são o meio do lote. */
export interface Lugar extends Lote { nome: string; tipo: Tipo; atracao: number; x: number; z: number; obra: Obra }
