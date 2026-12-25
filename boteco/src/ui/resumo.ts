import { ENSAIOS } from '../sim/ensaio.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Colocado, Placar } from '../sim/placar.ts';
import type { Entrada } from '../sim/tipos.ts';
import { botao, el, plural, relogio } from './dom.ts';
import { comoMorreu, oQueFez, entrada, INICIO, juntar } from './textos.ts';

const TAMANHO_CORRENTE = 7;

/** A reação em cadeia mais comprida da rodada, do começo ao fim. */
export function maiorCorrente(registro: Entrada[]): Entrada[] {
  const linha: Entrada[] = [], fim = registro.reduce<Entrada | null>((a, e) => (e.geracao > (a?.geracao ?? 1) ? e : a), null);
  for (let e: Entrada | undefined = fim ?? undefined; e && linha.length < TAMANHO_CORRENTE && !linha.includes(e); ) {
    linha.unshift(e);
    const de: number = e.porCausaDe;
    e = registro.find((x) => x.quem === de);
  }
  if (linha.length > 2 && linha[0].papel === 'recebeu' && linha[0].outro === linha[1].quem) linha.shift(); // a dupla inicial já diz o mesmo
  return linha;
}

function fatos(m: Mundo): string[] {
  const c = m.contagem, durou = relogio(m.t - Math.max(0, m.direcao.tIncidente));
  const f = [`${m.registro.length} de ${m.pessoas.length} pessoas envolvidas em ${durou}`];
  if (c.apagoes) f.push(plural(c.apagoes, 'desmaio', 'desmaios'));
  if (c.arremessos) f.push(`${plural(c.arremessos, 'arremesso', 'arremessos')}, ${c.terceiros || 'nenhum'} em quem não era o alvo`);
  if (c.jogados) f.push(plural(c.jogados, 'pessoa jogada longe', 'pessoas jogadas longe'));
  if (c.emCadeia) f.push(plural(c.emCadeia, 'queda em cadeia', 'quedas em cadeia'));
  if (c.mesas) f.push(plural(c.mesas, 'mesa virada', 'mesas viradas'));
  return f;
}

const pessoas = (n: number) => plural(n, 'pessoa', 'pessoas');
/** Título e explicação do resultado. Nunca aponta campeão se ninguém derrubou alguém ou se houve empate completo. */
export function manchete(p: Placar): { titulo: string; texto: string } {
  const nomes = juntar(p.vencedores.map((c) => c.pessoa.nome)), v = p.vencedores[0];
  if (p.vencedores.length > 1) return { titulo: `Empate: ${nomes}`, texto: `Cada um terminou no nível ${v.nivel} e derrubou ${pessoas(v.derrubou)}.` };
  if (v) return { titulo: nomes, texto: `Terminou no nível ${v.nivel} e derrubou ${pessoas(v.derrubou)}.` };
  if (!p.semDerrubar.length) return { titulo: 'Não sobrou ninguém', texto: 'Sem sobreviventes, esta rodada não tem vencedor.' };
  if (p.superaramOsVivos.length) return { titulo: 'Sem vencedor', texto: 'Quem derrubou alguém não sobreviveu.' };
  if (p.eliminados.length || p.semDerrubar.some((q) => q.envolvido)) return { titulo: 'Sem vencedor', texto: 'Ninguém derrubou ninguém.' };
  return { titulo: 'Ficou só no bate-boca', texto: 'Ninguém derrubou ninguém, então não há vencedor.' };
}

/** Como a confusão começou, sem ponto final. Vazio se ninguém chegou a se estranhar. */
export function comeco(m: Mundo): string {
  const d = m.direcao; return d.a >= 0 ? INICIO[d.tipo]!.replace('{a}', () => m.pessoas[d.a].nome).replace('{b}', () => m.pessoas[d.b].nome) : '';
}

/** O número não se separa do que ele conta quando a linha quebra. */
const inteiras = (d: string) => d.replace(/(\d) /g, '$1\u00a0');
type Ver = (id: number) => void;
function colocado(c: Colocado, ver: Ver, posicao: string, detalhes: string[]): HTMLElement {
  const li = el('li'), b = botao('', () => ver(c.pessoa.id));
  b.append(el('span', 'posicao', posicao), el('span', 'nome', c.pessoa.nome), el('span', 'nivel', `Nível ${c.nivel}`));
  b.append(...detalhes.filter(Boolean).map((d) => el('span', 'como', d.includes(' · ') ? inteiras(d) : d)));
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
  const inicio = comeco(m), vivos = p.ranking.map((c) => colocado(c, ver, `${c.posicao}º`, [oQueFez(c.pessoa)])), resto = p.semDerrubar.length;
  const caidos = p.eliminados.map((c) => colocado(c, ver, '×', [comoMorreu(c.morte, m.pessoas), oQueFez(c.pessoa)]));
  const corrente = maiorCorrente(m.registro).map((e) => { const li = el('li'); li.append(botao(entrada(e, m.pessoas), () => ver(e.quem))); return li; });
  return [
    ...(m.ensaio ? [el('p', 'quase', `Rodada provocada: “${ENSAIOS[m.ensaio].nome}”. Não entra na soma.`)] : []),
    ...p.superaramOsVivos.slice(0, 1).map((c) => (
      el('p', 'quase', `${c.pessoa.nome} chegou ao nível ${c.nivel} e derrubou ${pessoas(c.derrubou)}, mas não saiu com vida.`)
    )),
    ...secao('Sobreviventes', vivos, 'ranking'),
    ...(resto && vivos.length ? [el('p', 'nota', `Mais ${resto === 1 ? '1 pessoa sobreviveu' : `${resto} pessoas sobreviveram`} sem derrubar ninguém.`)] : []),
    ...secao('Eliminados', caidos, 'ranking fora', 'ul'),
    ...secao('A maior reação em cadeia', corrente, 'corrente'),
    ...secao('A rodada', [...(inicio ? [inicio] : []), ...fatos(m)].map((t) => el('li', '', t)), 'fatos', 'ul'),
    ...(vivos.length > 1 ? [el('p', 'nota', 'Só quem sobrevive disputa. Vence o maior nível; depois, quem derrubou mais gente; depois, quem atingiu mais gente.')] : []),
  ];
}
