import type { Mundo } from '../../src/sim/mundo.ts';
import { vilaDe } from '../../src/sim/vila/vila.ts';
import { LIMITE } from '../../src/sim/vila/terreno.ts';
import { DA_VILA } from '../../src/sim/perfis.ts';
import { Mundo as M } from '../../src/sim/mundo.ts';

/** Percorre a vila a pé, célula por célula, a partir da praça. Tudo que serve de destino tem de ficar no mesmo pedaço de chão. */
const C = 0.25, l = LIMITE, nx = Math.ceil((l.x1 - l.x0) / C), nz = Math.ceil((l.z1 - l.z0) / C);
export function alcancavel(m: Mundo): (x: number, z: number, folga?: number) => boolean {
  const visto = new Uint8Array(nx * nz), livre = (i: number, k: number) => i >= 0 && k >= 0 && i < nx && k < nz && m.grade.livre(l.x0 + (i + 0.5) * C, l.z0 + (k + 0.5) * C), cel = (x: number, z: number) => [Math.floor((x - l.x0) / C), Math.floor((z - l.z0) / C)];
  const [i0, k0] = cel(0, 17.2), fila = [k0 * nx + i0]; visto[fila[0]] = 1;
  while (fila.length) { const c = fila.pop()!, i = c % nx, k = (c - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (livre(i + a, k + b)) { const n = (k + b) * nx + i + a; if (!visto[n]) { visto[n] = 1; fila.push(n); } } }
  return (x, z, folga = 0.5) => { const [i, k] = cel(x, z), r = Math.ceil(folga / C); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (i + a >= 0 && i + a < nx && k + b >= 0 && k + b < nz && visto[(k + b) * nx + i + a]) return true; return false; };
}
export function auditar(m: Mundo): string[] {
  const planta = m.planta, b = planta.bairro!, ok = alcancavel(m), falhas: string[] = [], nome = (r: number) => b.regioes[r].nome, p2 = (q: { x: number; z: number }) => `${q.x.toFixed(1)},${q.z.toFixed(1)}`, dentro = (x: number, z: number, f: number) => planta.fixosPerto(x, z).find((r) => x > r.x0 - f && x < r.x1 + f && z > r.z0 - f && z < r.z1 + f);
  for (const q of b.paradas) if (!ok(q.x, q.z)) falhas.push(`parada presa ${nome(q.regiao)} ${p2(q)}`);
  for (const q of b.refugios) if (!ok(q.x, q.z)) falhas.push(`refúgio preso ${nome(q.regiao)} ${p2(q)}`);
  for (const e of b.equipes) for (const q of e.postos) if (!ok(q.x, q.z)) falhas.push(`posto preso ${nome(e.regiao)} ${p2(q)}`);
  b.regioes.forEach((r) => { for (const q of r.portas) if (!ok(q.x, q.z, 0.3)) falhas.push(`passagem fechada ${r.nome} ${p2(q)}`); });
  planta.mesas.forEach((q, i) => { const f = dentro(q.x, q.z, 0.55); if (f) falhas.push(`mesa ${i} ${p2(q)} dentro de ${f.nome}`); if (planta.mesas.some((o, j) => j > i && Math.hypot(o.x - q.x, o.z - q.z) < 2)) falhas.push(`mesa ${i} colada ${p2(q)}`); });
  for (const o of m.objetos) if (o.tipo === 'cadeira') { const f = dentro(o.x, o.z, 0.2); if (f) falhas.push(`cadeira ${p2(o)} dentro de ${f.nome}`); else if (!ok(o.x, o.z, 0.8)) falhas.push(`cadeira presa ${p2(o)}`); }
  for (const q of planta.botijoes) { const f = dentro(q.x, q.z, 0.1); if (f) falhas.push(`botijão ${p2(q)} dentro de ${f.nome}`); }
  for (const q of planta.rodados) { const f = dentro(q.x, q.z, 0.3); if (f) falhas.push(`rodado ${p2(q)} dentro de ${f.nome}`); if (!ok(q.x, q.z, 1)) falhas.push(`rodado preso ${p2(q)}`); }
  for (const q of planta.beirais) if (dentro(q.x, q.z, 0.25) || planta.relevo!.altura(q.x, q.z) > 2.6) falhas.push(`beiral ruim ${p2(q)}`);
  for (const p of m.pessoas) { const f = p.estado !== 'embarcado' && p.estado !== 'sentado' && dentro(p.x, p.z, 0.12); if (f) falhas.push(`${p.nome} nasceu em ${f.nome} ${p2(p)}`); else if (p.papel !== 'dono' && !ok(p.x, p.z, 0.8)) falhas.push(`${p.nome} nasceu preso ${nome(p.regiao)} ${p2(p)}`); }
  for (let a = 0; a < b.regioes.length; a++) if (!b.regioes[a].portas.length) falhas.push(`região sem saída ${nome(a)}`);
  return falhas;
}
export const mundoDaVila = (semente: number, habitantes = 1000) => new M(semente, { planta: vilaDe(semente), habitantes, ajustes: DA_VILA });
if (process.argv[1]?.endsWith('auditoria-vila.ts')) {
  const t = performance.now(), m = mundoDaVila(8), f = auditar(m), n = new Map<number, number>(); for (const p of m.pessoas) n.set(p.regiao, (n.get(p.regiao) ?? 0) + 1);
  console.log(`${m.pessoas.length} moradores, ${m.planta.bairro!.paradas.length} paradas, montou em ${(performance.now() - t).toFixed(0)} ms, ${f.length} falhas\n${f.slice(0, 90).join('\n')}`);
  console.log(m.planta.bairro!.regioes.map((r, i) => `${r.nome} ${n.get(i) ?? 0}`).join(' | '));
}
