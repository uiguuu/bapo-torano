import { coluna, linha, roda, COMPRAR, BEBER, L, N, O, S, VER } from '../bairro/desenho-paradas.ts';
import type { Equipe, Parada } from '../bairro/tipos.ts';
import type { Ponto } from '../util.ts';
import { BAR, CALCADA_N, CALCADA_S, LARGO, MERCADINHO, MIRANTE, OFICINA, PADARIA, PATIO, PRACA, RAMPA } from './regioes.ts';

/** Onde a vida da ladeira acontece quando ninguém está brigando. */
export const PARADAS: Parada[] = [
  // bar: encostado no balcão, na TV ou na janela olhando a rua
  ...linha(BAR, -2.72, [-1.8, 0.4, 2.5], N, BEBER), { x: 7.2, z: -3.6, dir: 2.2, regiao: BAR, gestos: VER }, ...linha(BAR, 3.65, [-0.6, 4.4, 7.0, 10.6], S, VER),
  ...linha(PADARIA, -1.75, [-21.0, -19.6, -18.2, -16.8], N, COMPRAR), { x: -14.1, z: -3.7, dir: N, regiao: PADARIA, gestos: VER }, ...roda(PADARIA, -17.8, 1.2, 2, 0.6),
  ...linha(LARGO, -6.1, [-11.8, -10.8, -9.8], N, VER), ...roda(LARGO, -7.2, -4.6, 3), ...roda(LARGO, -10.6, 2.4, 2, 1), ...linha(LARGO, 3.6, [-9.8, -7.4, -5.6], S, VER), { x: -4.7, z: -5.7, dir: N, regiao: LARGO, gestos: VER },
  ...linha(MIRANTE, -4.8, [18.8, 19.9], N, BEBER), ...linha(MIRANTE, -3.2, [17.2, 18.6, 22.0], S, VER), ...roda(MIRANTE, 13.6, -6.4, 3, 0.4), ...roda(MIRANTE, 14.6, -4.2, 2, 1.1),
  ...linha(PATIO, 1.75, [19.0, 20.4], N, VER), ...linha(PATIO, -1.6, [19.2, 20.6], S, VER), ...roda(PATIO, 17.4, 2.6, 3, 0.5), ...roda(PATIO, 21.4, 3.2, 2, 1.2),
  ...linha(RAMPA, 18.6, [-9.8, -8.9, -6.4, -5.5, -3.0, -2.1], N, COMPRAR), ...linha(RAMPA, 22.1, [-9.8, -8.9, -6.4, -5.5, -3.0, -2.1, 1.0, 1.9], S, COMPRAR), ...roda(RAMPA, 2.6, 17.2, 3, 0.2), ...roda(RAMPA, 2.0, 20.2, 2, 1),
  ...roda(PRACA, 7.2, 20.9, 2, 0.4), ...roda(PRACA, 8.4, 24.0, 3, 0.3), ...roda(PRACA, 8.4, 15.4, 3, 1), ...roda(PRACA, 11.4, 19.6, 2, 0.9), ...linha(PRACA, 24.2, [6.6, 11.2], S, VER),
  ...[14.5, 16.3, 17.1, 18.9, 19.7, 21.5].flatMap((x, i) => coluna(MERCADINHO, x, [20.5, 22.0], i % 2 ? O : L, VER)), ...linha(MERCADINHO, 24.4, [16.0, 18.8], S, VER), ...coluna(MERCADINHO, 21.9, [18.6], L, VER), ...coluna(MERCADINHO, 13.9, [16.8, 17.7], L, COMPRAR), { x: 21.0, z: 17.9, dir: N, regiao: MERCADINHO, gestos: VER },
  ...linha(OFICINA, 17.8, [-20.2, -18.8], S, VER), ...linha(OFICINA, 24.2, [-19.0, -17.4], S, VER), ...roda(OFICINA, -15.0, 21.0, 3, 0.6), { x: -14.1, z: 17.4, dir: O, regiao: OFICINA, gestos: COMPRAR },
  ...linha(CALCADA_N, 4.95, [-21.2, -15.0, -14.2], N, VER), ...roda(CALCADA_N, -18.6, 5.5, 2, 1.5), ...roda(CALCADA_N, -9.0, 5.5, 2, 1.4), ...roda(CALCADA_N, 1.4, 5.5, 2, 1.5), ...roda(CALCADA_N, 7.8, 5.5, 2, 1.2), ...linha(CALCADA_N, 4.95, [4.6, 10.2], N, VER),
  ...linha(CALCADA_S, 13.3, [6.4, 7.3, 8.2, 9.0], N, VER), ...linha(CALCADA_S, 13.75, [-1.2, -0.3], N, COMPRAR), ...linha(CALCADA_S, 13.9, [14.0, 15.6, 20.8, -14.6], S, VER), ...roda(CALCADA_S, -8.6, 13.3, 2, 1.4), ...roda(CALCADA_S, 12.4, 13.3, 2, 1.5), ...roda(CALCADA_S, 20.4, 13.2, 2, 0.2),
];

