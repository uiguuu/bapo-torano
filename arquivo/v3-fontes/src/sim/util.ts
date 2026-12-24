import { arco } from './contas.ts';
/** Contas de plano usadas por toda a simulação. */
export interface Ponto { x: number; z: number }

export const hyp = (x: number, z: number) => Math.sqrt(x * x + z * z);
export const dist = (a: Ponto, b: Ponto) => hyp(a.x - b.x, a.z - b.z);
export const lim = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const angulo = (dx: number, dz: number) => arco(dx, dz);
export function difAng(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
