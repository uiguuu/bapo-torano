import { cria } from './dom.ts';

/** Recado que some sozinho. Erro fica até fechar. */
export class Avisos {
  readonly raiz = cria('div', { classe: 'avisos', attrs: { role: 'status', 'aria-live': 'polite' } }); private relogio = 0;
  dizer(texto: string, o: { erro?: boolean; detalhes?: string[]; acao?: [string, () => void] } = {}): void {
    clearTimeout(this.relogio); const fechar = () => this.raiz.replaceChildren(), MOSTRA = 5, d = o.detalhes ?? [];
    const lista = d.length > 0 && cria('ul', {}, ...d.slice(0, MOSTRA).map((t) => cria('li', {}, t)), d.length > MOSTRA && cria('li', {}, `e mais ${d.length - MOSTRA}`));
    this.raiz.replaceChildren(cria('div', { classe: o.erro ? 'aviso erro' : 'aviso' }, cria('div', {}, cria('p', {}, texto), lista), o.acao && cria('button', { classe: 'texto', clique: () => { fechar(); o.acao![1](); } }, o.acao[0]), cria('button', { classe: 'texto', clique: fechar }, 'Fechar')));
    if (!o.erro) this.relogio = window.setTimeout(fechar, d.length || o.acao ? 9000 : 4000);
  }
}
