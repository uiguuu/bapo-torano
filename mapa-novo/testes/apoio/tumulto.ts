// Onde e quando a briga fica mais lotada: gente brigando num raio de 4,5 m, sustentada por 6 s. Uso: node testes/apoio/tumulto.ts <semente...>
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { hostil } from '../../src/sim/estados.ts';
import { emParalelo } from './paralelo.ts';
interface T { s: number; t: number; x: number; z: number; n: number }
function ver(s: number): T {
  const m = criarMundo(rodadaPadrao('ladeira', s)), l: T[] = [];
  while (m.fase !== 'fim' && m.t < 200) { m.passo(); m.drenar(); if (m.tick % 60) continue; const q = m.pessoas.filter((p) => hostil(p) && p.estado !== 'discutindo'); let b = { x: 0, z: 0, n: 0 }; for (const a of q) { const n = q.filter((o) => Math.hypot(o.x - a.x, o.z - a.z) < 4.5).length; if (n > b.n) b = { x: a.x, z: a.z, n }; } l.push({ s, t: Math.round(m.t), ...b }); }
  let melhor = l[0], valor = 0; for (let i = 0; i + 6 < l.length; i++) { const v = l.slice(i, i + 6).reduce((x, y) => x + (Math.hypot(y.x - l[i].x, y.z - l[i].z) < 4.5 ? y.n : 0), 0) / 6; if (v > valor) { valor = v; melhor = { ...l[i], n: Math.round(v * 10) / 10 }; } } return melhor;
}
if (isMainThread) for (const x of (await emParalelo<number, T>(new URL(import.meta.url), process.argv.slice(2).map(Number))).sort((a, b) => b.n - a.n)) console.log(`${x.s}: ${x.n} brigando em ${x.t} s, perto de ${x.x.toFixed(1)},${x.z.toFixed(1)}`);
else parentPort!.postMessage((workerData.itens as number[]).map(ver));
