import type { Ret } from './tipos.ts';

/** Contas com polígonos convexos, no plano do chão. */
export type P = readonly [number, number];
export const quadra = (r: Ret): P[] => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];
const area = (p: readonly P[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length]; s += a * d - c * b; } return s / 2; };

/** Parte do polígono de um lado da reta a→b. sinal 1 fica com a esquerda da conta, −1 com a outra. */
function metade(p: readonly P[], a: P, b: P, sinal: number): P[] {
  const nx = -(b[1] - a[1]) * sinal, nz = (b[0] - a[0]) * sinal, lado = (q: P) => (q[0] - a[0]) * nx + (q[1] - a[1]) * nz, saida: P[] = [];
  for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length], s = lado(q), t = lado(r); if (s >= 0) saida.push(q); if ((s > 0 && t < 0) || (s < 0 && t > 0)) { const k = s / (s - t); saida.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]); } }
  return saida.length > 2 && Math.abs(area(saida)) > 1e-7 ? saida : [];
}
/** O que dois polígonos têm em comum. */
export function recortar(p: readonly P[], molde: readonly P[]): P[] { let s: readonly P[] = p; const g = Math.sign(area(molde)) || 1; for (let i = 0; i < molde.length && s.length; i++) s = metade(s, molde[i], molde[(i + 1) % molde.length], g); return [...s]; }
/** O que sobra de um polígono fora do outro, em pedaços convexos. */
export function subtrair(p: readonly P[], furo: readonly P[]): P[][] {
  if (!recortar(p, furo).length) return [[...p]]; const saida: P[][] = [], g = Math.sign(area(furo)) || 1; let resto: P[] = [...p];
  for (let i = 0; i < furo.length && resto.length; i++) { const a = furo[i], b = furo[(i + 1) % furo.length], fora = metade(resto, a, b, -g); if (fora.length) saida.push(fora); resto = metade(resto, a, b, g); }
  return saida;
}
/** O retângulo menos os buracos, em retângulos. */
export function semBuracos(r: Ret, buracos: readonly Ret[]): Ret[] {
  let s = [r]; for (const b of buracos) s = s.flatMap((q) => { const x0 = Math.max(q.x0, b.x0), x1 = Math.min(q.x1, b.x1), z0 = Math.max(q.z0, b.z0), z1 = Math.min(q.z1, b.z1); if (x1 - x0 < 1e-6 || z1 - z0 < 1e-6) return [q]; return [{ ...q, z1: z0 }, { ...q, z0: z1 }, { x0: q.x0, x1: x0, z0, z1 }, { x0: x1, x1: q.x1, z0, z1 }].filter((t) => t.x1 - t.x0 > 1e-6 && t.z1 - t.z0 > 1e-6); }); return s;
}
/** Quanto a parte em comum mede na direção de a para b. */
export function fundura(p: readonly P[], q: readonly P[], a: P, b: P): number { const c = recortar(p, q); if (!c.length) return 0; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = c.map(([x, z]) => (x * (b[0] - a[0]) + z * (b[1] - a[1])) / d); return Math.max(...v) - Math.min(...v); }
