import type { Mundo } from '../sim/mundo.ts';
import { VERSAO } from '../sim/versao.ts';
import { type Codigo, digital, escreverCodigo, lerCodigo, mapaDesconhecido } from './codigo.ts';
import type { Olhar } from './endereco.ts';
import type { Rodada } from './partida.ts';

export interface AcoesCompartilhar {
  /** Começa a rodada pedida e vai até o instante, se houver um. */
  abrir: (r: Rodada, t: number | null, olhar?: Olhar) => void;
  estado: () => { rodada: Rodada; mundo: Mundo };
  recado: (t: string) => void;
  /** O navegador não deixou copiar: mostra o texto para copiar à mão. */
  mostrar: (codigo: string) => void;
}

/** Códigos de teste entrando e saindo. Um código de outra versão abre, e a tela diz se a rodada saiu igual ou não. */
export class Compartilhar {
  private aberto: Codigo | null = null;
  private a: AcoesCompartilhar;
  constructor(a: AcoesCompartilhar) { this.a = a; }

  codigo(): string { const { rodada, mundo } = this.a.estado(); return escreverCodigo(rodada, mundo); }
  esquecer(): void { this.aberto = null; }

  /** Devolve o motivo quando não dá para abrir. */
  abrir(texto: string): string | null {
    const estranho = mapaDesconhecido(texto);
    if (estranho) return `Este código é de um lugar que esta versão não conhece (${estranho}).`;
    const c = lerCodigo(texto);
    if (!c) return 'Isso não parece um código de teste.';
    this.a.abrir(c.pedido.rodada as Rodada, c.pedido.t, c.pedido.olhar); this.aberto = c;
    if (this.deOutra(c) && !(c.conf && c.pedido.t)) this.a.recado(`Este código é da versão ${c.versao} e o jogo está na ${VERSAO}. Ele não traz conferência, então a rodada pode sair diferente.`);
    return null;
  }
  private deOutra(c: Codigo): boolean { return !!c.versao && c.versao !== VERSAO; }

  /** O estado a que se chegou é mesmo o de quem copiou o código? */
  conferir(m: Mundo): void {
    const c = this.aberto; if (!c?.conf || !c.pedido.t || Math.abs(m.t - c.pedido.t) > 0.02) return;
    this.aberto = null; const igual = digital(m) === c.conf;
    if (!igual) this.a.recado(`A rodada abriu, mas não ficou igual à de quem copiou o código${this.deOutra(c) ? `, que é da versão ${c.versao}` : ''}. As regras devem ter mudado.`);
    else if (this.deOutra(c)) this.a.recado(`Código da versão ${c.versao}, conferido: a rodada saiu igual.`);
  }

  async copiar(): Promise<void> {
    const t = this.codigo();
    try { await navigator.clipboard.writeText(t); this.a.recado('Código copiado. Ele leva a rodada, os ajustes e este instante.'); }
    catch { this.a.mostrar(t); this.a.recado('O navegador não deixou copiar. O código está no campo, já selecionado.'); }
  }
}
