// Escreve ../Relatorio-das-rodadas.html a partir de resultados/auditoria.json. Uso: node testes/relatorio.ts
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { QUARTEIRAO } from '../src/sim/bairro/quarteirao.ts';
import type { Auditada } from './apoio/auditoria.ts';
import { ESTILO, SCRIPT } from './apoio/relatorio-pagina.ts';

const arq = new URL('../resultados/auditoria.json', import.meta.url), { versao, portas, rodadas } = JSON.parse(readFileSync(arq, 'utf8')) as { versao: string; portas: string[]; rodadas: Auditada[] };
copyFileSync(arq, new URL('../medicoes/auditoria-v4.json', import.meta.url));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), regioes = QUARTEIRAO.bairro!.regioes.map((r) => r.nome);
const PERFIS = [['rapido', 'Golpe rápido', 'abre assim'], ['medio', 'Caos médio', 'golpe rápido, briga maior'], ['intenso', 'Caos intenso', 'golpe rápido, briga enorme'], ['carregado', 'Golpe carregado', 'espera da versão 3'], ['v3', 'Regras da versão 3', 'sem botijão e sem carro']] as const;
const n1 = (v: number) => v.toFixed(1).replace('.', ','), n0 = (v: number) => Math.round(v).toString(), pct = (v: number) => `${Math.round(v * 100)}%`, rel = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const med = (v: number[], q = 0.5) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(o.length * q))] : 0; }, media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
const link = (x: Auditada, t: number, texto: string) => `<a href="Quarteirao.html${esc(x.endereco)}${t > 0 ? `&amp;t=${t.toFixed(1)}` : ''}" target="_blank" rel="noopener">${texto}</a>`;
const tabela = (cab: string[], linhas: string[][]) => `<div class="rola"><table><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

const base = (perfil: string, rotas = 'natural') => rodadas.filter((x) => x.perfil === perfil && x.rotas === rotas && x.moradores === 120 && x.s <= 40), grupos = PERFIS.map(([id, nome, nota]) => ({ id, nome, nota, r: base(id) }));
const outras = rodadas.filter((x) => x.perfil === 'intenso' && x.rotas === 'natural' && x.moradores === 120 && x.s > 40);
const DOIS = grupos.filter((g) => g.id === 'rapido' || g.id === 'intenso'), quantas = Math.max(...grupos.map((g) => g.r.length));

/** Uma linha de pontos por modo; cada ponto é uma rodada e abre no jogo. */
function pontos(valor: (x: Auditada) => number, max: number, rotulo: (v: number) => string, passo: number, dica: (x: Auditada) => string): string {
  const L = 210, W = 900, H = 74, x = (v: number) => L + (v / max) * (W - L - 24), alto = grupos.length * H + 34; let s = '';
  for (let v = 0; v <= max + 1e-9; v += passo) s += `<line class="grade" x1="${x(v)}" x2="${x(v)}" y1="4" y2="${alto - 28}"/><text class="eixo" x="${x(v)}" y="${alto - 8}" text-anchor="middle">${rotulo(v)}</text>`;
  grupos.forEach((g, i) => {
    const y = i * H + H / 2 + 2, pilha = new Map<number, number>(); s += `<text class="nome" x="0" y="${y - 2}">${g.nome}</text><text class="eixo" x="0" y="${y + 16}">mediana ${rotulo(med(g.r.map(valor)))}</text>`;
    for (const r of [...g.r].sort((a, b) => valor(a) - valor(b))) {
      const cx = x(Math.min(max, valor(r))), faixa = Math.round(cx / 9), k = pilha.get(faixa) ?? 0; pilha.set(faixa, k + 1); const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 7;
      s += `<a href="Quarteirao.html${esc(r.endereco)}" target="_blank" rel="noopener" aria-label="${esc(dica(r))}" data-dica="${esc(dica(r))}"><circle class="alvo" cx="${cx}" cy="${y + Math.max(-32, Math.min(32, dy))}" r="10"/><circle class="ponto" cx="${cx}" cy="${y + Math.max(-32, Math.min(32, dy))}" r="4.5"/></a>`;
    }
    const m = x(med(g.r.map(valor))); s += `<line class="mediana" x1="${m}" x2="${m}" y1="${y - 30}" y2="${y + 30}"/>`;
  });
  return `<div class="rola"><svg viewBox="0 0 ${W} ${alto}" role="img">${s}</svg></div>`;
}
function barras(linhas: [string, number, string][], max: number): string {
  return `<div class="barras">${linhas.map(([nome, v, texto]) => `<div class="linha" data-dica="${esc(`${nome}: ${texto}`)}"><span>${nome}</span><i><b style="width:${((100 * v) / max).toFixed(1)}%"></b></i><em>${texto}</em></div>`).join('')}</div>`;
}
const resumo = (x: Auditada) => `Rodada ${x.s}: ${x.env} de ${x.moradores} na briga, ${x.mortos} eliminados, ${rel(x.t)}`;

const CAUSA: Record<string, string> = { golpe: 'Golpe', empurrao: 'Empurrão', cadeira: 'Cadeira', garrafa: 'Garrafa', mesa: 'Mesa', arremessado: 'Arremessado por alguém', esbarrao: 'Trombada em alguém voando', parede: 'Batida na parede', tropeco: 'Tropeço', escorregao: 'Escorregão', vidro: 'Vidro', explosao: 'Explosão', atropelado: 'Atropelado' };
const causasDe = (r: Auditada[]) => { const c: Record<string, number> = {}; for (const x of r) for (const [k, v] of Object.entries(x.causas)) c[k] = (c[k] ?? 0) + v; const total = Object.values(c).reduce((a, b) => a + b, 0) || 1; return { total, linhas: Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]): [string, number, string] => [CAUSA[k] ?? k, v / total, `${pct(v / total)} (${v})`]) }; };
const areasDe = (r: Auditada[]) => { const b = r.filter((x) => x.env); return regioes.map((nome, i): [string, number, string] => { const foi = b.filter((x) => x.por[i] > 0); return [nome, foi.length / (b.length || 1), foi.length ? `${pct(foi.length / b.length)}, chega em ${rel(med(foi.map((x) => Math.max(0, x.emRegiao[i] - x.golpe))))}` : 'nunca']; }); };

const erros = rodadas.filter((x) => x.erro), presos = rodadas.flatMap((x) => x.travados.map((t) => ({ x, t }))), igual = rodadas.filter((x) => x.revisao === 'igual').length, curta = rodadas.filter((x) => x.revisao === 'curta').length, passos = rodadas.reduce((s, x) => s + x.passos, 0);
const pares = (['rapido', 'intenso'] as const).map((p) => { const novas = base(p, 'novas'), nat = base(p).filter((x) => novas.some((y) => y.s === x.s)); return { p, nat, novas: novas.filter((y) => nat.some((x) => x.s === y.s)) }; }).filter((x) => x.novas.length);
const reg = (x: Auditada) => x.por.filter((v) => v > 0).length, tam = (['60', '80', '100', '146', '150'] as string[]).flatMap((t) => (['rapido', 'intenso'] as const).map((p) => ({ t, p, r: rodadas.filter((x) => x.moradores === +t && x.perfil === p && x.rotas === 'natural') }))).filter((x) => x.r.length);
const lin = (nome: string, r: Auditada[]) => { const b = r.filter((x) => x.env); return [nome, String(r.length), pct(med(r.map((x) => x.env / x.moradores))), `${pct(med(r.map((x) => x.mortos / x.moradores)))} <small>(${pct(med(r.map((x) => x.mortos / x.moradores), 0.25))} a ${pct(med(r.map((x) => x.mortos / x.moradores), 0.75))})</small>`, pct(b.reduce((s, x) => s + x.mortos, 0) / (b.reduce((s, x) => s + x.env, 0) || 1)), `${r.filter((x) => x.mortos > x.moradores / 2).length} de ${r.length}`, `${rel(med(r.map((x) => x.t)))} <small>(até ${rel(Math.max(...r.map((x) => x.t)))})</small>`, `${n1(media(b.map((x) => x.focosMedia)))} <small>(pico ${n1(media(b.map((x) => x.focosMax)))})</small>`, `${b.filter((x) => x.fora < 0).length} ficaram, ${b.filter((x) => x.fora >= 0).length} saíram, ${r.length - b.length} sem briga`]; };
const CAB = ['Modo', 'Rodadas', 'Entraram na briga', 'Eliminados', 'Eliminados entre quem brigou', 'Mais da metade eliminada', 'Duração', 'Brigas ao mesmo tempo', 'No bar ou fora'];
const saida = (r: Auditada[]) => r.filter((x) => x.fora >= 0).map((x) => x.fora - x.golpe);

const pagina = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bapo Torano · Relatório das rodadas</title><style>${ESTILO}</style></head><body><main>
<h1>Relatório das rodadas do quarteirão</h1>
<p>Versão ${esc(versao)}. ${rodadas.length} rodadas simuladas até o fim, com as mesmas sementes em cada modo. Clique em qualquer ponto ou link para abrir aquela rodada no jogo. O arquivo <b>Quarteirao.html</b> precisa estar na mesma pasta.</p>
<h2>Rodadas para abrir primeiro</h2>
<ul class="casos">${ESCOLHIDAS.map((e) => `<li><a href="Quarteirao.html${esc(e.codigo.slice(e.codigo.indexOf('#')))}" target="_blank" rel="noopener">${esc(e.titulo)}</a><span>${esc(e.repare)}</span></li>`).join('')}</ul>
<h2>Os cinco modos nas mesmas ${quantas} rodadas</h2>
${tabela(CAB, [...grupos.map((g) => lin(`${g.nome} <small>${g.nota}</small>`, g.r)), ...(outras.length ? [lin('Caos intenso <small>outras rodadas, para confirmar</small>', outras)] : [])])}
<p class="nota">Os números são medianas; entre parênteses, a metade central das rodadas. Uma “briga ao mesmo tempo” é um grupo de duas ou mais pessoas em que alguém ataca alguém. Dois grupos a menos de 3 m, sem parede no meio, contam como um só. “Eliminados entre quem brigou” passa a ideia de quanto a briga mata, e “entraram na briga” de quanto ela se espalha.</p>
<h2>Quanta gente é eliminada</h2>
${pontos((x) => x.mortos / x.moradores, 0.8, pct, 0.1, resumo)}
<h2>Quanta gente entra na briga</h2>
${pontos((x) => x.env / x.moradores, 1, pct, 0.2, resumo)}
<h2>Até onde a briga chega</h2>
<p>De todas as rodadas com briga, em quantas alguém brigou em cada lugar, e quanto tempo depois do primeiro golpe (mediana).</p>
<div class="dois">${DOIS.map((g) => `<section><h3>${g.nome}</h3>${barras(areasDe(g.r), 1)}<p class="nota">Sai do bar ${saida(g.r).length ? `${n0(med(saida(g.r)))} s depois do primeiro golpe, na mediana (de ${n0(Math.min(...saida(g.r)))} a ${n0(Math.max(...saida(g.r)))} s).` : 'em nenhuma rodada.'}</p></section>`).join('')}</div>
<h2>O que elimina</h2>
<div class="dois">${DOIS.map((g) => { const c = causasDe(g.r); return `<section><h3>${g.nome} <small>${c.total} eliminados em ${g.r.length} rodadas</small></h3>${barras(c.linhas, Math.max(0.01, c.linhas[0]?.[1] ?? 1))}</section>`; }).join('')}</div>
<h2>Vidro, botijão e carro</h2>
${tabela(['Modo', 'Vidraças quebradas por rodada', 'Rodadas com explosão', 'Rodadas com atropelamento', 'Carro capotou'], grupos.map((g) => [g.nome, n1(media(g.r.map((x) => x.vidros))), `${g.r.filter((x) => x.explosoes).length} de ${g.r.length}`, `${g.r.filter((x) => x.atropelamentos).length} de ${g.r.length}`, String(g.r.filter((x) => x.capotagens).length)]))}
${pares.length ? `<h2>Rotas novas comparadas com as naturais</h2><p>“Rotas novas” é a opção desligada de fábrica em que quem foge tende a escolher lugares ainda calmos. São as mesmas sementes nos dois casos.</p>${tabela([...CAB.slice(0, 8), 'Lugares atingidos'], pares.flatMap((q) => ([['naturais', q.nat], ['novas', q.novas]] as const).map(([nome, r]) => [...lin(`${q.p === 'rapido' ? 'Golpe rápido' : 'Caos intenso'}, rotas ${nome}`, r).slice(0, 8), n1(media(r.filter((x) => x.env).map(reg)))])))}` : ''}
${tam.length ? `<h2>Com mais ou menos moradores</h2>${tabela(CAB, tam.map((x) => lin(`${x.p === 'rapido' ? 'Golpe rápido' : 'Caos intenso'}, ${x.t} moradores`, x.r)))}` : ''}
<h2>O que a auditoria confere</h2>
${tabela(['Conferência', 'Resultado'], [
  ['Estados impossíveis, morto agindo, golpe ou corpo atravessando parede, ponto duplicado', erros.length ? `${erros.length} rodadas com erro` : 'nenhum caso'],
  ['Rodada que não termina em 8 minutos', rodadas.some((x) => x.t < 0) ? 'há casos' : 'nenhum caso'],
  ['Porta sem acesso a pé', portas.length ? portas.map(esc).join('; ') : 'nenhuma'],
  ['Voltar no tempo e seguir de novo: 15 s conferidos no meio da briga', `${igual} rodadas idênticas, ${rodadas.length - igual - curta} diferentes, ${curta} curtas demais para conferir`],
  ['Gente andando sem sair do lugar por mais de 8 s', presos.length ? presos.map(({ x, t }) => link(x, t.t - 8, `rodada ${x.s}, ${esc(t.quem)}`)).join(', ') : 'nenhum caso'],
  ['Passos simulados e conferidos', passos.toLocaleString('pt-BR')],
])}
${erros.length ? `<ul>${erros.map((x) => `<li>${link(x, 0, `Rodada ${x.s}`)}: ${esc(x.erro)}</li>`).join('')}</ul>` : ''}
<h2>Todas as rodadas</h2>
<details><summary>Abrir a tabela com ${rodadas.length} rodadas</summary>${tabela(['Rodada', 'Modo', 'Rotas', 'Moradores', 'Entraram', 'Eliminados', 'Duração', 'Saiu do bar em', 'Lugares', 'Vidros', 'Explosões', 'Atropelados'], rodadas.map((x) => [link(x, 0, String(x.s)), PERFIS.find((p) => p[0] === x.perfil)![1], x.rotas === 'novas' ? 'novas' : 'naturais', String(x.moradores), String(x.env), String(x.mortos), rel(x.t), x.fora < 0 ? 'não saiu' : link(x, x.fora - 1, rel(x.fora)), String(reg(x)), String(x.vidros), String(x.explosoes), String(x.atropelamentos)]))}</details>
</main><div id="dica" hidden></div><script>${SCRIPT}</script></body></html>`;
writeFileSync(new URL('../../Relatorio-das-rodadas.html', import.meta.url), pagina);
console.log(`Relatorio-das-rodadas.html: ${rodadas.length} rodadas, ${erros.length} erros, ${presos.length} presos`);
for (const g of grupos) console.log(lin(g.nome, g.r).join(' | ').replace(/<[^>]+>/g, '')); for (const q of pares) { console.log(lin(`${q.p} nat`, q.nat).join(' | ').replace(/<[^>]+>/g, ''), n1(media(q.nat.filter((x) => x.env).map(reg)))); console.log(lin(`${q.p} novas`, q.novas).join(' | ').replace(/<[^>]+>/g, ''), n1(media(q.novas.filter((x) => x.env).map(reg)))); }
