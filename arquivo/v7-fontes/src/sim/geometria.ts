import type { Limite } from './planta.ts';

/** O segmento cruza este retângulo? */
export function cruza(r: Limite, x0: number, z0: number, x1: number, z1: number): boolean {
  let a = 0, b = 1;
  for (const [p, d, min, max] of [[x0, x1 - x0, r.x0, r.x1], [z0, z1 - z0, r.z0, r.z1]]) {
    if (d === 0) { if (p < min || p > max) return false; continue; }
    const u = (min - p) / d, v = (max - p) / d;
    a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    if (a > b) return false;
  }
  return true;
}
/** Algum destes retângulos corta o segmento? */
export function algumCruza(rs: readonly Limite[], x0: number, z0: number, x1: number, z1: number): boolean {
  const ax = Math.min(x0, x1), bx = Math.max(x0, x1), az = Math.min(z0, z1), bz = Math.max(z0, z1);
  for (const r of rs) if (r.x1 >= ax && r.x0 <= bx && r.z1 >= az && r.z0 <= bz && cruza(r, x0, z0, x1, z1)) return true;
  return false;
}
