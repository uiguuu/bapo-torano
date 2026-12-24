import { FACETADO } from './facetado.ts';
import { MACIO } from './macio.ts';
import type { Modelo, Pecas } from './modelo.ts';
import { criarSimples } from './simples.ts';

/** Modelos disponíveis. O primeiro é o padrão do jogo. */
export const MODELOS = { facetado: { ...FACETADO, criarSimples }, macio: MACIO } satisfies Record<string, Modelo>;
export type NomeModelo = keyof typeof MODELOS;
export const MODELO_PADRAO: NomeModelo = 'facetado';

const prontas = new Map<string, Pecas>();
/** Um único conjunto de geometrias por modelo e forma, dividido por todos os moradores. */
export function pecasDe(nome: NomeModelo, simples = false): Pecas {
  const m: Modelo = MODELOS[nome]; if (simples && !m.criarSimples) return pecasDe(nome);
  const chave = `${nome} ${simples}`; let p = prontas.get(chave);
  if (!p) prontas.set(chave, (p = simples ? m.criarSimples!() : m.criar()));
  return p;
}
