import { construir, type Muro } from '../bairro/construir.ts';
import type { Planta } from '../planta.ts';
import { BOTIJOES, GARRAFAS, MESAS, MOVEIS, SALAO } from './moveis.ts';
import { EQUIPES, PARADAS, REFUGIOS } from './paradas.ts';
import { BAR, CALCADA_N, CALCADA_S, ESCADA, LARGO, MERCADINHO, MIRANTE, OFICINA, PADARIA, PATIO, PRACA, RAMPA, RUA } from './regioes.ts';
import { ALTO, ARRIMOS, BEIRAIS, LIMITE, PISOS, RUA_Z } from './terreno.ts';

/**
 * A Ladeira, desenhada à mão. A rua desce da esquerda para a direita, em mão única. O bar fica no andar de cima de um sobrado,
 * com janelões a poucos passos da faixa dos carros. Uma escadaria liga o mirante ao pé do morro, e uma feira ocupa a rampa de pedestres.
 */

const janela = (de: number, ate: number, liga: number[] = []) => ({ de, ate, liga }), porta = janela;
const MUROS: Muro[] = [
  // bar: as janelas dão para o vazio, então não ligam a lugar nenhum
  { eixo: 'x', em: 4.2, de: -4.15, ate: 12.15, baixa: true, base: ALTO, vidros: [janela(-2.6, 0.6), janela(1.6, 5.0), janela(5.8, 9.2), janela(9.7, 11.5)] },
  { eixo: 'z', em: -4, de: -5, ate: 4.05, baixa: true, base: ALTO, portas: [porta(2.1, 3.8, [BAR, LARGO])] },
  { eixo: 'z', em: 12, de: -5, ate: 4.05, baixa: true, base: ALTO, portas: [porta(-4.6, -3.0, [BAR, MIRANTE])] },
  { eixo: 'x', em: -5, de: -4.15, ate: 12.15, baixa: false, base: ALTO },
  // padaria
  {
    eixo: 'x', em: 4.2, de: -23, ate: -12.85, baixa: true, base: ALTO,
    portas: [porta(-18.7, -16.5, [PADARIA, CALCADA_N])],
    vidros: [janela(-22.2, -19.4, [PADARIA, CALCADA_N]), janela(-15.8, -13.6, [PADARIA, CALCADA_N])]
  },
  { eixo: 'z', em: -13, de: -5, ate: 4.05, baixa: true, base: ALTO, portas: [porta(-1.2, 0.7, [PADARIA, LARGO])] },
  { eixo: 'x', em: -5, de: -23, ate: -12.85, baixa: false, base: ALTO },
  // oficina
  {
    eixo: 'x', em: 14.55, de: -23, ate: -11.85, baixa: true, base: ALTO,
    portas: [porta(-20.0, -16.6, [OFICINA, CALCADA_S])], vidros: [janela(-15.6, -12.8, [OFICINA, CALCADA_S])]
  },
  { eixo: 'z', em: -12, de: 14.7, ate: 25.4, baixa: true, base: ALTO, portas: [porta(19.9, 21.9, [OFICINA, RAMPA])] },
  // mercadinho, no térreo
  {
    eixo: 'x', em: 14.55, de: 12.35, ate: 23, baixa: true, base: 0,
    portas: [porta(16.8, 19.0, [MERCADINHO, CALCADA_S])],
    vidros: [janela(13.2, 16.2, [MERCADINHO, CALCADA_S]), janela(19.6, 22.4, [MERCADINHO, CALCADA_S])]
  },
  {
    eixo: 'z', em: 12.5, de: 14.7, ate: 25.4, baixa: true, base: 0, portas: [porta(18.4, 20.4, [MERCADINHO, PRACA])],
    vidros: [janela(21.2, 24.2, [MERCADINHO, PRACA])]
  },
];

const passagem = (x: number, z: number, a: number, b: number, largura = 3) => ({ x, z, largura, liga: [a, b] as [number, number] });
const AO_LONGO = [-20, -15, -10, -5, 0, 5, 10, 15, 20];
const area = (x0: number, x1: number, z0: number, z1: number) => [{ x0, x1, z0, z1 }];

