import type { Aviso } from '../analise/avisos.ts';
import type { Resultado } from '../analise/trajeto.ts';
import type { Editor } from '../app/editor.ts';
import type { Loja } from '../app/loja.ts';
import { apagar } from '../modelo/acoes.ts';
import { andarDe, NOME_DO_ANDAR } from '../modelo/alturas.ts';
import { nomeDoItem } from '../modelo/geometria.ts';
import type { Mapa } from '../modelo/tipos.ts';
import { CORES_DE_ROTA } from '../planta/sobreposto.ts';
import { botao, el, trocarFilhos } from './dom.ts';

export interface Ligacoes { loja: Loja; editor: Editor; /** ids: peças de que se fala; se estiverem em outro piso, a vista vai até ele. */ irPara: (x: number, z: number, ids?: readonly string[]) => void; realcar: (ids: readonly string[]) => void }
const TETO = 200;
/** Refazer a lista não pode tirar o foco de quem anda por ela com o teclado. */
function manterFoco(lugar: HTMLElement, refazer: () => void): void {
  const chave = lugar.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.chave : undefined; refazer();
  if (chave) [...lugar.querySelectorAll<HTMLElement>('[data-chave]')].find((e) => e.dataset.chave === chave)?.focus({ preventScroll: true });
}
const passar = (l: Ligacoes, ids: readonly string[]) => ({ aoPointerenter: () => l.realcar(ids), aoPointerleave: () => l.realcar([]), aoFocus: () => l.realcar(ids), aoBlur: () => l.realcar([]) });

export function mostrarAvisos(lugar: HTMLElement, avisos: readonly Aviso[], l: Ligacoes): void {
  const graves = avisos.filter((a) => a.nivel === 'problema').length;
  manterFoco(lugar, () => trocarFilhos(lugar, el('h2', {}, avisos.length ? `${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'}` : 'Nenhum aviso'),
    el('p', { className: 'nota' }, avisos.length ? `${graves ? `${graves} ${graves === 1 ? 'problema precisa' : 'problemas precisam'} de conserto. ` : ''}Clique para ver o lugar.` : l.loja.mapa.itens.length ? 'Nenhuma peça ocupa o lugar de outra e toda entrada tem caminho.' : 'O mapa ainda está vazio.'),
    el('ul', { className: 'lista' }, ...avisos.slice(0, TETO).map((a) => el('li', {}, el('button', { type: 'button', className: `linha ${a.nivel}`, 'data-chave': a.id, ...passar(l, a.itens), aoClick: () => { l.loja.escolher(a.itens); l.irPara(a.x, a.z, a.itens); } }, el('span', { className: 'selo', 'aria-hidden': 'true' }, '!'), el('span', {}, el('span', { className: 'so-leitor' }, a.nivel === 'problema' ? 'Problema: ' : 'Atenção: '), a.texto))))),
    avisos.length > TETO && el('p', { className: 'nota' }, `Mostrando os primeiros ${TETO}.`)));
}

