// Escreve ../arquivo/versoes-antigas/Relatorio-da-briga-v6.html a partir de medicoes/v6/conferencia-101-140.json, o lote pareado com sementes que não serviram para calibrar. Uso: node testes/relatorio.ts
// O relatório da versão 5 é feito por arquivo/v5-fontes e fica como está.
import { readFileSync, writeFileSync } from 'node:fs';
import { escreverEndereco } from '../src/jogo/endereco.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { rodadaPadrao } from '../src/jogo/partida.ts';
import type { Ajustes } from '../src/sim/parametros.ts';
import type { RaioX } from './apoio/raio-x.ts';
import { ESTILO } from './apoio/relatorio-pagina.ts';

const lote = JSON.parse(readFileSync(new URL('../medicoes/v6/conferencia-101-140.json', import.meta.url), 'utf8')) as { nome: string; ajustes: Ajustes; rodadas: RaioX[] }[];
/** Uma rodada interrompida por regra quebrada não tem fim nem total: o par sai das contas dos dois lados e é citado à parte. */
const quebradas = new Set(lote.flatMap((l) => l.rodadas.filter((x) => x.erro).map((x) => x.s))), [v5, v6] = lote.map((l) => ({ ...l, rodadas: l.rodadas.filter((x) => !quebradas.has(x.s)) }));
const n = v5.rodadas.length, esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'), num = (v: number, c = 0) => v.toFixed(c).replace('.', ',');
const media = (r: RaioX[], f: (x: RaioX) => number) => r.reduce((s, x) => s + f(x), 0) / r.length, mediana = (r: RaioX[], f: (x: RaioX) => number) => { const v = r.map(f).sort((a, b) => a - b); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; };
const NOMES = ['Bar', 'Padaria', 'Oficina', 'Mercadinho', 'Largo', 'Mirante', 'Escada', 'Pátio da bica', 'Feira', 'Praça', 'Calçada de cima', 'Calçada de baixo', 'Rua'];
const tabela = (cab: string[], linhas: string[][]) => `<div class="rola"><table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr><th>${l[0]}</th>${l.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
type F = (x: RaioX) => number;
const par = (nome: string, f: (r: RaioX[]) => string) => [nome, f(v5.rodadas), f(v6.rodadas)], m = (f: F, c = 0, depois = '') => (r: RaioX[]) => num(media(r, f), c) + depois, soma = (f: F) => (r: RaioX[]) => String(r.reduce((s, x) => s + f(x), 0));
/** Em quantas das rodadas a mesma semente melhorou, piorou ou ficou igual. */
const duelo = (f: F) => { let a = 0, b = 0; v5.rodadas.forEach((x, i) => { const d = f(v6.rodadas[i]) - f(x); if (d > 1e-9) a++; else if (d < -1e-9) b++; }); return `${a} subiram, ${b} caíram`; };
const CAB = ['Média por rodada', 'Briga da v5', 'Briga da v6'], link = (s: number, a: Ajustes, t: number, texto: string) => `<a target="bapo" href="Ladeira-v6.html${esc(escreverEndereco({ ...rodadaPadrao('ladeira', s), ajustes: a }))}${t > 0 ? `&amp;t=${Math.floor(t)}` : ''}">${texto}</a>`;
const contato = (r: RaioX[]) => (100 * r.reduce((s, x) => s + x.trocados, 0)) / r.reduce((s, x) => s + x.duelos, 1);

const pagina = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bapo Torano · A briga da versão 6</title><style>${ESTILO}</style></head><body><main>
<h1>A briga da versão 6</h1>
<p>${n} das ${lote[0].rodadas.length} sementes de ${lote[0].rodadas[0].s} a ${lote[0].rodadas.at(-1)!.s}, cada uma jogada duas vezes: com a briga da versão 5 e com a da versão 6. Nos dois lados é Caos intenso, tiros ligados e 120 moradores, então a troca de padrão não conta como melhoria. Os golpes e o espalhamento foram calibrados em outras sementes. Depois de ver a primeira metade deste lote, só mudei duas coisas, ligadas a gente entalada: quando quem separa desiste e quando quem foge para. O lote inteiro foi refeito com a regra final.</p>
<p>Os números dizem que a briga ficou mais variada e mais espalhada. Não dizem se ficou mais divertida. Isso é com você.</p>
<h2>Espalhamento</h2>
${tabela(CAB, [par('Moradores que entraram na briga', m((x) => x.env * 100, 0, '%')), par('Estrearam fora do bar, entre todos', m((x) => x.envFora * 100, 0, '%')), par('Golpes fora do bar', m((x) => x.foraDoBar * 100, 0, '%')), par('Lugares do mapa onde alguém entrou na briga, de 13', m((x) => x.regioes, 1)), par('Focos ao mesmo tempo', m((x) => x.focosMedia, 1)), par('Segundos até sair do bar, mediana', (r) => num(mediana(r.filter((x) => x.saiuEm >= 0), (x) => x.saiuEm)))])}
<p class="nota">Na mesma semente, a parcela de envolvidos: ${duelo((x) => x.env)}. Há sempre um incidente só, e cada pessoa que entra tem um motivo registrado.</p>
<h3>Em quantas rodadas a briga chegou</h3>
${tabela(['Lugar', 'Briga da v5', 'Briga da v6'], NOMES.map((q, i) => par(q, (r) => `${num((100 * r.filter((x) => x.chegou[i] >= 0).length) / r.length)}%`)))}
<h2>Troca de golpes</h2>
${tabela(CAB, [par('Contatos por minuto de briga', m((x) => x.porMinuto)), par('Contatos em cada duelo', m((x) => x.trocaMedia, 1)), par('Duelos em que os dois batem', (r) => `${num(contato(r))}%`), par('Peso do golpe mais repetido', m((x) => x.repetido * 100, 0, '%')), par('Golpes no vazio', m((x) => x.vazios)), par('Golpes no vazio seguidos da mesma pessoa', m((x) => x.vaziosSeguidos, 1)), par('Segundos com gente parada em volta de um caído', m((x) => x.emTorno, 1)), par('Intervalo médio entre contatos, em segundos', m((x) => x.buracoMedio, 2)), par('Maior intervalo sem contato, em segundos, mediana', (r) => num(mediana(r, (x) => x.maiorBuraco), 1)), par('Maior bolo de gente, em 1,2 m', m((x) => x.maiorPilha, 1))])}
<h2>Preço e acidentes</h2>
${tabela(CAB, [par('Duração da briga, em segundos', m((x) => x.dura)), par('Duração da rodada, em segundos', m((x) => x.duracao)), par('Eliminados', m((x) => x.mortes)), par('Desmaios', m((x) => x.apagoes, 1)), par('Tiros disparados', m((x) => x.tiros, 1)), par('Eliminados por tiro', m((x) => x.deTiro, 1))])}
${tabela([`Total nas ${n} rodadas`, 'Briga da v5', 'Briga da v6'], [par('Capotamentos', soma((x) => x.capotagens)), par('Explosões', soma((x) => x.explosoes)), par('Incêndios', soma((x) => x.incendios)), par('Atropelamentos', soma((x) => x.atropelamentos)), par('Quedas em cima de carro', soma((x) => x.noCarro)), par('Quedas de um andar', soma((x) => x.despencaram)), par('Tombos na escada', soma((x) => x.rolaram)), par('Arremessos', soma((x) => x.jogados))])}
<h2>Defeitos procurados</h2>
${tabela(['O que foi conferido', 'Briga da v5', 'Briga da v6'], [['Rodadas com regra quebrada', ...lote.map((l) => String(l.rodadas.filter((x) => x.erro).length))], par('Gente andando sem sair do lugar por mais de 8 s', soma((x) => x.travados)), par('Rodadas sem fim em 8 minutos', (r) => String(r.filter((x) => x.duracao < 0 || x.duracao > 480).length))])}
${lote[0].rodadas.filter((x) => x.erro).map((x) => `<p class="nota">Na v5, rodada ${x.s}: ${esc(x.erro)}. É um defeito que já existia, e foi mantido na opção "briga da v5" para as rodadas antigas saírem iguais. Como a conferência parou ali, esse par ficou fora das médias dos dois lados.</p>`).join('')}
<h2>Rodadas para abrir</h2>
<ul class="casos">${ESCOLHIDAS.filter((e) => e.codigo.includes('briga=1')).map((e) => `<li><a target="bapo" href="Ladeira-v6.html${esc(e.codigo.slice(e.codigo.indexOf('#')).replace(/&conf=\w+$/, ''))}">${esc(e.titulo)}</a><span>${esc(e.repare)}</span></li>`).join('')}</ul>
<h2>Todas as sementes</h2>
<details><summary>Abrir a tabela, com link para os dois lados</summary>${tabela(['Rodada', 'Envolvidos v5', 'Envolvidos v6', 'Lugares v5', 'Lugares v6', 'Eliminados v5', 'Eliminados v6', 'Abrir'], v5.rodadas.map((x, i) => { const y = v6.rodadas[i]; return [String(x.s), `${num(x.env * 100)}%`, `${num(y.env * 100)}%`, String(x.regioes), String(y.regioes), String(x.mortes), String(y.mortes), `${link(x.s, v5.ajustes, 0, 'briga da v5')} · ${link(x.s, v6.ajustes, 0, 'briga da v6')}`]; }))}</details>
</main></body></html>`;
writeFileSync(new URL('../../arquivo/versoes-antigas/Relatorio-da-briga-v6.html', import.meta.url), pagina); console.log(`Relatorio-da-briga-v6.html: ${n} pares`);
const txt = pagina.replace(/<style>[\s\S]*?<\/style>/, '').split('<h2>Rodadas para abrir')[0].replace(/<\/tr>|<\/h\d>|<\/p>/g, '\n').replace(/<\/t[hd]>/g, ' | ').replace(/<[^>]+>/g, ''); if (process.argv.includes('--texto')) console.log(txt);