export const LADEIRA: Planta = construir({
  nome: 'ladeira', limite: LIMITE, boteco: SALAO, relevo: PISOS, muros: MUROS, moveis: [...ARRIMOS, ...MOVEIS],
  mesas: MESAS, garrafas: GARRAFAS, botijoes: BOTIJOES, beirais: BEIRAIS,
  paradas: PARADAS, equipes: EQUIPES,
  refugios: [...SALAO.refugios.map((p) => ({ ...p, regiao: p.x < -4 ? LARGO : p.x > 12 ? MIRANTE : BAR })), ...REFUGIOS],
  regioes: [
    { nome: 'Bar da Laje', fechada: true, atracao: 5, areas: area(-4, 12, -9, 4.2) },
    { nome: 'Padaria', fechada: true, atracao: 7, areas: area(-24, -13, -9, 4.2) },
    { nome: 'Oficina', fechada: true, atracao: 4, areas: area(-24, -12, 14.55, 26) },
    { nome: 'Mercadinho', fechada: true, atracao: 8, areas: area(12.5, 24, 14.55, 26) },
    { nome: 'Largo', fechada: false, atracao: 7, areas: area(-13, -4, -9, 4.2) },
    { nome: 'Mirante', fechada: false, atracao: 8, areas: area(12, 24, -9, -2.6) },
    { nome: 'Escadaria', fechada: false, atracao: 0, areas: area(12, 16.05, -2.6, 4.3) },
    { nome: 'Pátio da bica', fechada: false, atracao: 6, areas: area(16.05, 24, -2.6, 4.2) },
    { nome: 'Rampa da feira', fechada: false, atracao: 12, areas: area(-12, 5, 14.4, 26) },
    { nome: 'Praça', fechada: false, atracao: 9, areas: area(5, 12.5, 14.4, 26) },
    { nome: 'Calçada de cima', fechada: false, atracao: 6, areas: area(-24, 24, 4.2, RUA_Z.z0) },
    { nome: 'Calçada de baixo', fechada: false, atracao: 6, areas: area(-24, 24, RUA_Z.z1, 14.55) },
    { nome: 'Rua', fechada: false, atracao: 0, areas: area(-24, 24, RUA_Z.z0, RUA_Z.z1) },
  ],
  passagens: [
    passagem(-11.85, 4.2, LARGO, CALCADA_N, 2.1), passagem(14.1, -2.6, MIRANTE, ESCADA),
    passagem(14.1, 4.3, ESCADA, CALCADA_N), ...[17.6, 21.6].map((x) => passagem(x, 4.2, PATIO, CALCADA_N)),
    ...AO_LONGO.flatMap((x) => [passagem(x, RUA_Z.z0, CALCADA_N, RUA), passagem(x === 10 ? 12.3 : x, RUA_Z.z1, RUA, CALCADA_S)]),
    ...[-10, -5, 0, 4].map((x) => passagem(x, 14.4, CALCADA_S, RAMPA)),
    ...[6.6, 10.4].map((x) => passagem(x, 14.4, CALCADA_S, PRACA)),
    ...[16, 20, 24].map((z) => passagem(5, z, RAMPA, PRACA)),
  ],
  ruas: [{ x0: -24, x1: 24, ...RUA_Z }], faixas: [{ x0: -13.2, x1: -10.4, ...RUA_Z }, { x0: 12.6, x1: 15.8, ...RUA_Z }],
  rodados: [
    { tipo: 'cadeira', x: -8.4, z: 5.5, dir: Math.PI / 2, acompanhada: true }, { tipo: 'cadeira', x: 9.6, z: 15.4, dir: Math.PI },
    { tipo: 'carrinho', x: 13.3, z: 15.3, dir: 0 }, { tipo: 'carrinho', x: 14.0, z: 15.3, dir: 0 },
    { tipo: 'carrinho', x: 1.4, z: 18.6, dir: Math.PI / 2 }, { tipo: 'carrinho', x: -8.0, z: 20.0, dir: Math.PI / 2 },
  ],
  vias: [{ pista: 8.2, velocidade: 7.6, intervalo: [2, 7], carros: 4, contorno: 9.8, dz: 0, vagas: [-17.8, -2, 3.9, 17.6], rodando: [-16, -1, 13], folga: 1 }],
  calcadas: [{ x0: -21, x1: 11, z0: 5, z1: 6 }, { x0: -21, x1: 21, z0: 13, z1: 14 }, { x0: 7, x1: 11.8, z0: 16, z1: 24 }],
});
