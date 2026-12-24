import { BOTECO, type Planta, type Ret, type Salao } from '../planta.ts';
import { construir, type Muro } from './construir.ts';
import { PARADAS } from './paradas.ts';
import { BECO, BOTECO_R, CALCADA_N, CALCADA_S, FARMACIA, MERCADO, PADARIA, PRACA } from './regioes.ts';
import type { Equipe } from './tipos.ts';

/**
 * O quarteirão, desenhado à mão. O boteco fica nas mesmas coordenadas do boteco clássico.
 * x cresce para a direita, z cresce em direção à câmera. Móveis precisam deixar 0,9 m para passar: os testes conferem.
 */

const P = 0.15; // meia parede
/** Mesmo salão do clássico. Só o ponto de passeio que ficaria dentro da fachada anda meio metro. */
const SALAO: Salao = { ...BOTECO.saloes[0], passeio: BOTECO.saloes[0].passeio.map((p) => (p.x === -2.4 ? { x: -2.4, z: 5.1 } : p)) };

/** Paredes do fundo e da esquerda são altas na cena; as que ficariam na frente de alguém são desenhadas baixas. */
const MUROS: Muro[] = [
  // fileira de cima: padaria, boteco, beco e farmácia
  { eixo: 'x', em: 4.2, de: -21.4, ate: -8, baixa: true, portas: [{ de: -15.7, ate: -13.1, liga: [PADARIA] }], vidros: [{ de: -20.6, ate: -16.6, liga: [PADARIA] }, { de: -12.4, ate: -9.0, liga: [PADARIA] }] },
  { eixo: 'x', em: 4.2, de: -8, ate: 8.15, baixa: true, portas: [{ de: -3.4, ate: -0.7, liga: [BOTECO_R] }, { de: 3.0, ate: 5.7, liga: [BOTECO_R] }], vidros: [{ de: -7.2, ate: -4.2, liga: [BOTECO_R] }, { de: 0.1, ate: 2.4, liga: [BOTECO_R] }] },
  { eixo: 'x', em: 4.2, de: 10.55, ate: 21.4, baixa: true, portas: [{ de: 14.6, ate: 17.0, liga: [FARMACIA] }], vidros: [{ de: 11.3, ate: 13.9, liga: [FARMACIA] }, { de: 17.6, ate: 20.8, liga: [FARMACIA] }] },
  { eixo: 'z', em: -8, de: -4.85, ate: 4.05, baixa: false },
  { eixo: 'z', em: 8, de: -4.85, ate: 4.05, baixa: true, portas: [{ de: -1.4, ate: 0.6, liga: [BOTECO_R] }] },
  { eixo: 'z', em: 10.7, de: -4.85, ate: 4.05, baixa: false },
  // fileira de baixo: mercado
  { eixo: 'x', em: 15.75, de: -21.4, ate: -5.3, baixa: true, portas: [{ de: -18.4, ate: -16.0, liga: [MERCADO] }, { de: -9.9, ate: -7.5, liga: [MERCADO] }], vidros: [{ de: -15.2, ate: -10.6, liga: [MERCADO] }] },
  { eixo: 'z', em: -5.45, de: 15.6 + 2 * P, ate: 25.4, baixa: true, portas: [{ de: 21.0, ate: 23.0, liga: [MERCADO] }], vidros: [{ de: 17.0, ate: 20.2, liga: [MERCADO] }] },
];

