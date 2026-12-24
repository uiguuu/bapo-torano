import type { Mundo } from '../mundo.ts';
import type { Pessoa } from '../tipos.ts';

/** Um em cada tantos pares de moradores se conhece, mesmo sem estar na mesma mesa. */
const UM_EM = 14;
/** Mesma mesa, mesma rodinha ou conhecido de longe. Depende só da semente e dos dois, e vale para a rodada toda. */
export function conhecidos(m: Mundo, a: Pessoa, b: Pessoa): boolean {
  if (a.grupo === b.grupo) return true;
  let h = Math.imul(Math.min(a.id, b.id) + 7, 40503049) ^ Math.imul(Math.max(a.id, b.id) + 7, 67867967) ^ Math.imul(m.semente + 3, 49979687);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
  return (h >>> 0) % UM_EM === 0;
}
