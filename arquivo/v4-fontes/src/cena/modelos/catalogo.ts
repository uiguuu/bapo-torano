import { FACETADO } from './facetado.ts';
import { MACIO } from './macio.ts';
import type { Modelo, Pecas } from './modelo.ts';

/** Modelos disponíveis. O primeiro é o padrão do jogo. */
export const MODELOS = { facetado: FACETADO, macio: MACIO } satisfies Record<string, Modelo>;
export type NomeModelo = keyof typeof MODELOS;
export const MODELO_PADRAO: NomeModelo = 'facetado';

const prontas = new Map<NomeModelo, Pecas>();
/** Um único conjunto de geometrias por modelo, dividido por todos os moradores. */
export function pecasDe(nome: NomeModelo): Pecas {
  let p = prontas.get(nome);
  if (!p) prontas.set(nome, (p = MODELOS[nome].criar()));
  return p;
}