const ret = (nome: string, x0: number, x1: number, z0: number, z1: number, h: number): Ret => ({ nome, x0, x1, z0, z1, h });
const MOVEIS: Ret[] = [
  // padaria
  ret('balcao-pao', -19.4, -12.2, -2.9, -2.2, 1.05), ret('forno', -18.6, -16.2, -5, -4.2, 1.9), ret('estante-pao', -15.8, -11.6, -5, -4.5, 1.7),
  ret('estante-pao', -8.75, -8.1, -3.6, 1.6, 1.5), ret('geladeira-suco', -10.9, -9.4, -5, -4.2, 1.9),
  // beco
  ret('cacamba', 8.9, 10.55, -4.85, -3.75, 1.1), ret('engradados', 9.9, 10.6, 1.4, 2.1, 0.9),
  // farmácia
  ret('balcao-remedio', 13.4, 21.5, -2.8, -2.1, 1.05), ret('estante-remedio', 12.8, 21.5, -5, -4.5, 1.8),
  ret('gondola-remedio', 12.7, 13.4, -0.4, 2.4, 1.2), ret('gondola-remedio', 18.3, 19.0, -0.4, 2.4, 1.2), ret('balanca', 11.0, 11.6, 2.9, 3.5, 1.3),
  // calçada de cima
  ret('orelhao', -20.6, -20.0, 4.9, 5.5, 1.5), ret('arvore', 11.8, 12.4, 6.0, 6.6, 2.0), ret('arvore', -11.2, -10.6, 6.0, 6.6, 2.0), ret('poste', 9.15, 9.45, 6.35, 6.65, 2.6), ret('poste', -17.65, -17.35, 6.35, 6.65, 2.6),
  // rua
  ret('fusca', -14.6, -11.0, 7.2, 8.8, 1.3), ret('perua', 15.6, 19.8, 11.2, 12.8, 1.7),
  // calçada de baixo
  ret('carrinho', -4.3, -2.9, 14.3, 15.0, 1.1), ret('ponto', 4.6, 7.8, 15.0, 15.4, 0.5), ret('poste', 2.75, 3.05, 13.3, 13.6, 2.6), ret('arvore', -13.3, -12.7, 13.4, 14.0, 2.0), ret('lixeira', 9.2, 9.6, 13.4, 13.8, 0.9),
  // mercado
  ret('caixa', -14.6, -13.9, 17.2, 19.0, 0.95), ret('caixa', -12.2, -11.5, 17.2, 19.0, 0.95),
  ret('gondola', -18.7, -17.9, 20.6, 23.6, 1.15), ret('gondola', -15.7, -14.9, 20.6, 23.6, 1.15), ret('gondola', -12.7, -11.9, 20.6, 23.6, 1.15), ret('gondola', -9.7, -8.9, 20.6, 23.6, 1.15),
  ret('frios', -21.5, -20.8, 17.4, 23.4, 1.6), ret('freezer', -19.6, -7.0, 24.9, 25.5, 0.9), ret('bebidas', -7.0, -5.55, 17.6, 18.6, 1.05),
  // praça
  ret('fonte', 4.4, 7.2, 18.9, 21.7, 0.7), ret('canteiro', -4.0, -0.6, 24.7, 25.5, 0.45), ret('canteiro', 5.0, 12.0, 24.7, 25.5, 0.45), ret('canteiro', 20.6, 21.5, 19.4, 24.0, 0.45),
  ret('coqueiro', -3.6, -3.1, 17.2, 17.7, 2.0), ret('coqueiro', 9.4, 9.9, 17.4, 17.9, 2.0), ret('coqueiro', 2.0, 2.5, 23.0, 23.5, 2.0),
  ret('quiosque', 13.6, 16.4, 21.6, 22.3, 1.05), ret('quiosque-fundo', 13.6, 16.4, 23.9, 24.4, 1.5), ret('banca', 16.6, 20.0, 16.9, 18.3, 1.9),
];

const EQUIPES: Equipe[] = [
  { regiao: PADARIA, quantos: 2, postos: [-18.6, -16.4, -14.2, -12.6].map((x) => ({ x, z: -3.55, dir: 0 })) },
  { regiao: FARMACIA, quantos: 2, postos: [14.6, 17.0, 19.6].map((x) => ({ x, z: -3.6, dir: 0 })) },
  { regiao: MERCADO, quantos: 2, postos: [{ x: -13.1, z: 17.7, dir: -Math.PI / 2 }, { x: -13.1, z: 18.6, dir: -Math.PI / 2 }, { x: -10.8, z: 18.1, dir: -Math.PI / 2 }] },
  { regiao: PRACA, quantos: 1, postos: [14.2, 15.8].map((x) => ({ x, z: 23.0, dir: Math.PI })) },
  { regiao: CALCADA_S, quantos: 1, postos: [{ x: -3.6, z: 15.4, dir: Math.PI }] },
];

