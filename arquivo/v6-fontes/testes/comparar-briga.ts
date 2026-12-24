// Lotes pareados: as mesmas sementes com dois ou mais jeitos de brigar. Uso: node testes/comparar-briga.ts <quantas> <primeira semente> [lado=ajuste:valor,ajuste:valor ...] [--gravar=nome]
// Sem lados, compara a v5 intensa com tiros e a v6. Todo lado parte do Caos intenso com tiros, então só o que está escrito muda.
import { mkdirSync, writeFileSync } from 'node:fs';
import { ajustar, NOMES_AJUSTE } from '../src/jogo/endereco.ts';
import type { Ajustes } from '../src/sim/parametros.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { emParalelo } from './apoio/paralelo.ts';
import type { CasoRaioX, RaioX } from './apoio/raio-x.ts';

const soltos = process.argv.slice(2).filter((a) => !a.startsWith('--')), [n = '40', de = '1', ...pedidos] = soltos, gravar = process.argv.find((a) => a.startsWith('--gravar='))?.split('=')[1];
const base = (): Ajustes => ({ ...doPerfil('intenso'), tiroteio: 1 });
const lados = (pedidos.length ? pedidos : ['v5=']).map((p) => {
  const [nome, resto = ''] = p.split('='), a = base(); for (const par of resto.split(',').filter(Boolean)) { const [k, v] = par.split(':') as [keyof Ajustes, string]; if (!NOMES_AJUSTE.includes(k)) throw new Error(`Ajuste desconhecido: ${k}`); a[k] = ajustar(k, +v); }
  return { nome, ajustes: a };
});
const casos = lados.flatMap((l) => Array.from({ length: +n }, (_, i): CasoRaioX => ({ s: +de + i, ajustes: l.ajustes })));
const tudo = await emParalelo<CasoRaioX, RaioX>(new URL('./apoio/raio-x.ts', import.meta.url), casos), por = lados.map((l, i) => ({ nome: l.nome, r: tudo.slice(i * +n, (i + 1) * +n) }));

