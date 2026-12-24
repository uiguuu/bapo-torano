/** Acaso fixo: a mesma pintura sai igual toda vez. */
export const acaso = (x: number, y = 0, s = 0): number => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647 | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Mancha suave, para desgaste. */
export function mancha(x: number, y: number, t: number, s = 0): number {
  const a = Math.floor(x / t), b = Math.floor(y / t), u = x / t - a, v = y / t - b, k = (q: number) => q * q * (3 - 2 * q), m = (p: number, q: number, r: number) => p + (q - p) * r;
  return m(m(acaso(a, b, s), acaso(a + 1, b, s), k(u)), m(acaso(a, b + 1, s), acaso(a + 1, b + 1, s), k(u)), k(v));
}

/** Um desenho de um tom só, em pixels, que depois recebe tinta. */
export class Molde {
  readonly w: number;
  readonly h: number;
  readonly d: Uint8Array;
  /** Nas letras: quantas linhas de acento há antes do topo da maiúscula. */
  acima = 0;
  constructor(w: number, h: number) { this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h)); this.d = new Uint8Array(this.w * this.h); }

  static de(w: number, h: number, f: (x: number, y: number) => unknown): Molde { const m = new Molde(w, h); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) m.d[y * m.w + x] = f(x, y) ? 1 : 0; return m; }

  em(x: number, y: number): number { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  /** Engorda n pixels e devolve com margem n em volta. */
  gordo(n: number): Molde {
    const m = new Molde(this.w + 2 * n, this.h + 2 * n);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.d[y * this.w + x]) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= n * n + 1) m.d[(y + n + j) * m.w + x + n + i] = 1;
    return m;
  }
  /** O que sobra quando ele mesmo passa por cima, deslocado: a beirada de um lado só. */
  beira(dx: number, dy: number): Molde { return Molde.de(this.w, this.h, (x, y) => this.em(x, y) && !this.em(x - dx, y - dy)); }
  justo(): Molde {
    let a = this.w, b = this.h, c = -1, d = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.d[y * this.w + x]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    return c < 0 ? new Molde(1, 1) : Molde.de(c - a + 1, d - b + 1, (x, y) => this.em(x + a, y + b));
  }
}
