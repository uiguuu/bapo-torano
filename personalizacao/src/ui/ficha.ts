import type { Miniaturas } from '../cena/miniaturas.ts';
import type { Estado } from '../estado.ts';
import { pecaDe } from '../pecas/catalogo.ts';
import { ENCAIXES, type Encaixe } from '../pecas/tipos.ts';
import { chaveDe, LIMITES, type Visual } from '../visual/formato.ts';
import type { Favoritos } from '../visual/guarda.ts';
import { sortear } from '../visual/sorteio.ts';
import type { Arquivos } from './arquivos.ts';
import type { Avisos } from './avisos.ts';
import { cria, icone, type Icone } from './dom.ts';

/** Painel da direita: nome, o que está vestido, sorteio, desfazer, favoritos e arquivo. */
export class Ficha {
  readonly raiz: HTMLElement; aoEscolher: (e: Encaixe) => void = () => {};
  private nome = cria('input', { classe: 'nome', attrs: { maxlength: String(LIMITES.nome), placeholder: 'Bapinho sem nome', autocomplete: 'off', spellcheck: 'false', id: 'nome' } }); private vestidas = cria('ul', { classe: 'vestidas' }); private lista = cria('div', { classe: 'favoritos' }); private vazio = cria('p', { classe: 'dica' }, 'Guarde um visual para voltar a ele depois. Ele fica neste navegador.'); private contagem = cria('h3', {}, 'Favoritos');
  private b: Record<'desfazer' | 'refazer' | 'original' | 'guardar' | 'todos', HTMLButtonElement>; private rotuloGuardar = cria('span', {}); private feitas = ''; private estado: Estado; private favoritos: Favoritos; private fotos: Miniaturas; private avisos: Avisos;

  constructor(estado: Estado, favoritos: Favoritos, fotos: Miniaturas, arquivos: Arquivos, avisos: Avisos) {
    this.estado = estado; this.favoritos = favoritos; this.fotos = fotos; this.avisos = avisos;
    const bt = (i: Icone, texto: string | Node, clique: () => void, classe = '') => cria('button', { classe: `botao ${classe}`, clique }, icone(i), texto), so = (i: Icone, rotulo: string, clique: () => void) => cria('button', { classe: 'botao so-icone', rotulo, dica: rotulo, clique }, icone(i));
    this.b = { desfazer: so('desfazer', 'Desfazer', () => estado.desfazer()), refazer: so('refazer', 'Refazer', () => estado.refazer()), original: cria('button', { classe: 'texto', clique: () => estado.restaurar() }, 'Tirar tudo'), guardar: bt('estrela', this.rotuloGuardar, () => this.alternar()), todos: cria('button', { classe: 'texto', clique: () => arquivos.salvarFavoritos() }, 'Salvar todos') };
    this.nome.addEventListener('change', () => { estado.batizar(this.nome.value); this.nome.value = estado.visual.nome; }); this.nome.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.nome.blur(); });
    this.raiz = cria('section', { classe: 'painel ficha', rotulo: 'Seu Bapinho' },
      cria('div', { classe: 'cabeca-ficha' }, cria('label', { attrs: { for: 'nome' } }, 'Nome'), this.nome),
      cria('div', { classe: 'par' }, bt('dado', 'Sortear', () => estado.trocar({ ...sortear(), nome: estado.visual.nome }), 'forte'), this.b.desfazer, this.b.refazer),
      cria('div', { classe: 'rolagem' }, cria('header', {}, cria('h3', {}, 'Vestindo'), this.b.original), this.vestidas, cria('header', {}, this.contagem, this.b.todos), this.b.guardar, this.vazio, this.lista),
      cria('div', { classe: 'par rodape' }, bt('salvar', 'Salvar arquivo', () => arquivos.salvar()), bt('abrir', 'Abrir arquivo', () => arquivos.escolher())), arquivos.entrada);
    arquivos.aoGuardar = () => this.atualizar(); estado.ouvir(() => this.atualizar()); this.atualizar();
  }
  private alternar(): void {
    const v = this.estado.visual; if (this.favoritos.tem(v)) { this.soltar(v); return; }
    if (this.favoritos.cheio) { this.avisos.dizer(`Os favoritos vão até ${LIMITES.colecao}. Tire um para guardar este.`, { erro: true }); return; }
    this.favoritos.guardar(v); this.atualizar(); if (!this.favoritos.gravou) this.avisos.dizer('Este navegador não deixou guardar. O favorito vale até fechar a página; salve em arquivo para não perder.', { erro: true });
  }
  private soltar(v: Visual): void { const antes = [...this.favoritos.lista]; this.favoritos.tirar(v); this.atualizar(); this.avisos.dizer('Saiu dos favoritos.', { acao: ['Desfazer', () => { this.favoritos.repor(antes); this.atualizar(); }] }); }

  private atualizar(): void {
    const v = this.estado.visual, usadas = ENCAIXES.filter((e) => v.pecas[e]), favorito = this.favoritos.tem(v); if (document.activeElement !== this.nome) this.nome.value = v.nome;
    this.b.desfazer.disabled = !this.estado.podeDesfazer; this.b.refazer.disabled = !this.estado.podeRefazer; this.b.original.disabled = usadas.length === 0; this.b.todos.hidden = this.favoritos.lista.length === 0; this.vazio.hidden = this.favoritos.lista.length > 0;
    this.rotuloGuardar.textContent = favorito ? 'Nos favoritos' : 'Guardar este visual'; this.b.guardar.setAttribute('aria-pressed', String(favorito)); this.contagem.textContent = this.favoritos.lista.length ? `Favoritos (${this.favoritos.lista.length})` : 'Favoritos';
    this.vestidas.replaceChildren(...(usadas.length ? usadas.map((e) => {
      const p = pecaDe(v.pecas[e]!.id)!, amostra = cria('span', { classe: 'amostra' }, ...v.pecas[e]!.cores.map((c) => { const s = cria('i'); s.style.background = c; return s; }));
      return cria('li', {}, cria('button', { classe: 'peca', dica: 'Abrir a gaveta desta peça', clique: () => this.aoEscolher(e) }, amostra, cria('span', {}, p.nome)), cria('button', { classe: 'tirar', rotulo: `Tirar ${p.nome}`, dica: 'Tirar', clique: () => { this.estado.tirar(e); (this.vestidas.querySelector('.tirar') as HTMLElement | null)?.focus(); } }, icone('fechar')));
    }) : [cria('li', { classe: 'dica' }, 'Nada. É o Bapinho original.')]));
    const k = this.favoritos.lista.map((f) => f.nome + chaveDe(f)).join('\n'); if (k !== this.feitas) { this.feitas = k; this.lista.replaceChildren(...this.favoritos.lista.map((f) => this.favorito(f))); }
    this.favoritos.lista.forEach((f, i) => this.lista.children[i].classList.toggle('atual', chaveDe(f) === chaveDe(v)));
  }
  private favorito(f: Visual): HTMLElement { const foto = cria('canvas', { attrs: { 'aria-hidden': 'true' } }), nome = f.nome || 'Sem nome'; this.fotos.deReceita(foto, f); return cria('div', { classe: 'favorito' }, cria('button', { classe: 'cartao', rotulo: `Vestir ${nome}`, clique: () => this.estado.trocar(f) }, foto, cria('span', {}, nome)), cria('button', { classe: 'tirar', rotulo: `Tirar ${nome} dos favoritos`, dica: 'Tirar dos favoritos', clique: () => this.soltar(f) }, icone('fechar'))); }
}
