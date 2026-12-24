import type { Limite } from '../planta.ts';
import { LOTES, type Lugar } from './lotes.ts';
import { ESCADA1, ESCADA2, LADEIRINHA, LIMITE, N1, N2, RUA2_Z, RUA_Z, S1, S2 } from './terreno.ts';

/**
 * Cada pedaço da vila com nome. Vale a primeira que contém o ponto; o bar é sempre a primeira e a Avenida de Cima fica com o resto.
 * Os primeiros são os lotes, na ordem deles: o nome e a atração de cada um vêm do lugar que abriu ali nesta rodada. Os nomes de fora são fixos e nunca aparecem na tela.
 */
export interface Pedaco { nome: string; fechada: boolean; atracao: number; areas: Limite[]; /** Quantos metros quadrados por rodinha de conversa. 0: ninguém para aqui. */ papo: number }
const L = LIMITE, a = (x0: number, x1: number, z0: number, z1: number): Limite => ({ x0, x1, z0, z1 });
const aberto = (nome: string, atracao: number, papo: number, ...areas: Limite[]): Pedaco => ({ nome, fechada: false, atracao, papo, areas });
const calcada = (nome: string, z0: number, z1: number, xs: number[]): Pedaco[] => xs.slice(1).map((x1, i) => aberto(`${nome} ${i + 1}`, 5, 11, a(xs[i], x1, z0, z1)));
const NORTE = -10, C1 = [L.x0, -26, -8, 13, L.x1], C2 = [L.x0, -22, 0, 22, L.x1];

/** Lote com menos metros quadrados que isto recebe mais rodinhas, para não abrir vazio. */
const PEQUENO = 90;
export const PEDACOS: Pedaco[] = [
  ...LOTES.map((l, i): Pedaco => ({ nome: `Lote ${i + 1}`, fechada: true, atracao: 0, papo: !i ? 0 : (l.x1 - l.x0) * (l.z1 - l.z0) < PEQUENO ? 9 : 15, areas: [a(l.x0, l.x1, i ? l.z0 : -8, l.z1)] })),
  aberto('Mirante', 7, 11, a(13, LADEIRINHA.de, -12.5, ESCADA1.z0), a(11.2, 13.3, -8, N1)), aberto('Escadaria', 0, 0, a(13, ESCADA1.x1 + 0.15, ESCADA1.z0, ESCADA1.z1)), aberto('Ladeirinha', 3, 26, a(LADEIRINHA.de, LADEIRINHA.ate, NORTE - 0.3, LADEIRINHA.z1)),
  aberto('Pátio da Bica', 9, 10, a(ESCADA1.x1 + 0.15, 29.5, LADEIRINHA.z1, N1)), aberto('Largo do Cinema', 12, 10, a(LADEIRINHA.ate, L.x1, NORTE, LADEIRINHA.z1), a(29.5, L.x1, LADEIRINHA.z1, -3.9)), aberto('Passagem da Farmácia', 4, 12, a(39.5, L.x1, -3.9, N1)),
  aberto('Jardinzinho', 3, 12, a(-27.5, -25, -22.3, NORTE)), aberto('Vielinha', 3, 14, a(-12, -10, -27, NORTE)), aberto('Rua de Cima', 9, 11, a(L.x0, -26, NORTE, -5)), aberto('Porta da Igreja', 8, 11, a(-26, -12, NORTE, -5)),
  aberto('Frente da Escola', 9, 11, a(-12, 13, -12.5, -8), a(-12, -4.6, -8, -5), a(-16, -7, -5, -2.9)), aberto('Largo da Igreja', 14, 9, a(-31.5, -16, -5, N1)), aberto('Beco do Bar', 5, 9, a(-7, -4.6, -5, N1)),
  aberto('Terreiro da Academia', 9, 9, a(L.x0, ESCADA2.x1, S1, 18.4), a(-29.5, ESCADA2.x1, 18.4, ESCADA2.z0)), aberto('Escadão', 0, 0, a(-29.5, ESCADA2.x1, ESCADA2.z0, N2)), aberto('Feira da Ladeira', 17, 10, a(ESCADA2.x1, -8, S1, N2)), aberto('Praça do Coreto', 20, 9, a(-8, 8.5, S1, N2)),
  aberto('Beco do Restaurante', 5, 12, a(23.5, 25.8, S1, N2), a(8.5, 23.5, S1, 16.4), a(25.8, L.x1, S1, 15.4)),
  ...calcada('Calçada de cima', N1, RUA_Z.z0, C1), ...calcada('Calçada do meio', RUA_Z.z1, S1, C1), ...calcada('Calçada da praça', N2, RUA2_Z.z0, C2), ...calcada('Calçada de baixo', RUA2_Z.z1, S2, C2),
  aberto('Campinho', 16, 14, a(L.x0, -22, S2, L.z1)), aberto('Beco da Oficina', 4, 11, a(-22, -19.5, S2, L.z1), a(-19.5, -5.5, 50, L.z1)), aberto('Viela do Mercado', 5, 11, a(-5.5, -2.5, S2, L.z1), a(-2.5, 10.5, 50.4, L.z1)), aberto('Viela do Restaurante', 5, 11, a(10.5, 13.5, S2, L.z1), a(13.5, 26, 50, L.z1)),
  aberto('Jardim da Padaria', 8, 10, a(26, 29, S2, L.z1), a(29, L.x1, 48.6, L.z1), a(41, L.x1, S2, 48.6)),
  aberto('Avenida de Baixo', 0, 0, a(L.x0, L.x1, RUA2_Z.z0, RUA2_Z.z1)), aberto('Avenida de Cima', 0, 0, a(L.x0, L.x1, RUA_Z.z0, RUA_Z.z1)),
];
/** As regiões de um bairro pronto. */
export const regioesDe = (lugares: readonly Lugar[]) => PEDACOS.map(({ nome, fechada, atracao, areas }, i) => ({ nome: lugares[i]?.nome ?? nome, atracao: lugares[i]?.atracao ?? atracao, fechada, areas }));
export const pedacoEm = (x: number, z: number): number => { const i = PEDACOS.findIndex((p) => p.areas.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)); return i < 0 ? PEDACOS.length - 1 : i; };