export function mostrarTrajetos(lugar: HTMLElement, rotas: readonly Resultado[], l: Ligacoes): void {
  const ts = l.loja.mapa.trajetos, n = (v: number) => Math.round(v).toLocaleString('pt-BR');
  manterFoco(lugar, () => trocarFilhos(lugar, el('h2', {}, 'Trajetos a pé'), el('p', { className: 'nota' }, 'Cada trajeto é testado de novo quando o mapa muda. Arraste as pontas na planta.'),
    botao('trajeto', 'Testar um trajeto', () => l.loja.usar({ tipo: 'trajeto' }), { atalho: 'T' }),
    el('ul', { className: 'lista' }, ...ts.map((t, k) => {
      const r = rotas.find((q) => q.id === t.id), fala = !r ? 'Testando…' : r.chega ? `Chega: ${n(r.metros)} m, uns ${n(r.segundos)} s a pé.` : `Não chega. ${r.motivo}`, bola = el('span', { className: 'numero', 'aria-hidden': 'true' }, String(k + 1)); bola.style.background = r && !r.chega ? '#d8352a' : CORES_DE_ROTA[k % CORES_DE_ROTA.length];
      return el('li', { className: 'par' }, el('button', { type: 'button', className: `linha ${r && !r.chega ? 'problema' : ''}`, 'data-chave': t.id, ...passar(l, [t.id]), aoClick: () => { l.loja.escolher([t.id]); l.irPara((t.de.x + t.para.x) / 2, (t.de.z + t.para.z) / 2); } }, bola, el('span', {}, el('span', { className: 'so-leitor' }, `Trajeto ${k + 1}. `), fala, r?.foraDaFaixa && el('em', {}, ' Atravessa a rua fora da faixa.'))),
        botao('apagar', `Apagar trajeto ${k + 1}`, () => { l.loja.gravar('Apagar trajeto', apagar(l.loja.mapa, new Set([t.id]))); l.editor.falar('Trajeto apagado.', 'desfazer'); }, { mudo: true }));
    }))));
}

const GRUPOS = [['edificio', 'Edifícios'], ['modulo', 'Módulos'], ['calcada', 'Calçadas e praças'], ['rua', 'Ruas'], ['via', 'Ruas em curva'], ['cruzamento', 'Cruzamentos'], ['ligacao', 'Escadas, rampas e elevadores'], ['movel', 'Móveis e objetos']] as const;
/** Todas as peças em texto. É por aqui que dá para escolher qualquer uma sem usar o mouse. */
export class ListaDePecas {
  private busca = el('input', { type: 'search', placeholder: 'Procurar peça', 'aria-label': 'Procurar peça', aoInput: () => this.mostrar() }); private corpo = el('div'); private l: Ligacoes; private antes: { mapa: Mapa; selecao: unknown; termo: string } | null = null;
  constructor(lugar: HTMLElement, l: Ligacoes) { this.l = l; lugar.append(el('h2', {}, 'Peças do mapa'), this.busca, this.corpo); }
  mostrar(): void {
    const { loja } = this.l, { mapa, selecao } = loja, termo = semAcento(this.busca.value); if (this.antes?.mapa === mapa && this.antes.selecao === selecao && this.antes.termo === termo) return; this.antes = { mapa, selecao, termo };
    const achados = mapa.itens.map((i) => ({ i, nome: nomeDoItem(i, mapa) })).filter((x) => semAcento(x.nome).includes(termo)); let sobra = TETO * 2;
    manterFoco(this.corpo, () => trocarFilhos(this.corpo, el('p', { className: 'nota' }, `${achados.length} ${achados.length === 1 ? 'peça' : 'peças'}`), ...GRUPOS.map(([tipo, titulo]) => {
      const do_grupo = achados.filter((x) => x.i.tipo === tipo), mostra = do_grupo.slice(0, Math.max(0, sobra)); sobra -= mostra.length; if (!do_grupo.length) return null;
      return el('section', {}, el('h3', {}, titulo), el('ul', { className: 'lista' }, ...mostra.map(({ i, nome }) => el('li', {}, el('button', { type: 'button', className: 'linha', 'data-chave': i.id, 'aria-pressed': String(selecao.has(i.id)), ...passar(this.l, [i.id]), aoClick: (ev: MouseEvent) => { if (ev.shiftKey || ev.ctrlKey) { const s = new Set(loja.selecao); if (!s.delete(i.id)) s.add(i.id); loja.escolher(s); } else { loja.escolher([i.id]); this.l.irPara(i.x, i.z, [i.id]); } } }, el('span', {}, nome), el('small', {}, `${andarDe(i) ? `${NOME_DO_ANDAR(andarDe(i))}, ` : ''}${i.x.toLocaleString('pt-BR')}, ${i.z.toLocaleString('pt-BR')}`))))), mostra.length < do_grupo.length && el('p', { className: 'nota' }, `Mais ${do_grupo.length - mostra.length}. Use a busca para achar.`));
    })));
  }
}
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