export const EQUIPES: Equipe[] = [
  { regiao: PADARIA, quantos: 2, postos: [-20.6, -18.0, -16.4].map((x) => ({ x, z: -3.5, dir: 0 })) },
  { regiao: MERCADINHO, quantos: 2, postos: [{ x: 15.7, z: 16.8, dir: -Math.PI / 2 }, { x: 15.7, z: 17.7, dir: -Math.PI / 2 }, { x: 18.8, z: 17.4, dir: 0 }] },
  { regiao: OFICINA, quantos: 1, postos: [{ x: -21.8, z: 17.0, dir: -Math.PI / 2 }, { x: -17.0, z: 18.9, dir: -Math.PI / 2 }] },
  { regiao: MIRANTE, quantos: 1, postos: [18.9, 20.4].map((x) => ({ x, z: -6.6, dir: 0 })) },
  { regiao: RAMPA, quantos: 3, postos: [{ x: -9.2, z: 16.6, dir: 0 }, { x: -5.8, z: 16.6, dir: 0 }, { x: -2.4, z: 16.6, dir: 0 }, { x: -5.8, z: 24.1, dir: Math.PI }, { x: 1.5, z: 24.1, dir: Math.PI }] },
];

const em = (regiao: number, l: [number, number][]) => l.map(([x, z]) => ({ x, z, regiao }));
export const REFUGIOS: (Ponto & { regiao: number })[] = [
  ...em(PADARIA, [[-22.2, 3.2], [-13.8, 3.2], [-22.2, -3.8], [-13.8, -1.6]]), ...em(LARGO, [[-12.2, -4.4], [-6.0, -6.4], [-5.0, -3.4]]), ...em(MIRANTE, [[17.0, -6.6], [22.2, -7.0], [13.0, -7.0], [22.3, -3.2]]),
  ...em(PATIO, [[17.0, 0.6], [21.6, -1.9], [21.8, 3.6]]), ...em(OFICINA, [[-22.0, 22.6], [-13.0, 18.6], [-15.6, 24.0]]), ...em(MERCADINHO, [[13.4, 24.4], [22.0, 24.0], [13.4, 15.6], [22.2, 15.4]]),
  ...em(RAMPA, [[-11.0, 20.4], [-11.0, 24.6], [-1.0, 24.6], [3.6, 24.4], [0.2, 15.4], [-11.0, 15.4]]), ...em(PRACA, [[11.6, 24.2], [7.0, 15.2], [11.6, 18.2]]),
  ...em(CALCADA_N, [[-22.2, 5.4], [-12.2, 5.4], [-5.8, 5.4], [-0.6, 5.4], [5.6, 5.4], [11.2, 5.4], [22.2, 5.2]]), ...em(CALCADA_S, [[-22.2, 13.5], [-15.4, 13.4], [-5.4, 13.6], [2.2, 13.8], [11.0, 13.4], [16.6, 13.4], [22.2, 13.4]]),
];
