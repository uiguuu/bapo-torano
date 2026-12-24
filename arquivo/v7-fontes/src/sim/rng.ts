/** Gerador pseudoaleatório com semente (mulberry32). Mesma semente, mesma rodada. */
export class Rng {
  private s: number;
  /** Ponto da sequência em que o sorteio está. Só para guardar e retomar uma rodada. */
  get estado(): number { return this.s; }
  set estado(v: number) { this.s = v >>> 0; }
  constructor(semente: number) { this.s = (semente ^ 0x9e3779b9) >>> 0; }
  /** 0 <= n < 1 */
  n(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  entre(a: number, b: number): number { return a + (b - a) * this.n(); }
  int(n: number): number { return Math.floor(this.n() * n); }
  chance(p: number): boolean { return this.n() < p; }
  um<T>(lista: readonly T[]): T { return lista[this.int(lista.length)]; }
  sinal(): number { return this.n() < 0.5 ? -1 : 1; }
  /** Aproximação de uma normal, entre -1 e 1. */
  sino(): number { return (this.n() + this.n() + this.n()) / 1.5 - 1; }
  embaralhar<T>(lista: T[]): T[] {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }
  /** Escolhe uma chave de acordo com os pesos. */
  peso<K extends string>(pesos: Record<K, number>): K {
    const itens = Object.entries(pesos) as [K, number][];
    let r = this.n() * itens.reduce((s, [, v]) => s + Math.max(0, v), 0);
    for (const [k, v] of itens) { r -= Math.max(0, v); if (r <= 0 && v > 0) return k; }
    return itens[0][0];
  }
}
