import { type Mesa, type Ret, type Salao, SALAO as S } from '../planta.ts';
import type { Ponto } from '../util.ts';

/** O bar do andar de cima é o mesmo salão de sempre, quatro metros para a direita, sem a parte da calçada. Uma das mesas foi para o largo. */
const DX = 4, p = <T extends Ponto>(l: readonly T[]): T[] => l.map((q) => ({ ...q, x: q.x + DX }));
export const BAR_X = DX;
export const SALAO: Salao = {
  origem: { x: DX, z: 0 },
  fixos: S.fixos.filter((r) => r.nome !== 'vaso').map((r) => ({ ...r, x0: r.x0 + DX, x1: r.x1 + DX })),
  mesas: [...p(S.mesas.slice(0, 7)), { x: -6.8, z: -0.6, lugares: 2 }],
  garrafasBalcao: p(S.garrafasBalcao), balcao: p(S.balcao), dono: p(S.dono), sinuca: p(S.sinuca), mesaSinuca: p([S.mesaSinuca])[0], voltas: p(S.voltas),
  passeio: [{ x: 10.4, z: 3.4 }, { x: 5.0, z: 3.6 }, { x: 1.2, z: 3.6 }, { x: -2.4, z: 3.2 }, { x: -7.6, z: 2.6 }, { x: 13.8, z: -4.6 }],
  refugios: [
    { x: 11.3, z: -4.3 }, { x: 7.4, z: -4.4 }, { x: -3.2, z: 3.4 }, { x: 11.3, z: 3.4 }, { x: -3.3, z: -2.3 },
    { x: -5.2, z: 3.2 }, { x: -9.4, z: 2.8 }, { x: 13.6, z: -5.8 }, { x: 14.6, z: -3.6 }
  ],
};

const ret = (nome: string, x0: number, x1: number, z0: number, z1: number, h: number): Ret => ({ nome, x0, x1, z0, z1, h });
const barraca = (x: number, z: number): Ret => ret('barraca', x, x + 2.3, z, z + 0.9, 1);

