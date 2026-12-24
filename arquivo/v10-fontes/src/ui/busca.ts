const MAXIMO = 8;
/** Sem acento, sem maiúscula e sem espaço sobrando. */
export const simplificar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** Quem começa com o que foi digitado vem antes de quem só contém. */
export function buscar<P extends { nome: string }>(pessoas: readonly P[], texto: string): P[] {
  const q = simplificar(texto); if (!q) return [];
  const nota = (p: P) => { const n = simplificar(p.nome); return n === q ? 0 : n.startsWith(q) ? 1 : n.split(' ').some((x) => x.startsWith(q)) ? 2 : n.includes(q) ? 3 : 9; };
  return pessoas.map((p) => ({ p, v: nota(p) })).filter((x) => x.v < 9).sort((a, b) => a.v - b.v).slice(0, MAXIMO).map((x) => x.p);
}
