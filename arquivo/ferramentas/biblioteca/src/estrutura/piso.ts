import type { Caneta } from '../base/caneta.ts';

/** O piso tem 3 cm e o desenho dele mais 1 cm, para nunca disputar com o chão do mapa em y = 0. */
export const PISO = 0.04;
export interface Area { x0: number; x1: number; z0: number; z1: number }
const inteira = (L: number, P: number): Area => ({ x0: -L / 2 + 0.2, x1: L / 2 - 0.2, z0: -P / 2 + 0.2, z1: P / 2 - 0.2 });

export function laje(c: Caneta, L: number, P: number, cor: string): void {
  c.objeto('piso', 'estrutura', () => c.p(cor, L - 0.02, 0.03, P - 0.02, 0, 0, 0));
}
/** Ladrilho de duas cores. Só as peças da segunda cor viram caixa; a primeira é a laje. */
export function xadrez(c: Caneta, L: number, P: number, cor: string, lado: number, a: Area = inteira(L, P)): void {
  c.objeto('piso', 'estrutura', () => {
    const nx = Math.round((a.x1 - a.x0) / lado), nz = Math.round((a.z1 - a.z0) / lado), w = (a.x1 - a.x0) / nx, d = (a.z1 - a.z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2) c.p(cor, w, 0.01, d, a.x0 + (i + 0.5) * w, 0.03, a.z0 + (j + 0.5) * d);
  });
}
/** Placas grandes com rejunte. */
export function placas(c: Caneta, L: number, P: number, rejunte: string, lado: number, a: Area = inteira(L, P)): void {
  c.objeto('piso', 'estrutura', () => {
    const nx = Math.round((a.x1 - a.x0) / lado), nz = Math.round((a.z1 - a.z0) / lado), mx = (a.x0 + a.x1) / 2, mz = (a.z0 + a.z1) / 2;
    for (let i = 1; i < nx; i++) c.p(rejunte, 0.03, 0.006, a.z1 - a.z0, a.x0 + (i * (a.x1 - a.x0)) / nx, 0.03, mz);
    for (let j = 1; j < nz; j++) c.p(rejunte, a.x1 - a.x0, 0.006, 0.03, mx, 0.03, a.z0 + (j * (a.z1 - a.z0)) / nz);
  });
}
/** Tábuas corridas ao longo de X, em tons alternados. */
export function tabuas(c: Caneta, L: number, P: number, cores: string[], larga: number, a: Area = inteira(L, P)): void {
  c.objeto('piso', 'estrutura', () => {
    const n = Math.round((a.z1 - a.z0) / larga), d = (a.z1 - a.z0) / n;
    for (let j = 0; j < n; j++) {
      const z = a.z0 + (j + 0.5) * d, corte = a.x0 + (a.x1 - a.x0) * [0.38, 0.66, 0.22, 0.52][j % 4];
      c.p(cores[j % cores.length], corte - a.x0 - 0.02, 0.01, d - 0.025, (a.x0 + corte - 0.02) / 2, 0.03, z);
      c.p(cores[(j + 1) % cores.length], a.x1 - corte, 0.01, d - 0.025, (a.x1 + corte) / 2, 0.03, z);
    }
  });
}
/** Área pintada ou tapete, com borda opcional. */
export function tapete(c: Caneta, nome: string, cor: string, w: number, d: number, x: number, z: number, borda?: string, y = PISO): void {
  c.objeto(nome, 'detalhe', () => { if (borda) c.p(borda, w, 0.008, d, x, y, z).p(cor, w - 0.14, 0.008, d - 0.14, x, y + 0.006, z); else c.p(cor, w, 0.008, d, x, y, z); });
}
