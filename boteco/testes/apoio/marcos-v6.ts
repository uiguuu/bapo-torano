// Linha do tempo resumida de rodadas da briga nova: chegadas em cada lugar, acidentes, tiros longos e ritmo de contatos a cada 10 s. Uso: node testes/apoio/marcos-v6.ts <semente...>
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { emParalelo } from './paralelo.ts';
const CONTATO = new Set<string>(['golpe', 'impacto', 'bloqueou', 'agarrou', 'jogou', 'tiro-acertou', 'rodas-atropelou']);
const NOMES = ['bar', 'padaria', 'oficina', 'mercadinho', 'largo', 'mirante', 'escada', 'pátio', 'feira', 'praça', 'calç.cima', 'calç.baixo', 'rua'], GRANDES = new Set(['vidro', 'despencou', 'caiu-no-carro', 'capotou', 'explodiu', 'atropelou', 'incendio', 'rolou', 'rodas-atropelou', 'tiro-acertou', 'tiro']);
function ver(s: number): string {
  const m = criarMundo(rodadaPadrao('ladeira', s)), chegou = new Map<number, number>(), marcos: string[] = [], ritmo: number[] = [], tipos = new Map<string, number[]>(), tl = (t: number) => t.toFixed(0);
  while (m.fase !== 'fim' && m.t < 300) { m.passo(); for (const e of m.drenar()) { if (e.tipo === 'entrou' && !chegou.has(e.regiao)) chegou.set(e.regiao, e.t); if (CONTATO.has(e.tipo)) ritmo[Math.floor(e.t / 10)] = (ritmo[Math.floor(e.t / 10)] ?? 0) + 1; if (GRANDES.has(e.tipo)) marcos.push(`${tl(e.t)} ${e.tipo}@${e.x.toFixed(0)},${e.z.toFixed(0)}`); if (e.golpe && e.golpe !== 'soco') tipos.set(e.golpe, [...(tipos.get(e.golpe) ?? []), +tl(e.t)]); } }
  return `== ${s}, ${tl(m.t)} s\n chega: ${[...chegou].map(([r, t]) => `${NOMES[r]} ${tl(t)}`).join(', ')}\n ritmo/10s: ${Array.from(ritmo, (v) => v ?? 0).join(' ')}\n ${marcos.join(' | ')}\n cadeirada ${tipos.get('cadeirada')?.join(' ')}; contra ${tipos.get('contra')?.slice(0, 14).join(' ')}; voadora ${tipos.get('voadora')?.slice(0, 14).join(' ')}`;
}
if (isMainThread) for (const x of await emParalelo<number, string>(new URL(import.meta.url), process.argv.slice(2).map(Number))) console.log(x);
else parentPort!.postMessage((workerData.itens as number[]).map(ver));
