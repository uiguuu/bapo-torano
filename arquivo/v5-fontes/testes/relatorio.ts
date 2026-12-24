// Escreve ../Relatorio-da-Ladeira.html a partir de medicoes/v5/auditoria.json, provocadas.json e da auditoria da v4. Uso: node testes/relatorio.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { DEMONSTRACOES } from '../src/jogo/demonstracoes.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import type { Ensaio } from '../src/sim/ensaio.ts';
import type { AuditadaLadeira } from './apoio/auditoria-ladeira.ts';
import { ESTILO, SCRIPT } from './apoio/relatorio-pagina.ts';

interface Antiga { s: number; perfil: string; rotas: string; moradores: number; t: number; env: number; mortos: number; vidros: number; explosoes: number; atropelamentos: number; capotagens: number; travados: unknown[] }
interface Provocada { perfil: string; sementes: number; rodadasComPeloMenosUm: Record<string, number>; cadeiaCompleta?: number }
const ler = <T,>(q: string): T => JSON.parse(readFileSync(new URL(q, import.meta.url), 'utf8')) as T;
const { versao, rodadas } = ler<{ versao: string; rodadas: AuditadaLadeira[] }>('../medicoes/v5/auditoria.json'), provocadas = ler<Record<string, Provocada>>('../medicoes/v5/provocadas.json');
const antigas = ler<{ rodadas: Antiga[] }>('../medicoes/auditoria-v4.json').rodadas.filter((x) => x.rotas === 'natural' && x.moradores === 120);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), pct = (v: number) => `${Math.round(v * 100)}%`, rel = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const med = (v: number[]) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[o.length >> 1] : 0; };
const link = (endereco: string, t: number, texto: string) => `<a href="Ladeira.html${esc(endereco)}${t > 0 ? `&amp;t=${t.toFixed(1)}` : ''}" target="_blank" rel="noopener">${texto}</a>`;
const tabela = (cab: string[], linhas: string[][]) => `<div class="rola"><table><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

const PERFIS = [['rapido', 'Golpe rápido', 'abre assim'], ['medio', 'Caos médio', ''], ['intenso', 'Caos intenso', ''], ['carregado', 'Golpe carregado', 'tempo de golpe da versão 3']] as const;
const grupos = PERFIS.map(([id, nome, nota]) => ({ id, nome, nota, r: rodadas.filter((x) => x.perfil === id && x.moradores === 120), v4: antigas.filter((x) => x.perfil === id) }));
const tipos = (x: AuditadaLadeira) => new Set(x.marcos.map((e) => e.tipo));
/** Uma jogada só, de um responsável só, que vai do arremesso ao carro e do carro ao fogo. */
const cadeia = (x: AuditadaLadeira) => x.jogadas.find((j) => j.tipos.includes('jogou') && j.tipos.includes('capotou') && j.tipos.includes('explodiu') && (j.tipos.includes('queda-alta') || j.tipos.includes('caiu-no-carro')));
const FATOS: [string, (x: AuditadaLadeira) => boolean][] = [
  ['Alguém é arremessado', (x) => x.jogados > 0], ['Vidraça quebra', (x) => x.vidros > 0], ['Alguém cai de um andar', (x) => x.quedasAltas > 0 || x.noCarro > 0], ['Alguém rola a escada', (x) => x.rolaram > 0], ['Alguém cai em cima de um carro', (x) => x.noCarro > 0],
  ['Cadeira de rodas ou carrinho pega alguém', (x) => x.rodadas > 0], ['Atropelamento', (x) => x.atropelamentos > 0], ['Carro capota', (x) => x.capotagens > 0], ['Explosão', (x) => x.explosoes > 0], ['Incêndio', (x) => x.incendios > 0], ['Bombeiros vêm', (x) => tipos(x).has('bombeiros')], ['Bombeiro perde a mangueira', (x) => tipos(x).has('mangueira-solta')],
  ['Cadeia inteira: arremesso, queda, capotamento e explosão', (x) => !!cadeia(x)],
];
const conta = (r: AuditadaLadeira[], f: (x: AuditadaLadeira) => boolean) => (r.length ? `${r.filter(f).length} de ${r.length}` : '–');
const comCadeia = rodadas.filter(cadeia), erros = rodadas.filter((x) => x.erro), presos = rodadas.flatMap((x) => x.travados.map((t) => ({ x, t }))), igual = rodadas.filter((x) => x.revisao === 'igual').length, curta = rodadas.filter((x) => x.revisao === 'curta').length;
const linha = (nome: string, r: { env: number; mortos: number; moradores: number; t: number }[], vivos: string) => [nome, String(r.length), pct(med(r.map((x) => x.env / x.moradores))), pct(med(r.map((x) => x.mortos / x.moradores))), vivos, rel(med(r.map((x) => x.t))), rel(Math.max(...r.map((x) => x.t)))];
const vivos = (r: { mortos: number; moradores: number }[]) => String(med(r.map((x) => x.moradores - x.mortos)));
const NOMES: Record<string, string> = { jogados: 'arremesso', noCarro: 'queda em cima do carro', quedasAltas: 'queda de um andar', rolaram: 'alguém rola a escada', capotagens: 'capotamento', explosoes: 'explosão', rodadas: 'atropelo pela cadeira', chamas: 'incêndio', molhados: 'jato em alguém' };
const DEMO: Record<Ensaio, string> = { janela: 'Da janela para o carro', escada: 'Escada abaixo', cadeira: 'Cadeira de rodas na descida', incendio: 'Botijão e bombeiros' };
const outros = [40, 146].map((n) => ({ n, r: rodadas.filter((x) => x.moradores === n) })).filter((x) => x.r.length);

const pagina = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bapo Torano · Relatório da ladeira</title><style>${ESTILO}</style></head><body><main>
<h1>Relatório da ladeira</h1>
<p>Versão ${esc(versao)}. ${rodadas.length} rodadas normais simuladas até o fim. Nenhum acidente foi provocado nelas. Clique num link para abrir aquela rodada no jogo; <b>Ladeira.html</b> precisa estar na mesma pasta.</p>
<h2>Rodadas para abrir primeiro</h2>
<ul class="casos">${ESCOLHIDAS.map((e) => `<li><a href="Ladeira.html${esc(e.codigo.slice(e.codigo.indexOf('#')))}" target="_blank" rel="noopener">${esc(e.titulo)}</a><span>${esc(e.repare)}</span></li>`).join('')}</ul>
<h2>O que acontece sozinho</h2>
<p>Em quantas rodadas normais, com 120 moradores, cada coisa aconteceu pelo menos uma vez.</p>
${tabela(['Acontecimento', ...grupos.map((g) => g.nome)], FATOS.map(([nome, f]) => [nome, ...grupos.map((g) => conta(g.r, f))]))}
<h2>A cadeia inteira em rodada normal</h2>
<p>Alguém é arremessado, cai de um andar, um carro capota e explode, tudo ligado ao mesmo responsável pela própria simulação. Aconteceu em ${comCadeia.length} de ${rodadas.length} rodadas.</p>
<ul class="casos">${comCadeia.map((x) => { const j = cadeia(x)!; return `<li>${link(x.endereco, Math.max(0, j.inicio - 3), `Rodada ${x.s}, ${PERFIS.find((p) => p[0] === x.perfil)![1].toLowerCase()}`)}<span>${esc(j.titulo)}, de ${rel(j.inicio)} a ${rel(j.fim)}${x.moradores === 120 ? '' : `, com ${x.moradores} moradores`}</span></li>`; }).join('')}</ul>
<h2>Demonstrações provocadas</h2>
<p>Aqui a rodada começa armada: o jogo escolhe quem, onde e quando. A física é a mesma e o resultado pode falhar. Estes números não entram nos de cima, e a rodada não soma pontos.</p>
${tabela(['Demonstração', 'Sementes testadas', 'Em quantas aconteceu'], (Object.keys(DEMO) as Ensaio[]).filter((k) => provocadas[k]).map((k) => { const p = provocadas[k], d = DEMONSTRACOES[k]; return [`${DEMO[k]} <small>o botão do jogo usa a semente ${d.semente}, escolhida porque a cena se completa</small>`, String(p.sementes), Object.entries(p.rodadasComPeloMenosUm).filter(([, n]) => n > 0).map(([c, n]) => `${NOMES[c] ?? c} ${n}`).join(', ') + (p.cadeiaCompleta === undefined ? '' : `. Cadeia inteira até o incêndio: ${p.cadeiaCompleta}`)]; }))}
<h2>Tamanho da briga, comparado com o quarteirão da versão 4</h2>
${tabela(['Modo e mapa', 'Rodadas', 'Entraram na briga', 'Eliminados', 'Sobreviventes', 'Duração', 'Mais longa'], grupos.flatMap((g) => [linha(`${g.nome} <small>ladeira</small>`, g.r, vivos(g.r)), ...(g.v4.length ? [linha(`${g.nome} <small>quarteirão, versão 4</small>`, g.v4, vivos(g.v4))] : [])]))}
<p class="nota">Medianas com 120 moradores. Na versão 4 nenhum carro capotou em ${antigas.length} rodadas destes modos.</p>
${outros.length ? tabela(['Caos médio e intenso com outra população', 'Rodadas', 'Entraram na briga', 'Eliminados', 'Sobreviventes', 'Duração', 'Mais longa'], outros.map((o) => linha(`${o.n} moradores`, o.r, vivos(o.r)))) : ''}
<h2>Defeitos procurados</h2>
${tabela(['O que foi conferido', 'Resultado'], [['Regras que nunca podem quebrar, a cada passo', erros.length ? `${erros.length} rodadas com erro` : 'nenhum erro'], ['Rodada que não termina em 8 minutos', rodadas.some((x) => x.t < 0) ? 'há casos' : 'nenhuma'], ['Voltar no tempo e seguir de novo por 15 s', `${igual} iguais, ${rodadas.length - igual - curta} diferentes, ${curta} curtas demais para conferir`], ['Gente andando sem sair do lugar por mais de 8 s', presos.length ? presos.map(({ x, t }) => link(x.endereco, t.t - 8, `rodada ${x.s}, ${esc(t.quem)}`)).join(', ') : 'nenhum caso'], ['Passos conferidos', rodadas.reduce((s, x) => s + x.passos, 0).toLocaleString('pt-BR')]])}
<h2>Todas as rodadas</h2>
<details><summary>Abrir a tabela com ${rodadas.length} rodadas</summary>${tabela(['Rodada', 'Modo', 'Moradores', 'Entraram', 'Eliminados', 'Duração', 'Maior jogada'], rodadas.map((x) => [link(x.endereco, 0, String(x.s)), PERFIS.find((p) => p[0] === x.perfil)![1], String(x.moradores), String(x.env), String(x.mortos), rel(x.t), x.jogadas[0] ? link(x.endereco, Math.max(0, x.jogadas[0].inicio - 3), esc(x.jogadas[0].titulo)) : 'nenhuma']))}</details>
</main><div id="dica" hidden></div><script>${SCRIPT}</script></body></html>`;
writeFileSync(new URL('../../Relatorio-da-Ladeira.html', import.meta.url), pagina);
console.log(`Relatorio-da-Ladeira.html: ${rodadas.length} rodadas, ${erros.length} erros, ${presos.length} presos, cadeia inteira em ${comCadeia.length}`);
for (const [nome, f] of FATOS) console.log(nome.padEnd(58), grupos.map((g) => conta(g.r, f)).join(' | '));
for (const g of grupos) for (const [n, r] of [['v5', g.r], ['v4', g.v4]] as const) if (r.length) console.log(linha(`${g.nome} ${n}`, r, vivos(r)).join(' | '));
