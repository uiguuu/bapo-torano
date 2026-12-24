import { construir, type Muro } from '../bairro/construir.ts';
import type { Planta } from '../planta.ts';
import { criarParadas, criarPassagens, criarRefugios, type Ocupado } from './espalhar.ts';
import { LUGARES } from './lotes.ts';
import { BAR as LUGAR_DO_BAR, botijoesDe, type Ligar, murosDe, SALAO } from './lugares.ts';
import { BOTIJOES as DE_FORA, FIXOS, GARRAFAS, MESAS } from './moveis.ts';
import { FICHAS_DA_VILA } from './moradores.ts';
import { PEDACOS, pedacoEm } from './regioes.ts';
import { AVENIDA, BEIRAIS, LIMITE, PISOS, RELEVO, RUA2_Z, RUA_Z } from './terreno.ts';

/**
 * Vila São Jorge: o mapa para mil moradores. Duas avenidas, dois níveis de morro e quinze lugares para entrar.
 * O terreno e os lotes são escolhidos; o interior de cada lugar sai da receita, e as conversas, os refúgios e as passagens saem do chão que sobra.
 */

const FORA = 0.55, dosDoisLados: Ligar = (x, z, eixo) => (eixo === 'x' ? [pedacoEm(x, z - FORA), pedacoEm(x, z + FORA)] : [pedacoEm(x - FORA, z), pedacoEm(x + FORA, z)]);
/** Vidro que dá para uma queda não é caminho. */
const seNivelado: Ligar = (x, z, eixo) => { const [dx, dz] = eixo === 'x' ? [0, FORA] : [FORA, 0]; return Math.abs(RELEVO.altura(x - dx, z - dz) - RELEVO.altura(x + dx, z + dz)) < 0.36 ? dosDoisLados(x, z, eixo) : []; };
const BAR = 0, BOTIJOES = [...botijoesDe(LUGAR_DO_BAR), ...DE_FORA];
const MUROS: Muro[] = LUGARES.flatMap((l) => murosDe(l, dosDoisLados, seNivelado));

const via = (dz: number, vagas: number[], rodando: number[]) => ({ pista: 8.2 + dz, velocidade: 7.6, intervalo: [2, 7] as const, carros: rodando.length + 1, contorno: 9.8 + dz, dz, vagas, rodando, folga: 2 });
const VIAS = [via(0, [-37, -11.5, 2.5, 16.5, 38.5], [-36, -14, 4, 27]), via(AVENIDA, [-38.5, -14, 9.6, 23.6, 36], [-30, -8, 16, 38])];
const faixa = (x0: number, z: { z0: number; z1: number }) => ({ x0, x1: x0 + 3.2, ...z });

function montar(): Planta {
  const { x0, x1 } = LIMITE, paredes = MUROS.flatMap((m) => { const g = 0.15, vaos = [...(m.portas ?? [])].sort((a, b) => a.de - b.de), l = []; let de = m.de; for (const v of [...vaos, { de: m.ate, ate: m.ate }]) { l.push(m.eixo === 'x' ? { nome: 'parede', h: 9, x0: de, x1: v.de, z0: m.em - g, z1: m.em + g } : { nome: 'parede', h: 9, x0: m.em - g, x1: m.em + g, z0: de, z1: v.de }); de = v.ate; } return l; });
  const fixos = [...paredes, ...SALAO.fixos, ...FIXOS], passagens = criarPassagens(fixos), portas = MUROS.flatMap((m) => (m.portas ?? []).map((v) => (m.eixo === 'x' ? { x: (v.de + v.ate) / 2, z: m.em } : { x: m.em, z: (v.de + v.ate) / 2 })));
  const ocupado: Ocupado = { fixos: [...fixos, ...BOTIJOES.map((b) => ({ x0: b.x - 0.2, x1: b.x + 0.2, z0: b.z - 0.2, z1: b.z + 0.2 }))], mesas: [...SALAO.mesas, ...MESAS], vaos: portas }, { paradas, equipes } = criarParadas(ocupado);
  return construir({
    nome: 'vila', limite: LIMITE, moradores: FICHAS_DA_VILA, insiste: { envolvidos: 300, vezes: 3 }, assenta: true, boteco: SALAO, relevo: PISOS, muros: MUROS, moveis: FIXOS, mesas: MESAS, garrafas: GARRAFAS, botijoes: BOTIJOES, beirais: BEIRAIS, paradas, equipes, passagens,
    refugios: [...SALAO.refugios.map((p) => ({ ...p, regiao: BAR })), ...criarRefugios(ocupado)], regioes: PEDACOS.map(({ nome, fechada, atracao, areas }) => ({ nome, fechada, atracao, areas })),
    rua: { x0, x1, ...RUA_Z }, ruas: [{ x0, x1, ...RUA_Z }, { x0, x1, ...RUA2_Z }], faixas: [faixa(-31.2, RUA_Z), faixa(-5.6, RUA_Z), faixa(21.8, RUA_Z), faixa(-24.4, RUA2_Z), faixa(2.6, RUA2_Z), faixa(28, RUA2_Z)], via: VIAS[0], vias: VIAS,
    rodados: [
      { tipo: 'cadeira', x: -20.4, z: 5.5, dir: Math.PI / 2, acompanhada: true }, { tipo: 'cadeira', x: 27.6, z: 14, dir: Math.PI }, { tipo: 'cadeira', x: 31.6, z: 20.2, dir: 0, acompanhada: true }, { tipo: 'cadeira', x: 39.8, z: 23.2, dir: 0 }, { tipo: 'cadeira', x: -23, z: -7.6, dir: Math.PI / 2, acompanhada: true },
      ...[[-39.2, -9.3], [-38.4, -9.3], [-37.6, -9.3], [-30.2, -14.6], [-33.8, -8.6], [-17.4, 20.2], [-24.6, 20], [-10.4, 23], [23, -7.6]].map(([x, z], i) => ({ tipo: 'carrinho' as const, x, z, dir: i > 4 ? Math.PI / 2 : 0 })),
    ],
    calcadas: [{ x0: -43, x1: -27, z0: 5, z1: 6 }, { x0: -7, x1: 43, z0: 5, z1: 5.9 }, { x0: -43, x1: 43, z0: 13.2, z1: 14.1 }, { x0: -43, x1: 43, z0: 29, z1: 30.1 }, { x0: -43, x1: 43, z0: 37.4, z1: 38.4 }, { x0: -43, x1: -14, z0: -9, z1: -6 }],
  });
}
export const VILA: Planta = montar();
