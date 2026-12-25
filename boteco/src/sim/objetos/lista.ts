import type { Objeto } from '../tipos.ts';
import { type Ficha, FICHAS } from './fichas.ts';

/**
 * A lista de objetos tem ordem fixa: o que vira com efeito, os outros móveis e o que fica em cima deles. Quem percorre um grupo para no limite dele.
 * Só aqui se calcula onde cada grupo acaba.
 */
function quantosAntes(objetos: readonly Objeto[], doGrupo: (f: Ficha) => boolean): number {
  const fim = objetos.findIndex((o) => !doGrupo(FICHAS[o.tipo]));
  return fim < 0 ? objetos.length : fim;
}

export const quantosViram = (objetos: readonly Objeto[]): number => quantosAntes(objetos, (f) => f.vira !== null);
export const quantosMoveis = (objetos: readonly Objeto[]): number => quantosAntes(objetos, (f) => f.movel !== null);
