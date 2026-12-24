import { hostil } from './estados.ts';
import type { Mundo } from './mundo.ts';
import { dist } from './util.ts';

/** Até onde dois brigões contam como a mesma confusão. */
const JUNTOS = 3;

/**
 * Focos simultâneos de briga. Um foco é um grupo de duas ou mais pessoas em que alguém está em ação contra outra.
 * Entram no mesmo grupo quem mira e quem é mirado, e brigões a até 3 m um do outro sem parede no meio.
 */
export function focos(m: Mundo): number[][] {
  const pai = new Map<number, number>(), raiz = (i: number): number => { let r = i; while (pai.get(r)! !== r) r = pai.get(r)!; return r; };
  const ativos = m.pessoas.filter((p) => hostil(p) && p.estado !== 'discutindo');
  for (const p of ativos) for (const i of [p.id, p.alvo]) if (!pai.has(i)) pai.set(i, i);
  for (const p of ativos) pai.set(raiz(p.id), raiz(p.alvo));
  for (let i = 0; i < ativos.length; i++) for (let j = i + 1; j < ativos.length; j++) {
    const a = ativos[i], b = ativos[j];
    if (dist(a, b) < JUNTOS && m.planta.enxerga(a.x, a.z, b.x, b.z)) pai.set(raiz(a.id), raiz(b.id));
  }
  const grupos = new Map<number, number[]>();
  for (const i of pai.keys()) { const r = raiz(i); grupos.set(r, [...(grupos.get(r) ?? []), i]); }
  return [...grupos.values()].filter((g) => g.length > 1);
}
