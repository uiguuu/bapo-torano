import type { Muro } from '../bairro/construir.ts';
import type { Mesa, Ret, Salao } from '../planta.ts';
import type { Lado } from '../receitas/tipos.ts';
import type { Ponto } from '../util.ts';
import { type Lugar, LUGARES } from './lotes.ts';

/** Leva o que cada receita devolveu para as coordenadas do mapa e para os tipos que a simulação já conhece. */
const G = 0.15; // meia grossura de parede: ela fica toda dentro do lote
/** ligar: que regiões há dos dois lados de um vão. */
export type Ligar = (x: number, z: number, eixo: 'x' | 'z') => number[];

export const noMapa = <T extends Ponto>(l: Lugar, p: T): T => ({ ...p, x: l.x + p.x, z: l.z + p.z });
const levar = <T extends Ponto>(l: Lugar, ps: readonly T[]): T[] => ps.map((p) => noMapa(l, p));

export function murosDe(l: Lugar, ligar: Ligar, vazar: Ligar): Muro[] {
  return (['sul', 'norte', 'oeste', 'leste'] as const).map((lado: Lado): Muro => {
    const emX = lado === 'norte' || lado === 'sul', c = emX ? l.x : l.z, em = lado === 'norte' ? l.z0 + G : lado === 'sul' ? l.z1 - G : lado === 'oeste' ? l.x0 + G : l.x1 - G;
    const vaos = (vidro: boolean, f: Ligar) => l.obra.vaos.filter((v) => v.lado === lado && v.vidro === vidro).map((v) => { const de = c + v.de, ate = c + v.ate, m = (de + ate) / 2; return { de, ate, liga: emX ? f(m, em, 'x') : f(em, m, 'z') }; });
    return { eixo: emX ? 'x' : 'z', em, de: emX ? l.x0 : l.z0 + 2 * G, ate: emX ? l.x1 : l.z1 - 2 * G, baixa: !l.altas?.includes(lado), base: l.base, portas: vaos(false, ligar), vidros: vaos(true, vazar) };
  });
}
/** Móvel de receita: a cena desenha a partir da obra, que sabe a cor e o lado, e não pelo nome. */
export const DE_RECEITA = 'r:';
export const moveisDe = (l: Lugar): Ret[] => l.obra.pecas.map((p) => ({ nome: DE_RECEITA + p.nome, x0: l.x + p.x0, x1: l.x + p.x1, z0: l.z + p.z0, z1: l.z + p.z1, h: p.h }));
export const mesasDe = (l: Lugar): Mesa[] => levar(l, l.obra.mesas);
export const garrafasDe = (l: Lugar): Ponto[] => levar(l, l.obra.garrafas);
export const botijoesDe = (l: Lugar): Ponto[] => levar(l, l.obra.botijoes);

/** O salão do elenco sai da receita do bar. */
export const BAR = LUGARES[0], VIZINHANCA = LUGARES.slice(1);
const b = BAR.obra.bar!;
export const SALAO: Salao = {
  origem: { x: BAR.x, z: BAR.z }, fixos: moveisDe(BAR), mesas: mesasDe(BAR), garrafasBalcao: garrafasDe(BAR), balcao: levar(BAR, b.balcao), dono: levar(BAR, b.dono), sinuca: levar(BAR, b.sinuca), mesaSinuca: noMapa(BAR, b.mesaSinuca), voltas: levar(BAR, b.voltas), refugios: levar(BAR, b.refugios),
  passeio: [{ x: 12.1, z: 2.8 }, { x: 14.8, z: -4.2 }, { x: 12.1, z: -1 }, { x: -5.8, z: 2.6 }, { x: -5.8, z: -1 }, { x: -5.9, z: -4 }],
};
