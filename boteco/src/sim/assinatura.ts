import type { Objeto, Pessoa } from './tipos.ts';

/** Impressão digital do estado: duas rodadas iguais dão o mesmo texto. */
export function assinar(tick: number, pessoas: readonly Pessoa[], objetos: readonly Objeto[]): string {
  let h = 2166136261;
  const mix = (v: number) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619); };
  for (const p of pessoas) { mix(p.x); mix(p.y); mix(p.z); mix(p.vida); mix(p.trauma); mix(p.alvo); mix(p.estado.length); }
  for (const o of objetos) { mix(o.x); mix(o.y); mix(o.z); }
  return `${tick}:${(h >>> 0).toString(16)}`;
}
