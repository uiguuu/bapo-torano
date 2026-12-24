import type { Miniaturas } from '../cena/miniaturas.ts';
import type { Estado } from '../estado.ts';
import { CATALOGO } from '../pecas/catalogo.ts';
import type { Encaixe } from '../pecas/tipos.ts';
import { CONJUNTOS } from '../visual/conjuntos.ts';
import { iguais } from '../visual/formato.ts';
import { Cores } from './cores.ts';
import { cria, icone } from './dom.ts';

export type Gaveta = Encaixe | 'conjuntos';
const GAVETAS: [id: Gaveta, nome: string, capa: string][] = [['conjuntos', 'Conjuntos', ''], ['chapeu', 'Chapéus', 'chapeu.bone'], ['cabelo', 'Cabelos', 'cabelo.black'], ['oculos', 'Óculos', 'oculos.redondo'], ['bigode', 'Bigodes', 'bigode.bigodao'], ['roupa', 'Roupas', 'roupa.listrada'], ['calca', 'Calças', 'calca.jeans'], ['sapato', 'Sapatos', 'sapato.tenis'], ['extra', 'Extras', 'extra.mochila']];

/** Painel da esquerda: gavetas, peças de cada uma e as cores da peça vestida. */
export class Armario {
  readonly raiz: HTMLElement; private aba: Gaveta = 'chapeu'; private abas = new Map<Gaveta, HTMLButtonElement>(); private grade = cria('div', { classe: 'grade' }); private titulo = cria('h2', { attrs: { id: 'titulo-gaveta' } }); private cartoes: { b: HTMLButtonElement; id: string; foto: HTMLCanvasElement | null }[] = []; private cores: Cores;
  aoAbrir: (g: Gaveta) => void = () => {};
  private estado: Estado; private fotos: Miniaturas;

  constructor(estado: Estado, fotos: Miniaturas) {
    this.estado = estado; this.fotos = fotos; this.cores = new Cores(estado);
    const trilho = cria('nav', { classe: 'trilho', rotulo: 'Gavetas' }, ...GAVETAS.map(([id, nome, capa]) => {
      const foto = cria('canvas', { attrs: { 'aria-hidden': 'true' } }), b = cria('button', { clique: () => this.abrir(id) }, foto, cria('span', {}, nome)); this.abas.set(id, b); if (capa) fotos.dePeca(foto, capa); else fotos.deReceita(foto, CONJUNTOS[0]); return b;
    }));
    this.raiz = cria('section', { classe: 'painel armario', rotulo: 'Armário' }, trilho, cria('div', { classe: 'gaveta', attrs: { 'aria-labelledby': 'titulo-gaveta' } }, this.titulo, this.grade, this.cores.raiz));
    estado.ouvir(() => this.atualizar()); this.abrir('chapeu', false);
  }

  abrir(g: Gaveta, avisa = true): void {
    this.aba = g; for (const [id, b] of this.abas) b.setAttribute('aria-pressed', String(id === g)); this.titulo.textContent = GAVETAS.find((x) => x[0] === g)![1];
    if (g === 'conjuntos') this.cartoes = CONJUNTOS.map((c, i) => { const foto = cria('canvas'); this.fotos.deReceita(foto, c); return { id: String(i), foto: null, b: this.cartao(foto, c.nome, () => this.estado.trocar(c)) }; });
    else this.cartoes = [{ id: '', foto: null, b: this.cartao(icone('nada'), 'Nada', () => this.estado.tirar(g)) }, ...CATALOGO[g].map((p) => { const foto = cria('canvas'); this.fotos.dePeca(foto, p.id); return { id: p.id, foto, b: this.cartao(foto, p.nome, () => { if (this.estado.visual.pecas[g]?.id === p.id) this.estado.tirar(g); else this.estado.vestir(p.id); }) }; })];
    this.grade.replaceChildren(...this.cartoes.map((c) => c.b)); this.grade.scrollTop = this.grade.parentElement!.scrollTop = 0; this.atualizar(); if (avisa) this.aoAbrir(g);
  }
  private cartao(figura: Element, nome: string, clique: () => void): HTMLButtonElement { figura.setAttribute('aria-hidden', 'true'); return cria('button', { classe: 'cartao', clique }, figura, cria('span', {}, nome)); }

  private atualizar(): void {
    const v = this.estado.visual, g = this.aba; for (const [id, b] of this.abas) b.classList.toggle('em-uso', id !== 'conjuntos' && !!v.pecas[id]);
    for (const c of this.cartoes) {
      const vestida = g !== 'conjuntos' ? v.pecas[g] : undefined, sim = g === 'conjuntos' ? iguais(CONJUNTOS[+c.id], v) : (vestida?.id ?? '') === c.id;
      c.b.setAttribute('aria-pressed', String(sim)); if (c.foto) this.fotos.dePeca(c.foto, c.id, sim ? vestida!.cores : undefined);
    }
    this.cores.mostrar(g === 'conjuntos' ? null : g);
  }
}
