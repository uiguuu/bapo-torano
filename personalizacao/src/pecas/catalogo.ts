import type * as T from 'three';
import { BIGODES } from './bigodes.ts';
import { CABELOS } from './cabelos.ts';
import { CALCAS } from './calcas.ts';
import { CHAPEUS } from './chapeus.ts';
import { EXTRAS } from './extras.ts';
import { apertar } from './kit/cabeca.ts';
import { OCULOS } from './oculos.ts';
import { ROUPAS } from './roupas.ts';
import { SAPATOS } from './sapatos.ts';
import type { Aperto, Encaixe, Peca } from './tipos.ts';

export const CATALOGO: Record<Encaixe, readonly Peca[]> = { chapeu: CHAPEUS, cabelo: CABELOS, oculos: OCULOS, bigode: BIGODES, roupa: ROUPAS, calca: CALCAS, sapato: SAPATOS, extra: EXTRAS };
export const TODAS: readonly Peca[] = Object.values(CATALOGO).flat();
const porId = new Map(TODAS.map((p) => [p.id, p]));
export const pecaDe = (id: string): Peca | undefined => porId.get(id);

const prontas = new Map<string, T.BufferGeometry>();
/** Geometria de uma parte, feita uma vez e dividida por todos. variante separa o lado do braço e o cabelo achatado por cada chapéu. */
export function geometriaDe(p: Peca, parte: number, lado: 1 | -1 = 1, aperta?: Aperto): { chave: string; g: T.BufferGeometry } {
  const a = p.partes[parte], chave = `${p.id}/${parte}${a.junta === 'bracos' ? (lado > 0 ? 'E' : 'D') : ''}${aperta ? `~${aperta.tipo[0]}${aperta.frente},${aperta.tras},${aperta.alto ?? 0}` : ''}`;
  let g = prontas.get(chave);
  if (!g) { g = a.junta === 'bracos' ? a.criar(lado) : a.criar(); if (aperta) { const solto = g; g = apertar(solto, aperta); solto.dispose(); } prontas.set(chave, g); }
  return { chave, g };
}
export const triangulos = (g: T.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
