import type { Mesa, Ret } from '../planta.ts';
import type { Ponto } from '../util.ts';
import { botijoesDe, garrafasDe, mesasDe, moveisDe, VIZINHANCA } from './lugares.ts';
import { ARRIMOS, AVENIDA } from './terreno.ts';

const ret = (nome: string, x0: number, x1: number, z0: number, z1: number, h: number): Ret => ({ nome, x0, x1, z0, z1, h });
const barraca = (x: number, z: number): Ret => ret('barraca', x, x + 2.3, z, z + 0.9, 1), arvore = (x: number, z: number) => ret('arvore', x - 0.3, x + 0.3, z - 0.3, z + 0.3, 2), coqueiro = (x: number, z: number) => ret('coqueiro', x - 0.25, x + 0.25, z - 0.25, z + 0.25, 2);
const poste = (x: number, z: number) => ret('poste', x - 0.15, x + 0.15, z - 0.15, z + 0.15, 2.6), lixeira = (x: number, z: number) => ret('lixeira', x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0.9);
const banco = (x: number, z: number) => ret('banco', x - 0.9, x + 0.9, z - 0.25, z + 0.25, 0.8), canteiro = (x0: number, x1: number, z0: number, z1: number) => ret('canteiro', x0, x1, z0, z1, 0.45);
const fusca = (x: number, z: number) => ret('fusca', x, x + 3.6, z, z + 1.6, 1.3), perua = (x: number, z: number) => ret('perua', x, x + 4.2, z, z + 1.6, 1.7), V = AVENIDA;

