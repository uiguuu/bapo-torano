// Conta triângulos de cada peça. Uso: node testes/geometria.ts
import { geometriaDe, TODAS, triangulos } from '../src/pecas/catalogo.ts';
import { ENCAIXES } from '../src/pecas/tipos.ts';
/** Triângulos que a peça desenha num morador: braços e pernas contam duas vezes. */
export function custo(p: (typeof TODAS)[number]): { triangulos: number; malhas: number } {
  let t = 0, n = 0; p.partes.forEach((a, i) => { const par = a.junta === 'bracos' || a.junta === 'pernas'; t += triangulos(geometriaDe(p, i).g) * (par ? 2 : 1); n += a.junta === 'bracos' ? 2 : 1; });
  return { triangulos: t, malhas: n };
}
if (import.meta.main) for (const e of ENCAIXES) console.log(e.padEnd(8), TODAS.filter((p) => p.encaixe === e).map((p) => `${p.id.split('.')[1]} ${custo(p).triangulos}`).join(', '));