export const QUARTEIRAO: Planta = construir({
  nome: 'quarteirao', limite: { x0: -21.4, x1: 21.4, z0: -4.85, z1: 25.4 }, boteco: SALAO,
  regioes: [
    { nome: 'Boteco', fechada: true, atracao: 5, areas: [{ x0: -8, x1: 8, z0: -5, z1: 4.2 }] },
    { nome: 'Padaria', fechada: true, atracao: 8, areas: [{ x0: -22, x1: -8, z0: -5, z1: 4.2 }] },
    { nome: 'Farmácia', fechada: true, atracao: 5, areas: [{ x0: 10.7, x1: 22, z0: -5, z1: 4.2 }] },
    { nome: 'Mercado', fechada: true, atracao: 9, areas: [{ x0: -22, x1: -5.45, z0: 15.75, z1: 26 }] },
    { nome: 'Praça', fechada: false, atracao: 14, areas: [{ x0: -5.45, x1: 22, z0: 15.75, z1: 26 }] },
    { nome: 'Beco', fechada: false, atracao: 1, areas: [{ x0: 8, x1: 10.7, z0: -5, z1: 4.2 }] },
    { nome: 'Calçada de cima', fechada: false, atracao: 9, areas: [{ x0: -22, x1: 22, z0: 4.2, z1: 7 }] },
    { nome: 'Calçada de baixo', fechada: false, atracao: 7, areas: [{ x0: -22, x1: 22, z0: 13, z1: 15.75 }] },
    { nome: 'Rua', fechada: false, atracao: 0, areas: [{ x0: -22, x1: 22, z0: 7, z1: 13 }] },
  ],
  muros: MUROS, moveis: MOVEIS,
  mesas: [
    { x: -19.6, z: 1.4, lugares: 2, garrafas: 1 }, { x: -11.0, z: 1.6, lugares: 2, garrafas: 1 }, { x: -16.7, z: 0.3, lugares: 2, garrafas: 0 },
    { x: -2.2, z: 19.6, lugares: 4, garrafas: 1 }, { x: 0.8, z: 21.2, lugares: 3, garrafas: 1 }, // dominó
    { x: 11.2, z: 20.2, lugares: 3, garrafas: 2 }, { x: 11.0, z: 23.0, lugares: 2, garrafas: 1 }, { x: 18.6, z: 21.4, lugares: 3, garrafas: 2 },
  ],
  garrafas: [0, 1, 2, 3].map((k) => ({ x: -6.8 + k * 0.32, z: 17.8 })).concat([{ x: 14.1, z: 21.8 }, { x: 15.9, z: 21.8 }]),
  // cozinha do boteco, ao lado do forno da padaria, quiosque da praça e a gaiola de revenda na calçada do mercado
  botijoes: [{ x: 0.45, z: -4.5 }, { x: -11.25, z: -4.35 }, { x: 16.95, z: 22.7 }, { x: -20.95, z: 15.2 }, { x: -20.4, z: 15.2 }, { x: -19.85, z: 15.2 }],
  paradas: PARADAS, equipes: EQUIPES,
  refugios: [
    ...SALAO.refugios.map((p) => ({ ...p, regiao: p.z > 4.2 ? CALCADA_N : BOTECO_R })),
    ...([
      [-20.4, 3.4, PADARIA], [-9.6, 3.3, PADARIA], [-20.2, -3.8, PADARIA], [-9.4, -3.2, PADARIA],
      [20.6, 3.3, FARMACIA], [11.6, 1.4, FARMACIA], [12.0, -3.8, FARMACIA], [20.4, 0.4, FARMACIA],
      [-20.2, 24.2, MERCADO], [-16.8, 24.2, MERCADO], [-13.8, 20.2, MERCADO], [-6.4, 24.0, MERCADO], [-20.0, 16.6, MERCADO],
      [-0.2, 24.0, PRACA], [8.6, 23.6, PRACA], [3.2, 17.0, PRACA], [12.4, 17.2, PRACA], [20.0, 19.0, PRACA], [18.6, 24.6, PRACA], [-4.6, 24.0, PRACA],
      [8.7, -3.2, BECO], [9.2, 2.8, BECO],
      [-20.6, 6.3, CALCADA_N], [-14.4, 5.6, CALCADA_N], [-9.2, 5.6, CALCADA_N], [13.4, 5.6, CALCADA_N], [20.6, 5.6, CALCADA_N],
      [-20.4, 14.3, CALCADA_S], [-11.2, 14.4, CALCADA_S], [-6.4, 14.4, CALCADA_S], [0.8, 14.4, CALCADA_S], [8.4, 14.4, CALCADA_S], [13.6, 14.4, CALCADA_S], [20.4, 14.4, CALCADA_S],
    ] as const).map(([x, z, regiao]) => ({ x, z, regiao })),
  ],
  rua: { x0: -22, x1: 22, z0: 7, z1: 13 }, faixas: [{ x0: -2.2, x1: 1.0, z0: 7, z1: 13 }, { x0: 11.4, x1: 14.2, z0: 7, z1: 13 }],
});
