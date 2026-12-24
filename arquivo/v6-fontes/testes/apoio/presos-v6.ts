// Quem ficou andando sem sair do lugar numa rodada da briga nova, e em que situação. Uso: node testes/apoio/presos-v6.ts <semente...>
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { Fiscal } from './fiscal.ts';
import { emParalelo } from './paralelo.ts';

function ver(s: number): string {
  const m = criarMundo(rodadaPadrao('ladeira', s)), f = new Fiscal(m), linhas: string[] = []; let n = 0;
  while (m.fase !== 'fim' && m.t < 300) { f.passo(); while (n < f.travados.length) { const k = f.travados[n++], p = m.pessoas[k.quem], a = p.alvo >= 0 ? m.pessoas[p.alvo] : null; linhas.push(`  ${m.t.toFixed(1)} ${p.nome} ${p.estado} em ${p.x.toFixed(1)},${p.z.toFixed(1)} y ${p.y.toFixed(1)}; alvo ${a ? `${a.nome} ${a.estado} em ${a.x.toFixed(1)},${a.z.toFixed(1)} y ${a.y.toFixed(1)}` : 'ninguém'}`); } }
  return `${s}: ${linhas.length} em ${m.t.toFixed(0)} s\n${linhas.join('\n')}`;
}
if (isMainThread) for (const x of await emParalelo<number, string>(new URL(import.meta.url), process.argv.slice(2).map(Number))) console.log(x);
else parentPort!.postMessage((workerData.itens as number[]).map(ver));
