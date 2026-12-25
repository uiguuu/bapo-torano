import type { Bairro } from './bairro/tipos.ts';
import { BAIRRO } from './parametros.ts';
import type { Limite } from './planta.ts';

/** Lado da célula da malha de caminhos, e a folga em volta do que é fixo. */
export const LADO = 0.25, FOLGA = 0.24;

/** Peso do chão para quem não tem pressa: asfalto fora da faixa custa mais. */
export function pesarChao(b: Bairro, lim: Limite, nx: number, n: number): Float32Array {
  const dentro = (a: Limite, x: number, z: number) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1;
  return Float32Array.from({ length: n }, (_, i) => {
    const x = lim.x0 + ((i % nx) + 0.5) * LADO, z = lim.z0 + (Math.floor(i / nx) + 0.5) * LADO;
    return b.ruas.some((r) => dentro(r, x, z)) && !b.faixas.some((f) => dentro(f, x, z)) ? BAIRRO.pesoDaRua : 1;
  });
}

/** Fecha as células em volta de tudo que não sai do lugar. */
export function marcarFixos(fixo: Uint8Array, fixos: readonly Limite[], lim: Limite, nx: number, nz: number): void {
  for (const r of fixos) {
    const k0 = Math.max(0, Math.floor((r.z0 - FOLGA - lim.z0) / LADO) - 1), k1 = Math.min(nz - 1, Math.floor((r.z1 + FOLGA - lim.z0) / LADO) + 1);
    const i0 = Math.max(0, Math.floor((r.x0 - FOLGA - lim.x0) / LADO) - 1), i1 = Math.min(nx - 1, Math.floor((r.x1 + FOLGA - lim.x0) / LADO) + 1);
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const x = lim.x0 + (i + 0.5) * LADO, z = lim.z0 + (k + 0.5) * LADO;
      if (x > r.x0 - FOLGA && x < r.x1 + FOLGA && z > r.z0 - FOLGA && z < r.z1 + FOLGA) fixo[k * nx + i] = 1;
    }
  }
}
