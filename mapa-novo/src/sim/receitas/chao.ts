import type { Limite } from '../planta.ts';
import { dist, lim } from '../util.ts';
import { PAREDE } from './obreiro.ts';
import type { Obra, Vao } from './tipos.ts';

/** O chão de uma obra em quadradinhos: por onde um corpo consegue andar a partir da primeira porta. */
const C = 0.2;

/** Distância de um ponto a um retângulo. */
export const afasta = (r: Limite, x: number, z: number) => dist({ x, z }, { x: lim(x, r.x0, r.x1), z: lim(z, r.z0, r.z1) });
/** Ponto no meio do vão, um passo para dentro. */
export function soleira(o: Obra, v: Vao, dentro = 0.6): { x: number; z: number } {
  const X = o.pedido.larg / 2 - PAREDE - dentro, Z = o.pedido.prof / 2 - PAREDE - dentro, m = (v.de + v.ate) / 2;
  return v.lado === 'norte' ? { x: m, z: -Z } : v.lado === 'sul' ? { x: m, z: Z } : v.lado === 'oeste' ? { x: -X, z: m } : { x: X, z: m };
}
/** O que segura um corpo lá dentro, fora as mesas: móveis e botijões. */
export const durosDe = (o: Obra): (Limite & { nome: string })[] => [...o.pecas, ...o.botijoes.map((b) => ({ nome: 'botijão', x0: b.x - 0.15, x1: b.x + 0.15, z0: b.z - 0.15, z1: b.z + 0.15 }))];

export interface Chao {
  /** Fração do lugar em que dá para andar. */ livre: number;
  /** Dá para chegar a até folga metros deste ponto? Medido a partir do meio do lote. */ chega: (x: number, z: number, folga: number) => boolean;
}
/** corpo: folga até móveis e paredes. mesa: folga até o meio de uma mesa. */
export function chaoDe(o: Obra, corpo: number, mesa: number): Chao {
  const X = o.pedido.larg / 2 - PAREDE, Z = o.pedido.prof / 2 - PAREDE, nx = Math.floor((2 * X) / C), nz = Math.floor((2 * Z) / C), livre = new Uint8Array(nx * nz), visto = new Uint8Array(nx * nz);
  const px = (i: number) => -X + (i + 0.5) * C, pz = (k: number) => -Z + (k + 0.5) * C, cel = (x: number, z: number) => [lim(Math.floor((x + X) / C), 0, nx - 1), lim(Math.floor((z + Z) / C), 0, nz - 1)];
  const entradas = o.vaos.filter((v) => !v.vidro).map((v) => soleira(o, v));
  for (let k = 0; k < nz; k++) if (Math.abs(pz(k)) < Z - corpo) for (let i = 0; i < nx; i++) if (Math.abs(px(i)) < X - corpo) livre[k * nx + i] = 1;
  /** Aplica em cada célula que pode estar a até f do retângulo. */
  const perto = (r: Limite, f: number, usar: (n: number, x: number, z: number) => void) => { const [i0, k0] = cel(r.x0 - f, r.z0 - f), [i1, k1] = cel(r.x1 + f, r.z1 + f); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) usar(k * nx + i, px(i), pz(k)); };
  const ponto = ({ x, z }: { x: number; z: number }): Limite => ({ x0: x, x1: x, z0: z, z1: z });
  for (const s of entradas) perto(ponto(s), 0.5, (n, x, z) => { if (dist(s, { x, z }) < 0.5) livre[n] = 1; });
  const fechar = (r: Limite, f: number) => perto(r, f, (n, x, z) => { if (livre[n] && afasta(r, x, z) <= f) livre[n] = 0; });
  for (const r of durosDe(o)) fechar(r, corpo);
  for (const m of o.mesas) fechar(ponto(m), mesa);
  const [i0, k0] = cel(entradas[0].x, entradas[0].z), fila = new Int32Array(nx * nz); let n = 0;
  const entrar = (q: number) => { if (livre[q] && !visto[q]) { visto[q] = 1; fila[n++] = q; } }; entrar(k0 * nx + i0);
  for (let j = 0; j < n; j++) { const c = fila[j], i = c % nx; if (i) entrar(c - 1); if (i < nx - 1) entrar(c + 1); if (c >= nx) entrar(c - nx); if (c < nx * (nz - 1)) entrar(c + nx); }
  return { livre: n / visto.length, chega: (x, z, folga) => { const [i, k] = cel(x, z), r = Math.ceil(folga / C); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (i + a >= 0 && i + a < nx && k + b >= 0 && k + b < nz && visto[(k + b) * nx + i + a]) return true; return false; } };
}
