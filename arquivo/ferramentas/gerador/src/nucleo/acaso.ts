/**
 * Sorteio com semente. Só usa contas de inteiros e as quatro operações, que dão o mesmo resultado em qualquer navegador.
 * Nada no núcleo usa Math.random, data ou relógio.
 */
export class Acaso {
  readonly semente: string;
  private a: number; private b: number; private c: number; private d: number;
  constructor(semente: string) {
    this.semente = semente;
    let h = 1779033703 ^ semente.length;
    for (let i = 0; i < semente.length; i++) { h = Math.imul(h ^ semente.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    const parte = (): number => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
    this.a = parte(); this.b = parte(); this.c = parte(); this.d = parte();
    for (let i = 0; i < 12; i++) this.num();
  }
  /** Outro sorteio, só para uma etapa. Mudar os lotes não muda as ruas. */
  ramo(nome: string): Acaso { return new Acaso(`${this.semente}/${nome}`); }
  /** De 0 até quase 1. */
  num(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0; this.a = this.b ^ (this.b >>> 9); this.b = (this.c + (this.c << 3)) | 0;
    this.c = ((this.c << 21) | (this.c >>> 11)); this.c = (this.c + t) | 0;
    return (t >>> 0) / 4294967296;
  }
  entre(a: number, b: number): number { return a + (b - a) * this.num(); }
  /** Inteiro de a até b, com os dois incluídos. */
  inteiro(a: number, b: number): number { return a + Math.floor(this.num() * (b - a + 1)); }
  /** Múltiplo de meio metro entre a e b. */
  meio(a: number, b: number): number { return this.inteiro(Math.round(a * 2), Math.round(b * 2)) / 2; }
  chance(p: number): boolean { return this.num() < p; }
  um<T>(l: readonly T[]): T { return l[Math.floor(this.num() * l.length)]; }
  pesado<T>(l: readonly T[], peso: (t: T) => number): T {
    const p = l.map(peso), total = p.reduce((s, v) => s + v, 0);
    let n = this.num() * total;
    for (let i = 0; i < l.length; i++) if ((n -= p[i]) < 0) return l[i];
    return l[l.length - 1];
  }
  baralho<T>(l: readonly T[]): T[] {
    const s = [...l];
    for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(this.num() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
    return s;
  }
}
/** Resumo curto de um texto, para reconhecer se duas bibliotecas são a mesma. */
export function resumo(t: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  return (a >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(-5);
}