export const MOVEIS: Ret[] = [
  // o que fica atrás de tudo: casas do morro, quintal do bar e fim das vielas
  ret('morro', 9, 27.5, -27.2, -12.5, 5), ret('morro', 17, 27.5, -12.5, -10.2, 4.5), ret('casario', -44.2, -25, -27.2, -22.3, 3), ret('casario', -25, -12, -27.2, -26, 3), ret('casario', -12, 9, -27.2, -26.5, 3), ret('casario', 27.5, 44.2, -27.2, -24, 3.4), ret('quintal', -4.6, 11.2, -8, -5.15, 1.2),
  canteiro(-27.1, -25.4, -22.2, -21.2), ret('barreira', 43.5, 44.2, -24, -10, 2), ret('barreira', -44.2, -43.5, -22, -10, 2),
  // rua de cima e largo da igreja
  arvore(-41, -9.2), poste(-31.8, -9.6), arvore(-24, -9.3), arvore(-13.4, -9.4), poste(-9.4, -12.1), arvore(10.4, -11.8), poste(3, -8.3), lixeira(-26.6, -9.6), ret('carrinho', -8.2, -6.8, -9.2, -8.5, 1.1),
  ret('fonte', -24.6, -22, -2.2, 0.4, 0.7), banco(-28.8, -4.2), banco(-19, -4.2), arvore(-29.8, 2.9), arvore(-17.4, 2.8), coqueiro(-20, 3.2), canteiro(-28, -25.8, 1.2, 1.9), barraca(-20, 0.2), poste(-31, -4.4), lixeira(-16.6, -4.6),
  // mirante, ladeirinha, pátio da bica e largo do cinema
  coqueiro(13.6, -11.9), ret('quiosque', 13.6, 16.2, -9.6, -8.9, 1.05), poste(16.6, -3.1), arvore(19.4, -9.6), arvore(24.2, -9.5),
  ret('bica', 21.6, 23.6, -4.8, -4.2, 1.6), ret('fonte', 21.4, 23.8, -1.4, 1, 0.7), coqueiro(18, -4.2), coqueiro(27.6, 2.9), canteiro(18, 20.2, 3.1, 3.8), banco(25.6, -3.4), arvore(28.4, -1.2),
  ret('carrinho', 31.2, 32.6, -8.4, -7.7, 1.1), arvore(28.4, -9.2), coqueiro(42.8, -9), poste(39, -9.6), banco(36.6, -4.6), lixeira(33.6, -9.4), ret('orelhao', 42.6, 43.2, -5.2, -4.6, 1.5), canteiro(43, 43.8, -2.4, 2.6), arvore(40.4, -2.6),
  // calçadas da avenida de cima
  ...[-34, -14.6, 0.4, 14.6, 27.4, 40.6].map((x) => poste(x, 6.25)), ...[-39.4, 9.8, 34.4].map((x) => arvore(x, 6.05)), ...[-22.4, 19.2].map((x) => lixeira(x, 6.1)), ret('ponto', 30, 33.2, 13.7, 14.1, 0.5), ...[-40, -23.2, -9, 9.6, 26.8, 41].map((x) => poste(x, 12.65)), ...[-34, 21, 37].map((x) => arvore(x, 12.9)), ret('carrinho', -16.6, -15.2, 12.6, 13.3, 1.1), ret('orelhao', 13.8, 14.4, 12.5, 13.1, 1.5), lixeira(4.6, 12.8),
  fusca(-20.4, 10.6), perua(8, 10.6), fusca(30, 10.6),
  // terreiro da academia
  arvore(-42.6, 15.6), ret('pneus', -40.4, -39.4, 14.8, 15.8, 0.9), ret('pneus', -39.2, -38.2, 14.7, 15.7, 0.7), banco(-33, 15), arvore(-29.4, 15.6), coqueiro(-26.4, 20.4), ret('caixote', -43.6, -42.8, 17.2, 18, 0.7),
  // feira: três fileiras de barraca com corredores largos
  ...[-24, -20.6, -15.6, -12.2].flatMap((x, i) => [barraca(x + (i - 1.5) * 0.33, 17), barraca(x + (1 - i) * 0.33, 24.2)]), barraca(-22.4, 20.6), barraca(-17.93, 20.6), barraca(-12.5, 20.6), lixeira(-9.4, 27.4), arvore(-9, 15.6),
  // praça do coreto
  ...[[-2, 18.4], [2.6, 18.4], [-2, 22], [2.6, 22]].map(([x, z]) => ret('coluna-coreto', x - 0.12, x + 0.12, z - 0.12, z + 0.12, 2.4)), arvore(-6.6, 16), arvore(6.9, 16.2), arvore(-6.8, 26.8), coqueiro(6.6, 27), canteiro(-4.6, -1.6, 26.7, 27.5), canteiro(1.8, 4.8, 26.7, 27.5), canteiro(-1.4, 2, 15.4, 16.1), banco(-5.4, 23.8), banco(5.6, 23.8), poste(-4.2, 17.2), poste(4.8, 17.2), ret('banca', 5.4, 8.2, 18.8, 20, 1.9),
  // beco do restaurante
  ret('engradados', 25, 25.7, 27.6, 28.3, 0.95),
  // calçadas da avenida de baixo
  ...[-43, -18, 0.6, 20.6, 39.6].map((x) => poste(x, 6.25 + V)), ...[-30.4, 8.6, 30.6].map((x) => arvore(x, 6.05 + V)), ...[-10.6, 24.8].map((x) => lixeira(x, 6.1 + V)), ret('ponto', -12, -8.8, 13.7 + V, 14.1 + V, 0.5), ...[-26, -5, 19.6, 42.6].map((x) => poste(x, 12.65 + V)), arvore(-37, 12.9 + V), arvore(20.6, 13 + V), ret('orelhao', -24.6, -24, 12.5 + V, 13.1 + V, 1.5), lixeira(-1.4, 12.8 + V),
  fusca(-34, 10.6 + V), perua(-4, 10.6 + V), fusca(15.8, 10.6 + V),
  // campinho
  ret('gol', -42.6, -42, 44, 48, 1.9), ret('gol', -24, -23.4, 44, 48, 1.9), ret('arquibancada', -38, -28, 51, 52.6, 0.9), poste(-43.4, 39.6), poste(-22.6, 39.6), arvore(-43, 51.8), ret('caixote', -23.8, -23, 51.6, 52.4, 0.7),
  // becos e fundos da fileira da frente
  canteiro(-17.4, -13, 52.2, 53.1), arvore(-21.2, 52), ret('pneus', -7.4, -6.4, 51.8, 52.8, 1.2), ret('cacamba', 8.6, 10, 51.8, 53, 1.2), canteiro(-2, 4, 52.3, 53.1), canteiro(14, 20, 52.2, 53.1), ret('engradados', 24.6, 25.3, 52, 52.7, 0.95), arvore(27.5, 50.4), coqueiro(42.9, 41), arvore(42.6, 47.6), banco(35, 52.4), canteiro(37, 43, 52.3, 53.1), canteiro(29.4, 33, 52.3, 53.1), ret('fonte', 38.4, 40.4, 49.6, 51.6, 0.7),
];
export const FIXOS: Ret[] = [...ARRIMOS, ...MOVEIS, ...VIZINHANCA.flatMap(moveisDe)];

