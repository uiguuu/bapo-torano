import type { Bairro } from '../nucleo/gerar.ts';
import type { Onde } from '../nucleo/populacao.ts';
import { botao, el, icone, trocarFilhos } from './dom.ts';

const ONDE: readonly [Onde, string][] = [['comercio', 'Em comércio e serviço'], ['casa', 'Em casa'], ['rua', 'Nas calçadas'], ['praca', 'Nas praças']];
const conta = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
export interface AoResumir { irAte(lote: number): void; baixarPopulacao(): void }

/** Coluna da direita: o que saiu, o que foi conferido e para onde vai cada pessoa. */
export function pintarResumo(onde: HTMLElement, b: Bairro, ao: AoResumir): void {
  const { conferencia: f, populacao: p, planta, lotes } = b, casas = lotes.filter((l) => l.tipo === 'casa').length, comercios = lotes.filter((l) => l.tipo === 'comercio').length, pracas = lotes.filter((l) => l.tipo === 'praca').length, maior = Math.max(1, ...Object.values(p.porOnde));
  const linha = (certo: boolean, texto: string) => el('li', { className: certo ? 'certo' : 'falta' }, icone(certo ? 'certo' : 'fechar'), el('span', {}, texto));
  const grupos = new Map<string, { i: number; n: number }[]>(); lotes.forEach((l, i) => { if (l.tipo !== 'casa') grupos.set(l.nome, [...(grupos.get(l.nome) ?? []), { i, n: p.porLote[i] }]); });
  const lista = [...grupos].flatMap(([nome, ls]) => ls.map((l, k) => ({ nome: ls.length > 1 ? `${nome} ${k + 1}` : nome, ...l }))).sort((x, y) => y.n - x.n || x.nome.localeCompare(y.nome, 'pt-BR'));
  trocarFilhos(onde,
    el('h2', { id: 'nome-do-bairro' }, b.mapa.nome), el('p', { className: 'nota' }, `${b.config.largura} × ${b.config.profundidade} m, ${conta(planta.quadras.length, 'quadra', 'quadras')}, ${conta(casas, 'casa', 'casas')}, ${conta(comercios, 'comércio ou serviço', 'comércios e serviços')}, ${conta(pracas, 'praça', 'praças')}, ${conta(b.faixas, 'faixa', 'faixas')} de pedestres.`),
    b.avisos.length > 0 && el('ul', { className: 'avisos', 'aria-label': 'Avisos' }, ...b.avisos.map((a) => el('li', {}, a))),
    el('h3', {}, 'Conferido neste bairro'), el('ul', { className: 'conferido' },
      linha(f.aPe === f.entradas, `${f.aPe} de ${f.entradas} entradas alcançadas a pé, atravessando só na faixa`),
      linha(!f.avisos.some((a) => a.grupo === 'entrada'), f.avisos.some((a) => a.grupo === 'entrada') ? `${conta(f.avisos.filter((a) => a.grupo === 'entrada').length, 'aviso', 'avisos')} de entrada` : 'Nenhuma porta tapada'),
      linha(!f.avisos.some((a) => a.grupo === 'sobreposicao'), f.avisos.some((a) => a.grupo === 'sobreposicao') ? `${conta(f.avisos.filter((a) => a.grupo === 'sobreposicao').length, 'aviso', 'avisos')} de sobreposição` : 'Nenhuma peça em cima de outra')),
    el('h3', {}, `${conta(p.pessoas.length, 'pessoa', 'pessoas')}, por estimativa`),
    el('dl', { className: 'barras' }, ...ONDE.flatMap(([o, nome]) => [el('dt', {}, nome), el('dd', {}, el('span', { className: 'trilho' }, el('span', { className: 'cheio', style: `width:${(p.porOnde[o] / maior) * 100}%` })), el('b', {}, p.porOnde[o].toLocaleString('pt-BR')))])),
    el('p', { className: 'nota' }, 'Palpite de uma tarde comum, limitado pelo que cabe em cada lugar. Não é medição, e o jogo ainda não usa.'), el('div', { className: 'acoes' }, botao('exportar', 'Baixar estimativa', ao.baixarPopulacao, { id: 'baixar-populacao' })),
    el('h3', {}, 'Lugares'), el('ul', { className: 'lista' }, ...lista.map((l) => el('li', {}, el('button', { type: 'button', className: 'linha', 'data-lote': String(l.i), aoClick: () => ao.irAte(l.i) }, el('span', {}, l.nome), el('small', {}, conta(l.n, 'pessoa', 'pessoas')))))),
    el('h3', {}, 'Abrir no editor'), el('ol', { className: 'passos' }, el('li', {}, 'Clique em Baixar mapa.'), el('li', {}, 'Abra o Editor de mapas do projeto.'), el('li', {}, 'Arraste o arquivo .mapa.json para a janela dele, ou use Abrir.')), el('p', { className: 'nota' }, 'O arquivo leva junto os módulos que o bairro usa.'));
}