const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0), mediana = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1] ?? 0;
type Linha = [nome: string, f: (r: RaioX[]) => string];
const m = (f: (x: RaioX) => number, casas = 1, escala = 1) => (r: RaioX[]) => (media(r.map(f)) * escala).toFixed(casas), md = (f: (x: RaioX) => number, casas = 1, escala = 1) => (r: RaioX[]) => (mediana(r.map(f)) * escala).toFixed(casas), soma = (f: (x: RaioX) => number) => (r: RaioX[]) => String(r.reduce((s, x) => s + f(x), 0)), rod = (f: (x: RaioX) => boolean) => (r: RaioX[]) => `${((r.filter(f).length / r.length) * 100).toFixed(0)}%`;
const LINHAS: Linha[] = [
  ['rodadas com briga', rod((x) => x.brigou)], ['envolvidos, média %', m((x) => x.env, 0, 100)], ['envolvidos, mediana %', md((x) => x.env, 0, 100)], ['envolvidos que estrearam fora do bar, média %', m((x) => x.envFora, 0, 100)], ['contatos fora do bar %', m((x) => x.foraDoBar, 0, 100)], ['regiões com estreia', m((x) => x.regioes)], ['regiões com 3+ estreias', m((x) => x.regioes3)], ['primeira estreia fora do bar, s (mediana de quem saiu)', (r) => mediana(r.filter((x) => x.saiuEm >= 0).map((x) => x.saiuEm)).toFixed(0)],
  ['briga dura, s (média)', m((x) => x.dura, 0)], ['contatos por rodada', m((x) => x.contatos, 0)], ['contatos por minuto de briga', m((x) => x.porMinuto)], ['intervalo médio, s', m((x) => x.buracoMedio, 2)], ['intervalo p90, s', m((x) => x.buraco90, 2)], ['maior intervalo, s (mediana)', md((x) => x.maiorBuraco)], ['tempo da briga em buracos de 3 s+ %', m((x) => x.semContato3, 0, 100)],
  ['focos, média', m((x) => x.focosMedia, 2)], ['focos, máximo', m((x) => x.maisFocos)], ['brigões ao mesmo tempo', m((x) => x.hostisMedia)], ['brigões parados esperando %', m((x) => x.parados, 0, 100)], ['s com 2+ em volta de um caído', m((x) => x.emTorno)], ['maior pilha em 1,2 m', m((x) => x.maiorPilha)], ['pilha média', m((x) => x.pilhaMedia, 2)],
  ['duelos', m((x) => x.duelos)], ['duelos de um golpe só %', (r) => ((100 * r.reduce((s, x) => s + x.duelosDe1, 0)) / r.reduce((s, x) => s + x.duelos, 1)).toFixed(0)], ['duelos com os dois batendo %', (r) => ((100 * r.reduce((s, x) => s + x.trocados, 0)) / r.reduce((s, x) => s + x.duelos, 1)).toFixed(0)], ['duelos com mais de um tipo de golpe %', (r) => ((100 * r.reduce((s, x) => s + x.variados, 0)) / r.reduce((s, x) => s + x.duelos, 1)).toFixed(0)], ['contatos por duelo', m((x) => x.trocaMedia, 2)], ['golpe mais repetido %', m((x) => x.repetido, 0, 100)],
  ['golpes no vazio', m((x) => x.vazios)], ['vazios seguidos da mesma pessoa', m((x) => x.vaziosSeguidos)], ['perseguições sem encostar %', (r) => ((100 * r.reduce((s, x) => s + x.cacas.semGolpe, 0)) / r.reduce((s, x) => s + x.cacas.total, 1)).toFixed(0)],
  ['mortes', m((x) => x.mortes)], ['mortes de tiro', m((x) => x.deTiro)], ['tiros', m((x) => x.tiros)], ['baleados', m((x) => x.baleados)], ['desmaios', m((x) => x.apagoes)],
  ['capotagens, total', soma((x) => x.capotagens)], ['explosões, total', soma((x) => x.explosoes)], ['atropelamentos, total', soma((x) => x.atropelamentos)], ['incêndios, total', soma((x) => x.incendios)], ['caíram no carro, total', soma((x) => x.noCarro)], ['despencaram, total', soma((x) => x.despencaram)], ['rolaram, total', soma((x) => x.rolaram)], ['jogados, total', soma((x) => x.jogados)],
  ['rodada, s (média)', m((x) => x.duracao, 0)], ['gente presa', soma((x) => x.travados)], ['erros', soma((x) => (x.erro ? 1 : 0))], ['ms por passo', m((x) => x.ms, 2)],
];
const larg = 54; console.log(''.padEnd(larg), ...por.map((l) => l.nome.padStart(11))); for (const [nome, f] of LINHAS) console.log(nome.padEnd(larg), ...por.map((l) => f(l.r).padStart(11)));
const somar = (r: RaioX[], f: (x: RaioX) => Record<string, number>) => { const o: Record<string, number> = {}; for (const x of r) for (const [k, v] of Object.entries(f(x))) o[k] = (o[k] ?? 0) + v; const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${((v / t) * 100).toFixed(0)}%`).join(', '); };
const NOMES = ['bar', 'padaria', 'oficina', 'mercadinho', 'largo', 'mirante', 'escada', 'pátio', 'feira', 'praça', 'calç.cima', 'calç.baixo', 'rua'];
for (const l of por) { console.log(`\n${l.nome}\n  tempo dos brigões: ${somar(l.r, (x) => x.uso)}\n  a briga de cada um acaba: ${somar(l.r, (x) => x.fim)}\n  golpes: ${somar(l.r, (x) => x.golpes)}\n  mortes por: ${somar(l.r, (x) => x.causas)}\n  chega em: ${NOMES.map((q, i) => `${q} ${((l.r.filter((x) => x.chegou[i] >= 0).length / l.r.length) * 100).toFixed(0)}%`).join(', ')}`); for (const x of l.r.filter((y) => y.erro)) console.log(`  ERRO ${x.s}: ${x.erro}`); }
if (gravar) { const pasta = new URL('../medicoes/v6/', import.meta.url); mkdirSync(pasta, { recursive: true }); writeFileSync(new URL(`${gravar}.json`, pasta), JSON.stringify(por.map((l, i) => ({ nome: l.nome, ajustes: lados[i].ajustes, rodadas: l.r })))); }
