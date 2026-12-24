import { ENSAIOS } from '../sim/ensaio.ts';
import type { Mundo } from '../sim/mundo.ts';
import { classificar, type Colocado, type Placar } from '../sim/placar.ts';
import type { Entrada } from '../sim/tipos.ts';
import { $, botao, el, plural, relogio } from './dom.ts';
import { comoMorreu, comoPontuou, entrada, INICIO, juntar } from './textos.ts';

const TAMANHO_CORRENTE = 7;

/** A reação em cadeia mais comprida da rodada, do começo ao fim. */
export function maiorCorrente(registro: Entrada[]): Entrada[] {
  const fim = registro.reduce<Entrada | null>((a, e) => (e.geracao > (a?.geracao ?? 1) ? e : a), null), linha: Entrada[] = [];
  for (let e: Entrada | undefined = fim ?? undefined; e && linha.length < TAMANHO_CORRENTE && !linha.includes(e); ) {
    linha.unshift(e);
    const de: number = e.porCausaDe;
    e = registro.find((x) => x.quem === de);
  }
  if (linha.length > 2 && linha[0].papel === 'recebeu' && linha[0].outro === linha[1].quem) linha.shift(); // a dupla inicial já diz o mesmo
  return linha;
}

function fatos(m: Mundo): string[] {
  const c = m.contagem, f = [`${m.registro.length} de ${m.pessoas.length} pessoas envolvidas em ${relogio(m.t - Math.max(0, m.direcao.tIncidente))}`];
  if (c.apagoes) f.push(plural(c.apagoes, 'desmaio', 'desmaios'));
  if (c.arremessos) f.push(`${plural(c.arremessos, 'arremesso', 'arremessos')}, ${c.terceiros === 0 ? 'nenhum em quem não era o alvo' : `${c.terceiros} em quem não era o alvo`}`);
  if (c.jogados) f.push(plural(c.jogados, 'pessoa jogada longe', 'pessoas jogadas longe'));
  if (c.emCadeia) f.push(plural(c.emCadeia, 'queda em cadeia', 'quedas em cadeia'));
  if (c.mesas) f.push(plural(c.mesas, 'mesa virada', 'mesas viradas'));
  return f;
}

/** Título e explicação do resultado. Nunca aponta campeão se ninguém pontuou ou se houve empate completo. */
export function manchete(p: Placar): { titulo: string; texto: string } {
  const nomes = juntar(p.vencedores.map((c) => c.pessoa.nome)), v = p.vencedores[0];
  if (p.vencedores.length > 1) return { titulo: `Empate: ${nomes}`, texto: `${plural(v.pontos, 'ponto', 'pontos')} de bagunça e ${plural(v.vitimas, 'vítima', 'vítimas')} para cada um.` };
  if (v) return { titulo: nomes, texto: `Sobreviveu e fez mais bagunça que todo mundo: ${plural(v.pontos, 'ponto', 'pontos')}.` };
  if (!p.semBagunca.length) return { titulo: 'Não sobrou ninguém', texto: 'Sem sobreviventes, esta rodada não tem vencedor.' };
  if (p.eliminados.length) return { titulo: 'Sem vencedor', texto: 'Quem fez bagunça não sobreviveu. Quem sobreviveu não fez.' };
  return { titulo: 'Ficou só no bate-boca', texto: 'Ninguém fez bagunça, então não há vencedor.' };
}

/** curto: só os primeiros e como começou; o resto fica numa dobra. */
interface Acoes { outra: () => void; selecionar: (id: number) => void; curto?: boolean }
const NO_PODIO = 5;

function colocado(c: Colocado, a: Acoes, posicao: string, detalhes: string[]): HTMLElement {
  const li = el('li'), b = botao('', () => a.selecionar(c.pessoa.id)), pts = el('span', 'pontos', String(c.pontos));
  pts.title = 'Pontos de bagunça';
  b.append(el('span', 'posicao', posicao), el('span', 'nome', c.pessoa.nome), pts, ...detalhes.filter(Boolean).map((d) => el('span', 'como', d)));
  li.append(b);
  return li;
}
function secao(titulo: string, lista: HTMLElement[], classe: string, tipo: 'ol' | 'ul' = 'ol'): HTMLElement[] {
  if (!lista.length) return [];
  const o = el(tipo, classe); o.append(...lista);
  return [el('h3', '', titulo), o];
}

export function mostrarResumo(m: Mundo, a: Acoes): void {
  const r = $('resumo'), d = m.direcao, p = classificar(m.pessoas, m.mortes), { titulo, texto } = manchete(p), corpo = el('div', 'corpo');
  const topo = el('header'), h = el('h2', '', titulo); h.id = 'resumo-t';
  if (p.vencedores.length) topo.append(el('p', 'chamada', p.vencedores.length > 1 ? 'Ninguém desempatou' : 'Vencedor da rodada'));
  topo.append(h, el('p', '', texto));
  if (m.ensaio) topo.append(el('p', 'quase', `Rodada provocada: “${ENSAIOS[m.ensaio].nome}”. Não entra na soma.`));
  for (const c of p.superaramOsVivos.slice(0, 1)) topo.append(el('p', 'quase', `${c.pessoa.nome} fez ainda mais bagunça, ${plural(c.pontos, 'ponto', 'pontos')}, mas não saiu com vida.`));

  const comeco = d.a >= 0 ? `${INICIO[d.tipo]!.replace('{a}', m.pessoas[d.a].nome).replace('{b}', m.pessoas[d.b].nome)}` : '', vivos = (l: Colocado[]) => l.map((c) => colocado(c, a, `${c.posicao}º`, [comoPontuou(c.pessoa)]));
  const tudo: HTMLElement[] = [
    ...secao('Sobreviventes', vivos(p.ranking), 'ranking'),
    ...(p.semBagunca.length && p.ranking.length ? [el('p', 'nota', `${p.semBagunca.length === 1 ? 'Mais 1 pessoa sobreviveu' : `Mais ${p.semBagunca.length} pessoas sobreviveram`} sem fazer bagunça.`)] : []),
    ...secao('Eliminados', p.eliminados.map((c) => colocado(c, a, '×', [comoMorreu(c.morte, m.pessoas), comoPontuou(c.pessoa)])), 'ranking fora', 'ul'),
    ...secao('A maior reação em cadeia', maiorCorrente(m.registro).map((e) => { const li = el('li'); li.append(botao(entrada(e, m.pessoas), () => a.selecionar(e.quem))); return li; }), 'corrente'),
    ...secao('A rodada', [...(comeco ? [comeco] : []), ...fatos(m)].map((t) => el('li', '', t)), 'fatos', 'ul'),
  ];
  if (p.ranking.length > 1) tudo.push(el('p', 'nota', 'Só quem sobrevive disputa. Com os mesmos pontos, fica na frente quem atingiu mais pessoas.'));
  if (a.curto) {
    const dobra = el('details'); dobra.append(el('summary', '', 'Resultado completo'), ...tudo);
    corpo.append(...(comeco ? [el('p', 'comeco', `Como começou: ${comeco}.`)] : []), ...secao('Quem mais bagunçou', vivos(p.ranking.slice(0, NO_PODIO)), 'ranking'), dobra);
  } else corpo.append(...tudo);
  corpo.tabIndex = 0;
  const acoes = el('div', 'acoes');
  acoes.append(botao('Outra rodada', a.outra, 'forte'), botao('Fechar', () => { r.hidden = true; }));
  r.replaceChildren(topo, corpo, acoes); r.hidden = false; corpo.scrollTop = 0;
}
