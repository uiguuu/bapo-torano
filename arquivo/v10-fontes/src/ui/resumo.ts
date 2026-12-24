import { ENSAIOS } from '../sim/ensaio.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Colocado, Placar } from '../sim/placar.ts';
import type { Entrada } from '../sim/tipos.ts';
import { botao, el, plural, relogio } from './dom.ts';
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

/** Como a confusão começou, sem ponto final. Vazio se ninguém chegou a se estranhar. */
export function comeco(m: Mundo): string { const d = m.direcao; return d.a >= 0 ? INICIO[d.tipo]!.replace('{a}', () => m.pessoas[d.a].nome).replace('{b}', () => m.pessoas[d.b].nome) : ''; }

/** O número não se separa do que ele conta quando a linha quebra. */
const inteiras = (d: string) => d.replace(/(\d) /g, '$1\u00a0');
type Ver = (id: number) => void;
function colocado(c: Colocado, ver: Ver, posicao: string, detalhes: string[]): HTMLElement {
  const li = el('li'), b = botao('', () => ver(c.pessoa.id)), pts = el('span', 'pontos', String(c.pontos));
  pts.title = 'Pontos de bagunça';
  b.append(el('span', 'posicao', posicao), el('span', 'nome', c.pessoa.nome), pts, ...detalhes.filter(Boolean).map((d) => el('span', 'como', d.includes(' · ') ? inteiras(d) : d)));
  li.append(b);
  return li;
}
function secao(titulo: string, lista: HTMLElement[], classe: string, tipo: 'ol' | 'ul' = 'ol'): HTMLElement[] {
  if (!lista.length) return [];
  const o = el(tipo, classe); o.append(...lista);
  return [el('h3', '', titulo), o];
}

/** Tudo que não cabe no cartaz: quem superou o vencedor e morreu, todos os sobreviventes, os eliminados e os números da rodada. */
export function listasCompletas(m: Mundo, p: Placar, ver: Ver): HTMLElement[] {
  const inicio = comeco(m), vivos = p.ranking.map((c) => colocado(c, ver, `${c.posicao}º`, [comoPontuou(c.pessoa)]));
  return [
    ...(m.ensaio ? [el('p', 'quase', `Rodada provocada: “${ENSAIOS[m.ensaio].nome}”. Não entra na soma.`)] : []),
    ...p.superaramOsVivos.slice(0, 1).map((c) => el('p', 'quase', `${c.pessoa.nome} fez ainda mais bagunça, ${plural(c.pontos, 'ponto', 'pontos')}, mas não saiu com vida.`)),
    ...secao('Sobreviventes', vivos, 'ranking'),
    ...(p.semBagunca.length && p.ranking.length ? [el('p', 'nota', `${p.semBagunca.length === 1 ? 'Mais 1 pessoa sobreviveu' : `Mais ${p.semBagunca.length} pessoas sobreviveram`} sem fazer bagunça.`)] : []),
    ...secao('Eliminados', p.eliminados.map((c) => colocado(c, ver, '×', [comoMorreu(c.morte, m.pessoas), comoPontuou(c.pessoa)])), 'ranking fora', 'ul'),
    ...secao('A maior reação em cadeia', maiorCorrente(m.registro).map((e) => { const li = el('li'); li.append(botao(entrada(e, m.pessoas), () => ver(e.quem))); return li; }), 'corrente'),
    ...secao('A rodada', [...(inicio ? [inicio] : []), ...fatos(m)].map((t) => el('li', '', t)), 'fatos', 'ul'),
    ...(p.ranking.length > 1 ? [el('p', 'nota', 'Só quem sobrevive disputa. Com os mesmos pontos, fica na frente quem atingiu mais pessoas.')] : []),
  ];
}
