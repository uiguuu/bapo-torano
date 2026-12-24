import type { Encaixe } from '../pecas/tipos.ts';
import { pecaDe } from '../pecas/catalogo.ts';
import type { Estado } from '../estado.ts';
import { PELOS } from '../visual/sorteio.ts';
import { cria } from './dom.ts';

const PANOS: [cor: string, nome: string][] = [['#c8231f', 'vermelho'], ['#ff7a1f', 'laranja'], ['#ffcf3f', 'amarelo'], ['#2f9e5b', 'verde'], ['#36a9c9', 'azul-claro'], ['#3464a8', 'azul'], ['#2b3560', 'azul-marinho'], ['#5b3fa0', 'roxo'], ['#d8317f', 'rosa-choque'], ['#8c5a2b', 'marrom'], ['#c9a36a', 'cáqui'], ['#fff4e0', 'creme'], ['#8a8f98', 'cinza'], ['#20222c', 'preto']];
const NOMES_PELO = ['preto', 'castanho-escuro', 'castanho', 'mel', 'loiro', 'ruivo', 'grisalho', 'branco', 'azulado'];
const CABELOS: [string, string][] = [...PELOS.map((c, i): [string, string] => [c, NOMES_PELO[i]]), ['#3fbf57', 'verde'], ['#36a9c9', 'azul'], ['#7b5cc7', 'roxo'], ['#d8317f', 'rosa-choque'], ['#c8231f', 'vermelho']];

/** Cores da peça vestida no encaixe. Some quando não há peça. */
export class Cores {
  readonly raiz = cria('section', { classe: 'cores', rotulo: 'Cores da peça' }); private feito = ''; private linhas: { botoes: HTMLButtonElement[]; livre: HTMLInputElement; moldura: HTMLElement }[] = []; private fabrica!: HTMLButtonElement;
  private estado: Estado;
  constructor(estado: Estado) { this.estado = estado; }
  mostrar(e: Encaixe | null): void {
    const v = e && this.estado.visual.pecas[e], p = v && pecaDe(v.id); this.raiz.hidden = !p; if (!e || !v || !p) { this.feito = ''; return; }
    if (this.feito !== p.id) this.montar(e, p.id);
    p.cores.forEach((c, i) => {
      const l = this.linhas[i], cor = v.cores[i]; let achou = false;
      for (const b of l.botoes) { const s = b.dataset.cor === cor; achou ||= s; b.setAttribute('aria-pressed', String(s)); }
      l.livre.value = cor; l.moldura.style.setProperty('--cor', cor); l.moldura.classList.toggle('escolhida', !achou); void c;
    });
    this.fabrica.disabled = p.cores.every((c, i) => c.valor === v.cores[i]);
  }
  private montar(e: Encaixe, id: string): void {
    const p = pecaDe(id)!; this.feito = id; this.linhas = [];
    const linhas = p.cores.map((c, i) => {
      const base = (e === 'cabelo' && i === 0) || e === 'bigode' ? CABELOS : PANOS, lista: [string, string][] = base.some(([x]) => x === c.valor) ? base : [[c.valor, 'cor de fábrica'], ...base], botoes = lista.map(([cor, nome]) => { const b = cria('button', { classe: 'tinta', rotulo: `${c.nome}: ${nome}`, dica: nome, clique: () => this.estado.colorir(e, i, cor) }); b.dataset.cor = cor; b.style.setProperty('--cor', cor); return b; });
      const livre = cria('input', { tipo: 'color', rotulo: `${c.nome}: escolher outra cor` }); livre.addEventListener('input', () => this.estado.colorir(e, i, livre.value));
      const moldura = cria('label', { classe: 'tinta livre', dica: 'Outra cor' }, livre); this.linhas.push({ botoes, livre, moldura });
      return cria('div', { classe: 'linha-cor' }, cria('span', { classe: 'nome-cor' }, c.nome), cria('div', { classe: 'tintas' }, ...botoes, moldura));
    });
    this.fabrica = cria('button', { classe: 'texto', clique: () => this.estado.coresDeFabrica(e) }, 'Cores de fábrica');
    this.raiz.replaceChildren(cria('header', {}, cria('h3', {}, p.nome), this.fabrica), ...linhas);
  }
}
