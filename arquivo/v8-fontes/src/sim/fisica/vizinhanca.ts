import type { Limite } from '../planta.ts';
import { lim, type Ponto } from '../util.ts';

/** Lado do quadrado. Precisa passar do maior alcance entre dois corpos mais o que eles andam num passo. */
const LADO = 2;

/**
 * Responde "quem pode estar encostando aqui?" sem olhar o mundo inteiro.
 * Devolve índices em ordem crescente, a mesma ordem de percorrer a lista toda, e por isso não muda o resultado da rodada.
 */
export class Vizinhanca {
  private limite: Limite;
  private colunas: number;
  private linhas: number;
  private quadrados: number[][];
  /** União de cada quadrado com os oito em volta, montada só quando alguém pergunta. */
  private uniao: number[][];
  private pronta: Uint8Array;

  constructor(limite: Limite) {
    this.limite = limite;
    this.colunas = Math.ceil((limite.x1 - limite.x0) / LADO); this.linhas = Math.ceil((limite.z1 - limite.z0) / LADO);
    const n = this.colunas * this.linhas;
    this.quadrados = Array.from({ length: n }, () => []); this.uniao = Array.from({ length: n }, () => []); this.pronta = new Uint8Array(n);
  }

  private coluna(x: number): number { return lim(Math.floor((x - this.limite.x0) / LADO), 0, this.colunas - 1); }
  private linha(z: number): number { return lim(Math.floor((z - this.limite.z0) / LADO), 0, this.linhas - 1); }

  /** Anota onde estão as primeiras `quantos` coisas da lista. */
  anotar(coisas: readonly Ponto[], quantos = coisas.length): void {
    for (const q of this.quadrados) q.length = 0;
    this.pronta.fill(0);
    for (let i = 0; i < quantos; i++) this.quadrados[this.linha(coisas[i].z) * this.colunas + this.coluna(coisas[i].x)].push(i);
  }

  /** Índices de tudo que está a menos de LADO metros, e de mais alguns. */
  perto(x: number, z: number): readonly number[] {
    const c = this.coluna(x), l = this.linha(z), n = l * this.colunas + c, u = this.uniao[n];
    if (this.pronta[n]) return u;
    this.pronta[n] = 1; u.length = 0;
    for (let k = Math.max(0, l - 1); k <= Math.min(this.linhas - 1, l + 1); k++)
      for (let i = Math.max(0, c - 1); i <= Math.min(this.colunas - 1, c + 1); i++) for (const v of this.quadrados[k * this.colunas + i]) u.push(v);
    u.sort((a, b) => a - b);
    return u;
  }
}
