import type { Elo, Jogada } from '../jogo/cadeia.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { TipoEvento } from '../sim/tipos.ts';
import { descrever } from './anotacoes.ts';
import { $, botao, el, numero, plural, relogio } from './dom.ts';
import { COMPROU, INICIO, juntar } from './textos.ts';

export interface AcoesJogadas { lista: () => readonly Jogada[]; /** Como um passo se prende ao que veio antes. */ elo: (j: Jogada, passo: number) => Elo; repetir: (j: Jogada) => void; repetindo: () => boolean }
const PALAVRA: Partial<Record<TipoEvento, string>> = {
  jogou: 'arremesso', vidro: 'vidraça', 'queda-alta': 'queda do alto', rolou: 'escada', 'caiu-no-carro': 'teto do carro', colidiu: 'batida', capotou: 'capotamento', cuspido: 'voo do carro', explodiu: 'explosão', atropelou: 'atropelamento', incendio: 'incêndio', bombeiros: 'bombeiros',
  'mangueira-solta': 'mangueira solta', 'rodas-empurrou': 'rodas na descida', 'rodas-atropelou': 'atropelado por rodas', 'mesa-virou': 'mesa', morreu: 'eliminação', impacto: 'objeto', 'tiro-acertou': 'tiro', despencou: 'beirada', desmaiou: 'nocaute',
};
/** O que sai primeiro do título quando a jogada tem palavras demais. */
const FRACAS = ['nocaute', 'objeto', 'beirada', 'mesa', 'eliminação', 'bombeiros', 'vidraça', 'batida', 'atropelamento', 'escada'];
/** Passos parecidos em sequência ficam de fora da lista para ela caber numa olhada. */
const MAX_PASSOS = 9;

/** As melhores jogadas da rodada até aqui. Uma lista curta; ao escolher, mostra passo a passo como começou e no que deu, enquanto a cena se repete. */
export class Jogadas {
  private aberta: Jogada | null = null;
  private quantas = '';
  private tocou = false;
  private a: AcoesJogadas;
  private mundo!: Mundo;
  constructor(a: AcoesJogadas) { this.a = a; }
  limpar(): void { this.aberta = null; this.quantas = ''; }

  quadro(m: Mundo): void {
    if ($('jogadas').hidden) return;
    this.mundo = m;
    if (this.aberta) return this.acompanhar(m, this.aberta);
    if (m.tick % 30 && this.quantas) return;
    const l = this.a.lista(), chave = `${m.semente} ${l.map((j) => `${j.inicio}:${j.passos.length}`).join()}`; if (chave === this.quantas) return;
    this.quantas = chave;
    $('jogadas-corpo').replaceChildren(l.length ? el('ul', 'fichas') : el('p', 'nota', 'Nenhuma jogada em cadeia ainda. Elas aparecem aqui quando um acidente puxa outro.'));
    $('jogadas-corpo').querySelector('ul')?.append(...l.map((j) => { const li = el('li'), b = botao('', () => this.abrir(j)); b.append(el('b', '', titulo(j)), el('span', '', `${relogio(j.inicio)} · ${j.autor >= 0 ? m.pessoas[j.autor]?.nome ?? 'alguém' : 'acidente sem dono'}`)); li.append(b); return li; }));
  }