const mesa = (x: number, z: number, lugares: number, garrafas: number): Mesa => ({ x, z, lugares, garrafas });
/** Mesas de fora: padaria, bica, cinema, dominó na praça, pastel na feira, posto, e as cadeiras de quem assiste ao jogo. */
export const MESAS: Mesa[] = [
  ...VIZINHANCA.flatMap(mesasDe),
  mesa(-34.6, -7, 3, 1), mesa(-37.8, -7.2, 3, 1), mesa(-28.6, -1.4, 3, 1), mesa(-26.8, -3, 2, 1), mesa(-18, -1.8, 3, 1), mesa(-10, -7, 3, 2), mesa(-6.8, -6.4, 2, 2), mesa(6.4, -10.4, 3, 2), mesa(-1.4, -10.4, 3, 2),
  mesa(19.4, -2, 3, 1), mesa(26.4, 0.4, 3, 1), mesa(19.6, 1.2, 3, 2), mesa(30.4, -6.4, 3, 1), mesa(38, -7, 3, 1), mesa(41.6, -6.8, 3, 2), mesa(41.4, 1.6, 2, 1),
  mesa(-36, 16.6, 3, 1), mesa(-27.6, 18, 3, 1), mesa(-23.6, 22.6, 3, 1), mesa(-18.8, 22.6, 3, 1), mesa(-14, 22.6, 3, 1), mesa(-10.2, 19, 3, 2), mesa(-10.4, 23.2, 3, 2), mesa(-22, 19, 3, 1), mesa(-16.6, 19, 3, 1), mesa(-18.6, 26.6, 3, 1), mesa(-14, 26.8, 3, 1), mesa(-23, 26.8, 3, 1),
  mesa(-5.6, 19.2, 4, 1), mesa(-5.4, 21.6, 4, 1), mesa(5.6, 21.9, 4, 1), mesa(-0.8, 24.6, 4, 1), mesa(2.6, 24.4, 4, 1), mesa(-5.6, 25.4, 2, 1), mesa(5.4, 25.6, 3, 1),
  mesa(31.4, 50.4, 3, 2), mesa(34.6, 50.4, 3, 1), mesa(27.5, 46.4, 2, 2), mesa(-4, 45, 2, 1), mesa(12, 46, 2, 2), mesa(-33, 49.6, 2, 1), mesa(-29.6, 49.6, 2, 1), mesa(-36.6, 49.6, 2, 1),
];
export const GARRAFAS: Ponto[] = [...VIZINHANCA.flatMap(garrafasDe), { x: 14.2, z: -9.2 }, { x: 14.8, z: -9.2 }, { x: 15.6, z: -9.2 }, { x: -19.6, z: 0.6 }, { x: -18.4, z: 0.6 }];
/** Cozinhas, barracas de fritura e a gaiola de revenda do pé da ladeira. */
export const BOTIJOES: Ponto[] = [...VIZINHANCA.flatMap(botijoesDe), { x: -20.4, z: 18.3 }, { x: -12.6, z: 25.6 }, { x: 16.6, z: -9.2 }, { x: 28.8, z: -7.8 }, { x: 27.4, z: 5.4 }, { x: 27.95, z: 5.4 }, { x: 28.5, z: 5.4 }];
