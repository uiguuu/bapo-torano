// Procura cenas para a galeria e as capturas: explosões e, em volta dos carros, embarques vistosos, fugas e gente cuspida. Uso: node testes/apoio/procurar-cenas.ts <de> <até>
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { emParalelo } from './paralelo.ts';

function ver(s: number): string[] {
  const m = criarMundo(rodadaPadrao('ladeira', s)), l: string[] = [];
  while (m.fase !== 'fim' && m.t < 150) { m.passo(); for (const e of m.drenar()) {
    const nome = m.pessoas[e.a]?.nome ?? '', aqui = `${s} ${e.t.toFixed(2)} ${e.x.toFixed(1)},${e.z.toFixed(1)}`;
    if (e.tipo === 'explodiu') l.push(`${aqui} EXPLODIU ${e.carro ? 'carro' : 'botijão'}`); if (e.tipo === 'cuspido' || e.tipo === 'capotou' || e.tipo === 'caiu-no-carro') l.push(`${aqui} ${e.tipo} ${nome}`);
    if (e.tipo === 'embarcou' && e.forca) l.push(`${aqui} FUGA ${nome}${m.pessoas.some((q) => q.estado === "ofegante" && q.olhando === e.a && q.tEstado < 0.1) ? " deixou alguém para trás" : ""}`);
    if (e.tipo === 'embarcou' && m.carros.some((c) => c.lugares.filter((i) => i >= 0).length > 2)) l.push(`${aqui} cheio ${nome}`);
  } }
  return l;
}
if (!isMainThread) parentPort!.postMessage((workerData.itens as number[]).map(ver));
else { const [de = 1, ate = 40] = process.argv.slice(2).map(Number); for (const x of await emParalelo<number, string[]>(new URL(import.meta.url), Array.from({ length: ate - de + 1 }, (_, i) => de + i), {}, 4)) if (x.length) console.log(x.join('\n')); }