  private abrir(j: Jogada): void {
    this.aberta = j; this.tocou = false; const m = this.mundo, nome = (i: number) => m.pessoas[i]?.nome ?? 'alguém', ol = el('ol');
    const linha = (t: number, texto: string, elo = '') => { const li = el('li'); li.dataset.t = String(t); li.append(el('time', '', relogio(t)), el('span', '', texto)); if (elo) li.append(el('small', '', elo)); return li; };
    for (const p of resumir(j)) ol.append(linha(p.t, descrever(p, m).replace(` (por ${nome(j.autor)})`, ''), porQue(this.a.elo(j, j.passos.indexOf(p)), nome)));
    const contar = (e: Jogada['antes'][number]) => { const f = (e.tipo === 'incidente' ? INICIO : e.tipo === 'comprou' ? COMPROU : null)?.[e.causa!]; return f ? f.replace('{a}', nome(e.a)).replace('{b}', nome(e.b)) : e.tipo === 'golpe' ? `${nome(e.a)} ${GOLPE[e.golpe ?? 'soco'] ?? 'bateu em'} ${nome(e.b)}` : descrever(e, m); };
    const antes = el('ol', 'antes'); for (const e of j.antes) antes.append(linha(e.t, contar(e)));
    const inicio = j.autor < 0 ? 'Acidente: a rodada não registrou ninguém provocando.' : `Quem causou: ${nome(j.autor)}.`;
    const deu = [j.feridos ? plural(j.feridos, 'ferido', 'feridos') : '', j.eliminados ? plural(j.eliminados, 'eliminado', 'eliminados') : ''].filter(Boolean);
    const conta = j.autor >= 0 ? `Crédito de ${nome(j.autor)}: ${plural(j.pontos, 'ponto', 'pontos')}, fora o dano.` : 'Sem crédito para ninguém.';
    const acoes = el('div', 'par'); acoes.append(botao('Repetir', () => { this.tocou = false; this.a.repetir(j); }, 'forte'), botao('Outras jogadas', () => { this.aberta = null; this.quantas = ''; }));
    $('jogadas-corpo').replaceChildren(el('b', 'titulo', titulo(j)), ...(j.antes.length ? [el('h3', '', 'Como começou'), antes] : []), el('h3', '', 'O que aconteceu'), el('p', '', inicio), ol, el('p', '', `${deu.length ? `Saldo: ${juntar(deu)}. ` : ''}${conta}`), acoes);
    this.a.repetir(j);
  }
  /** Acende cada passo na hora em que ele acontece. */
  private acompanhar(m: Mundo, j: Jogada): void {
    const toca = this.a.repetindo(); if (toca) this.tocou = true;
    for (const li of $('jogadas-corpo').querySelectorAll<HTMLElement>('ol li')) li.classList.toggle('falta', (toca || !this.tocou) && Number(li.dataset.t) > m.t && m.t <= j.fim);
  }
}

/** Com que golpe a coisa começou. */
const GOLPE: Partial<Record<string, string>> = { soco: 'deu um soco em', gancho: 'deu um gancho em', chute: 'chutou', empurrao: 'empurrou', contra: 'desviou e revidou em', cadeirada: 'deu uma cadeirada em', pisao: 'pisou em', voadora: 'deu uma voadora em' };
/** A ligação com o passo anterior, em poucas palavras. */
function porQue(e: Elo, nome: (i: number) => string): string {
  if (!e) return '';
  const depois = e.dt < 0.15 ? 'na mesma hora' : `${numero(e.dt, 1)} s depois`;
  return e.como === 'pessoa' ? `Ainda ${nome(e.quem)}, ${depois}` : e.como === 'carro' ? `O mesmo acidente, ${depois}` : e.como === 'fogo' ? `Por causa do fogo, ${depois}` : `Ali do lado, ${depois}`;
}

/** O que não pode faltar na lista quando ela precisa encolher. */
const FORTES: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['jogou', 'rodas-empurrou', 'caiu-no-carro', 'queda-alta', 'capotou', 'cuspido', 'explodiu', 'incendio', 'bombeiros', 'atropelou']);
function resumir(j: Jogada): Jogada['passos'] {
  const vistos = new Map<string, number>(), r = j.passos.filter((p) => { if (p.tipo === 'agarrou') return false; const n = vistos.get(p.tipo) ?? 0; vistos.set(p.tipo, n + 1); return n < (p.tipo === 'atropelou' || p.tipo === 'morreu' ? 2 : 1); });
  let sobram = r.length - MAX_PASSOS;
  return r.filter((p, i) => sobram <= 0 || i === 0 || FORTES.has(p.tipo) || !sobram--).slice(0, MAX_PASSOS + 2);
}
export function titulo(j: Jogada): string {
  let p = [...new Set(j.passos.map((e) => PALAVRA[e.tipo]).filter((x): x is string => !!x))];
  for (const fraca of FRACAS) if (p.length > (FRACAS.indexOf(fraca) < 3 ? 2 : 5)) p = p.filter((x) => x !== fraca);
  const t = juntar(p.slice(0, 5));
  return t ? t[0].toUpperCase() + t.slice(1) : 'Jogada';
}
