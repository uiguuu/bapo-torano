import { consciente, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { CONTAGIO } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';
import { lotado, ofender } from './motivos.ts';

/** Como ver uma briga puxa outra. Com o contágio em 1, nada aqui interfere e nenhum sorteio acontece. */

/** Vizinhos que já não se bicavam. Faz parte da população: depende só da semente e dos dois, e vale para a rodada toda. */
export function temRixa(m: Mundo, a: Pessoa, b: Pessoa): boolean {
  if (a.grupo === b.grupo) return false;
  let h = Math.imul(Math.min(a.id, b.id) + 1, 73856093) ^ Math.imul(Math.max(a.id, b.id) + 1, 19349663) ^ Math.imul(m.semente + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
  return (h >>> 0) % CONTAGIO.rixas === 0;
}

/** Já que o circo pegou fogo, vai acertar as contas com um desafeto que está ali perto. */
export function puxarRixa(m: Mundo, p: Pessoa, gas: number): boolean {
  const e = m.ajustes.contagio - 1;
  if (e <= 0 || lotado(m, p.regiao, 1)) return false;
  let q: Pessoa | null = null, md: number = CONTAGIO.alcanceDaRixa;
  for (const o of m.pessoas) {
    const d = dist(o, p); if (o !== p && d < md && consciente(o) && !noAr(o) && temRixa(m, p, o) && m.planta.enxerga(p.x, p.z, o.x, o.z)) { md = d; q = o; }
  }
  if (!q || !m.rng.chance(CONTAGIO.chanceDeRixa * e * (0.4 + p.pavio + p.coragem * 0.5) * gas)) return false;
  ofender(m, p, q.id, 'rixa', 0.55);
  return true;
}
