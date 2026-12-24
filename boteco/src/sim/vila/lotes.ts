import type { Limite } from '../planta.ts';
import { fazer } from '../receitas/receitas.ts';
import type { Lado, Obra, Tipo } from '../receitas/tipos.ts';
import { ALTO, N1, S1, S2 } from './terreno.ts';

/**
 * A disposição da vila: que tipo de lugar fica em cada lote, para que lado abre e a semente que foi escolhida olhando as fotos.
 * O que existe dentro de cada um é assunto das receitas; trocar uma semente aqui troca o lugar inteiro.
 */
export interface Lote extends Limite { tipo: Tipo; semente: number; base: number; rua: Lado; saidas?: Lado[]; janelas?: Lado[]; altas?: Lado[]; atracao: number }
const lote = (tipo: Tipo, semente: number, x0: number, x1: number, z0: number, z1: number, base: number, rua: Lado, atracao: number, resto: Pick<Lote, 'saidas' | 'janelas' | 'altas'> = {}): Lote => ({ tipo, semente, x0, x1, z0, z1, base, rua, atracao, ...resto });

/** O bar é sempre o primeiro: é nele que mora o elenco e começa a desavença. */
export const LOTES: readonly Lote[] = [
  lote('bar', 3, -4.6, 11.2, -5, N1, ALTO, 'sul', 9, { saidas: ['oeste', 'leste'], altas: ['norte'] }),
  lote('padaria', 1, -43.5, -31.5, -5, N1, ALTO, 'sul', 8, { saidas: ['norte', 'leste'], altas: ['oeste'] }),
  lote('mercado', 2, -43.5, -27.5, -22, -10, ALTO, 'sul', 12, { saidas: ['leste'], altas: ['norte', 'oeste'] }),
  lote('igreja', 1, -25, -12, -26, -10, ALTO, 'sul', 9, { saidas: ['oeste', 'leste'], altas: ['norte'] }),
  lote('samba', 1, -10, 9, -26.5, -12.5, ALTO, 'sul', 14, { saidas: ['oeste'], altas: ['norte'] }),
  lote('cinema', 4, 27.5, 43.5, -24, -10, 0, 'sul', 13, { altas: ['norte'] }),
  lote('barbearia', 8, -16, -7, -2.9, N1, ALTO, 'norte', 6, { saidas: ['oeste', 'leste'], janelas: ['sul'] }),
  lote('farmacia', 1, 29.5, 39.5, -3.9, N1, 0, 'sul', 7, { saidas: ['norte', 'leste'] }),
  lote('academia', 1, -43.5, -29.5, 18.4, 28.4, ALTO, 'norte', 9, { janelas: ['sul'], altas: ['oeste'] }),
  lote('restaurante', 1, 8.5, 23.5, 16.4, 28.4, 0, 'sul', 11, { saidas: ['norte', 'oeste', 'leste'] }),
  lote('saude', 5, 25.8, 43.8, S1 + 0.9, 28.4, 0, 'sul', 9, { saidas: ['norte'], janelas: ['leste'] }),
  lote('oficina', 1, -19.5, -5.5, S2, 50, 0, 'norte', 8, { saidas: ['leste', 'sul'] }),
  lote('mercado', 5, -2.5, 10.5, S2, 50.4, 0, 'norte', 10, { saidas: ['sul', 'oeste'] }),
  lote('restaurante', 6, 13.5, 26, S2, 50, 0, 'norte', 10, { saidas: ['leste', 'oeste'] }),
  lote('padaria', 3, 29, 41, S2, 48.6, 0, 'norte', 8, { saidas: ['sul', 'leste'] }),
];

/** Lugar pronto e posto no mapa. x e z são o meio do lote. */
export interface Lugar extends Lote { nome: string; x: number; z: number; obra: Obra }
export const LUGARES: readonly Lugar[] = LOTES.map((l) => { const obra = fazer({ tipo: l.tipo, larg: l.x1 - l.x0, prof: l.z1 - l.z0, semente: l.semente, rua: l.rua, saidas: l.saidas, janelas: l.janelas, altas: l.altas }); return { ...l, nome: obra.nome, x: (l.x0 + l.x1) / 2, z: (l.z0 + l.z1) / 2, obra }; });