export const MOVEIS: Ret[] = [
  // atrás dos comércios de cima só tem casa
  ret('casario', -23.2, -13, -8.2, -5.15, 3), ret('casario', -4, 12.15, -8.2, -5.15, 3),
  // padaria
  ret('balcao-pao', -21.6, -15.6, -2.9, -2.2, 1.05), ret('forno', -21.2, -18.8, -5, -4.2, 1.9),
  ret('estante-pao', -18.4, -15.6, -5, -4.5, 1.7), ret('geladeira-suco', -14.8, -13.3, -5, -4.2, 1.9),
  // largo
  ret('banca', -12.4, -9.2, -7.9, -6.6, 1.9), ret('arvore', -9.0, -8.4, -3.4, -2.8, 2),
  ret('canteiro', -8.4, -4.6, -8.1, -7.3, 0.45), ret('orelhao', -5.0, -4.4, -6.8, -6.2, 1.5),
  // mirante
  ret('canteiro', 13.4, 17.0, -8.1, -7.4, 0.45), ret('quiosque', 18.4, 21.2, -6.0, -5.3, 1.05),
  ret('quiosque-fundo', 18.4, 21.2, -8.1, -7.6, 1.5), ret('coqueiro', 22.2, 22.7, -4.1, -3.6, 2),
  // pátio da bica
  ret('fonte', 18.6, 20.8, -1.0, 1.2, 0.7), ret('canteiro', 22.3, 23.1, -2.2, 2.6, 0.45), ret('coqueiro', 16.7, 17.2, -1.7, -1.2, 2),
  // calçada de cima
  ret('poste', -17.15, -16.85, 6.1, 6.4, 2.6), ret('poste', -3.35, -3.05, 6.1, 6.4, 2.6),
  ret('poste', 12.05, 12.35, 6.1, 6.4, 2.6), ret('arvore', -20.8, -20.2, 5.7, 6.3, 2),
  ret('lixeira', 16.2, 16.6, 5.9, 6.3, 0.9), ret('arvore', 21.3, 21.9, 5.7, 6.3, 2),
  // rua: carros estacionados do outro lado da pista
  ret('fusca', -9.4, -5.8, 10.6, 12.2, 1.3), ret('perua', 7.4, 11.6, 10.6, 12.2, 1.7),
  // calçada de baixo
  ret('ponto', 6.0, 9.2, 13.7, 14.1, 0.5), ret('poste', 2.85, 3.15, 12.5, 12.8, 2.6),
  ret('poste', -13.65, -13.35, 12.5, 12.8, 2.6), ret('arvore', -21.2, -20.6, 12.6, 13.2, 2),
  ret('carrinho', -1.4, 0, 12.6, 13.3, 1.1), ret('lixeira', 18.0, 18.4, 12.6, 13.0, 0.9),
  // oficina
  ret('fusca', -21.4, -17.8, 18.4, 20.0, 1.3), ret('bancada', -23.1, -22.4, 15.6, 18.6, 1),
  ret('pneus', -14.0, -12.9, 23.9, 24.9, 0.9), ret('pneus', -22.6, -21.6, 23.9, 24.9, 1.2),
  ret('bancada', -20.2, -16.0, 24.8, 25.5, 1), ret('caixa', -15.4, -14.7, 16.6, 18.2, 0.95),
  // feira na rampa
  barraca(-10.4, 17.2), barraca(-7.0, 17.2), barraca(-3.6, 17.2), barraca(-10.4, 22.6), barraca(-7.0, 22.6), barraca(-3.6, 22.6), barraca(0.4, 22.6),
  // praça
  ret('canteiro', 5.8, 11.8, 24.7, 25.5, 0.45), ret('coqueiro', 6.0, 6.5, 22.6, 23.1, 2),
  ret('arvore', 10.8, 11.4, 16.0, 16.6, 2), ret('coqueiro', 5.8, 6.3, 16.0, 16.5, 2),
  // mercadinho
  ret('caixa', 14.4, 15.1, 16.4, 18.0, 0.95), ret('gondola', 15.0, 15.8, 19.8, 22.8, 1.15),
  ret('gondola', 17.6, 18.4, 19.8, 22.8, 1.15), ret('gondola', 20.2, 21.0, 19.8, 22.8, 1.15),
  ret('frios', 22.4, 23.1, 16.6, 22.6, 1.6), ret('freezer', 14.2, 21.4, 24.9, 25.5, 0.9),
  ret('bebidas', 20.2, 21.8, 16.4, 17.4, 1.05),
];

export const MESAS: Mesa[] = [
  { x: -20.8, z: 1.3, lugares: 2, garrafas: 1 }, { x: -15.0, z: 1.9, lugares: 2, garrafas: 1 }, // padaria
  { x: -10.6, z: -1.4, lugares: 3, garrafas: 1 }, // largo
  { x: 16.4, z: -5.0, lugares: 3, garrafas: 2 }, { x: 20.9, z: -4.0, lugares: 2, garrafas: 2 }, // mirante
  { x: 8.4, z: 18.2, lugares: 4, garrafas: 1 }, { x: 9.6, z: 21.6, lugares: 3, garrafas: 1 }, // dominó na praça
];
export const GARRAFAS: Ponto[] = [...[0, 1, 2, 3].map((k) => ({ x: 20.5 + k * 0.32, z: 16.7 })), { x: 18.9, z: -5.8 }, { x: 20.7, z: -5.8 }];
/** Cozinha do bar, forno da padaria, barraca de pastel, quiosque do mirante e a gaiola de revenda no pé da ladeira. */
export const BOTIJOES: Ponto[] = [
  { x: 4.45, z: -4.5 }, { x: -18.6, z: -3.9 }, { x: -1.0, z: 17.6 }, { x: 21.6, z: -6.6 }, { x: 18.2, z: 5.4 },
  { x: 18.75, z: 5.4 }, { x: 19.3, z: 5.4 }
];
