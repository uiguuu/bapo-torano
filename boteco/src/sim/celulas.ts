import type { Limite } from './planta.ts';

/**
 * Índice de retângulos por quadrado do mapa. Só acelera: as respostas são as mesmas de percorrer a lista inteira, na mesma ordem.
 * Fora do limite, tudo cai no quadrado da borda, que guarda também o que passa para o lado de fora.
 */
export class Celulas<R extends Limite> {
  private lado: number; private x0: number; private z0: number; private nx: number; private nz: number;
  private listas: R[][];

  constructor(rs: readonly R[], l: Limite, lado: number) {
    this.lado = lado; this.x0 = l.x0; this.z0 = l.z0; this.nx = Math.max(1, Math.ceil((l.x1 - l.x0) / lado)); this.nz = Math.max(1, Math.ceil((l.z1 - l.z0) / lado));
    this.listas = Array.from({ length: this.nx * this.nz }, () => []);
    for (const r of rs) for (let k = this.linha(r.z0); k <= this.linha(r.z1); k++) for (let i = this.coluna(r.x0); i <= this.coluna(r.x1); i++) this.listas[k * this.nx + i].push(r);
  }
  private coluna(x: number): number { const i = Math.floor((x - this.x0) / this.lado); return i < 0 ? 0 : i >= this.nx ? this.nx - 1 : i; }
  private linha(z: number): number { const k = Math.floor((z - this.z0) / this.lado); return k < 0 ? 0 : k >= this.nz ? this.nz - 1 : k; }

  /** Todos os que podem conter este ponto, na ordem da lista original. */
  em(x: number, z: number): readonly R[] { return this.listas[this.linha(z) * this.nx + this.coluna(x)]; }
  /** Algum retângulo perto do segmento passa no teste? Um mesmo retângulo pode ser testado mais de uma vez. */
  algum(x0: number, z0: number, x1: number, z1: number, teste: (r: R, x0: number, z0: number, x1: number, z1: number) => boolean): boolean {
    const i0 = this.coluna(x0 < x1 ? x0 : x1), i1 = this.coluna(x0 < x1 ? x1 : x0), k0 = this.linha(z0 < z1 ? z0 : z1), k1 = this.linha(z0 < z1 ? z1 : z0);
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const l = this.listas[k * this.nx + i]; for (let j = 0; j < l.length; j++) if (teste(l[j], x0, z0, x1, z1)) return true; }
    return false;
  }
}
