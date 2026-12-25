import type { Mundo } from '../mundo.ts';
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
  /** Quem está em cada quadrado ou nos oito em volta. Cada coisa entra nas nove listas na sua vez, então todas já nascem em ordem. */
  private perto9: number[][];
  /** Listas com alguém dentro. Só estas são esvaziadas no passo seguinte. */
  private usadas: number[][] = [];

  constructor(limite: Limite) {
    this.limite = limite;
    this.colunas = Math.ceil((limite.x1 - limite.x0) / LADO); this.linhas = Math.ceil((limite.z1 - limite.z0) / LADO);
    this.perto9 = Array.from({ length: this.colunas * this.linhas }, () => []);
  }

  private coluna(x: number): number { return lim(Math.floor((x - this.limite.x0) / LADO), 0, this.colunas - 1); }
  private linha(z: number): number { return lim(Math.floor((z - this.limite.z0) / LADO), 0, this.linhas - 1); }

  /** Anota onde estão as primeiras `quantos` coisas da lista, a partir de `desde`. */
  anotar(coisas: readonly Ponto[], quantos = coisas.length, desde = 0): void {
    const { colunas, usadas, perto9 } = this;
    for (let i = 0; i < usadas.length; i++) usadas[i].length = 0;
    usadas.length = 0;
    for (let i = desde; i < quantos; i++) {
      const c = this.coluna(coisas[i].x), l = this.linha(coisas[i].z), c0 = c > 0 ? c - 1 : 0, c1 = c < colunas - 1 ? c + 1 : c,
        l1 = l < this.linhas - 1 ? l + 1 : l;
      for (let k = l > 0 ? l - 1 : 0; k <= l1; k++) for (let j = c0; j <= c1; j++) {
        const q = perto9[k * colunas + j]; if (q.length === 0) usadas.push(q); q.push(i);
      }
    }
  }

  /** Índices de tudo que está a menos de LADO metros, e de mais alguns. */
  perto(x: number, z: number): readonly number[] { return this.perto9[this.linha(z) * this.colunas + this.coluna(x)]; }
}

/** Começo de passo: anota onde está cada um. Objeto que muda de mão no meio do passo só entra no lugar novo no passo seguinte. */
export function anotarVizinhos(m: Mundo): void {
  m.gentePerto.anotar(m.pessoas);
  m.moveisPerto.anotar(m.objetos, m.quantosMoveis);
  m.miudosPerto.anotar(m.objetos, m.objetos.length, m.quantosMoveis);
}
