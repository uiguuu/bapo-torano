// Lista quando e onde certos acontecimentos ocorrem nas rodadas padrão da ladeira. Uso: node testes/apoio/eventos.ts <tipo,tipo> <semente...>
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { emParalelo } from './paralelo.ts';

const [tipos = 'explodiu', ...sementes] = process.argv.slice(2);
function ver(s: number): string {
  const m = criarMundo(rodadaPadrao('ladeira', s)), l: string[] = [], quer = new Set((workerData.tipos as string).split(','));
  while (m.fase !== 'fim' && m.t < 240) { m.passo(); for (const e of m.drenar()) if (quer.has(e.tipo)) l.push(`  ${e.t.toFixed(2)} ${e.tipo}${e.tipo === 'explodiu' ? (e.carro ? ' carro' : ' botijão') : ''} em ${e.x.toFixed(1)},${e.z.toFixed(1)}${e.a >= 0 ? ` ${m.pessoas[e.a]?.nome}` : ''}${e.causa ? ` ${e.causa}` : ''}`); }
  return `${s}: ${l.length} em ${m.t.toFixed(0)} s\n${l.join('\n')}`;
}
if (isMainThread) for (const x of await emParalelo<number, string>(new URL(import.meta.url), sementes.map(Number), { tipos })) console.log(x);
else parentPort!.postMessage((workerData.itens as number[]).map(ver));
