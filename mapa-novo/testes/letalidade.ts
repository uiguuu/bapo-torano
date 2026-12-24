// Distribuição de mortes, desmaios, sobreviventes e pontos em muitas rodadas, e sementes que valem a pena assistir.
// Uso: node testes/letalidade.ts [quantidade] [primeira semente] [letalidade]. Divide o trabalho entre threads.
import os from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Mundo } from '../src/sim/mundo.ts';
import { classificar } from '../src/sim/placar.ts';
import { com } from './apoio/rodar.ts';

function resumo(semente: number, letalidade: number) {
  const m = new Mundo(semente, { ajustes: com({ letalidade }) });
  while (m.fase !== 'fim' && m.t < 300) { m.passo(); m.drenar(); }
  const p = classificar(m.pessoas, m.mortes), v = p.vencedores[0];
  return {
    semente, terminou: m.fase === 'fim', duracao: Math.round(m.t), envolvidos: m.registro.length, mortes: m.mortes.length, desmaios: m.contagem.apagoes, sobreviventes: m.pessoas.length - m.mortes.length,
    semAutor: m.mortes.filter((x) => x.autor < 0).length, causas: m.mortes.map((x) => x.causa), quando: m.mortes.map((x) => Math.round(x.t)),
    vencedores: p.vencedores.map((c) => c.pessoa.nome).join(' e '), pontos: v?.pontos ?? 0, pontuaram: p.ranking.length,
    lider: p.superaramOsVivos.map((c) => `${c.pessoa.nome} ${c.pontos}`).join(', '),
    abatesDoVencedor: v ? v.pessoa.bagunca.feitos.nocaute + v.pessoa.bagunca.feitos.eliminacao : 0,
    parteAbates: v ? (v.pessoa.bagunca.feitos.nocaute * 6 + v.pessoa.bagunca.feitos.eliminacao * 8) / v.pontos : 0,
  };
}
type Linha = ReturnType<typeof resumo>;

if (!isMainThread) { const { de, passo, ate, k } = workerData, r: Linha[] = []; for (let s = de; s < ate; s += passo) r.push(resumo(s, k)); parentPort!.postMessage(r); }
else {
  const [n = 200, s0 = 1, k = 1] = process.argv.slice(2).map(Number), fios = Math.min(6, Math.max(1, os.availableParallelism() - 2));
  const linhas = (await Promise.all(Array.from({ length: fios }, (_, i) => new Promise<Linha[]>((ok, erro) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { de: s0 + i, passo: fios, ate: s0 + n, k } }); w.once('message', ok); w.once('error', erro);
  })))).flat().sort((a, b) => a.semente - b.semente);
  const contar = (f: (l: Linha) => number | string) => { const c: Record<string, number> = {}; for (const l of linhas) c[f(l)] = (c[f(l)] ?? 0) + 1; return c; };
  const faixa = (f: (l: Linha) => number) => { const v = linhas.map(f).sort((a, b) => a - b), em = (q: number) => v[Math.min(v.length - 1, Math.floor(v.length * q))]; return { min: v[0], p10: em(0.1), mediana: em(0.5), p90: em(0.9), max: v[v.length - 1], media: +(v.reduce((s, x) => s + x, 0) / v.length).toFixed(2) }; };
  console.log(`${n} rodadas, sementes ${s0} a ${s0 + n - 1}, letalidade ${k}`);
  console.table({ duracao: faixa((l) => l.duracao), envolvidos: faixa((l) => l.envolvidos), mortes: faixa((l) => l.mortes), desmaios: faixa((l) => l.desmaios), sobreviventes: faixa((l) => l.sobreviventes), pontuaram: faixa((l) => l.pontuaram), 'pontos do 1º': faixa((l) => l.pontos), 'parte de nocaute e morte': faixa((l) => +l.parteAbates.toFixed(2)) });
  console.log('rodadas por número de mortes', contar((l) => l.mortes)); console.log('rodadas por número de desmaios', contar((l) => l.desmaios));
  const causas: Record<string, number> = {}; for (const c of linhas.flatMap((l) => l.causas)) causas[c] = (causas[c] ?? 0) + 1;
  console.log('causas', causas, '| sem autor:', linhas.reduce((s, l) => s + l.semAutor, 0));
  console.log('não terminaram:', linhas.filter((l) => !l.terminou).map((l) => l.semente).join(' ') || 'nenhuma');
  const lista = (t: string, f: (l: Linha) => boolean, d: (l: Linha) => string) => { const v = linhas.filter(f); console.log(`${t}: ${v.length} rodadas\n${v.slice(0, 12).map((l) => `  ${l.semente}: ${d(l)}`).join('\n')}`); };
  lista('Líder eliminado', (l) => !!l.lider, (l) => `${l.lider} | venceu ${l.vencedores} ${l.pontos} | mortes ${l.mortes} | ${l.duracao}s`);
  lista('Empate no topo', (l) => l.vencedores.includes(' e '), (l) => `${l.vencedores} ${l.pontos}`);
  lista('Ninguém pontuou vivo', (l) => !l.pontos, (l) => `mortes ${l.mortes}`);
  lista('Mais mortes', (l) => l.mortes >= Math.max(3, ...linhas.map((x) => x.mortes)) - 1, (l) => `${l.mortes} mortes, ${l.desmaios} desmaios, ${l.causas.join(', ')} | ${l.vencedores} ${l.pontos}`);
}
