import { criarMundo, rodadaPadrao, mundoDeCarga } from './src/jogo/partida.ts';
import { LADEIRA_V7 } from './src/sim/perfis.ts';
import { hostil, vivo } from './src/sim/estados.ts';
const [mapa, n, semente] = [process.argv[2], +process.argv[3], +(process.argv[4] ?? 17)];
const t0 = performance.now(), m = mapa === 'patio' ? mundoDeCarga(semente, n, LADEIRA_V7) : criarMundo({ ...rodadaPadrao('ladeira', semente), moradores: n });
const criar = performance.now() - t0, ts: number[] = []; let pico = 0, soma = 0, k = 0;
const LIM = 60 * 150, ini = performance.now();
while (m.fase !== 'fim' && k < LIM && performance.now() - ini < 60000) { const a = performance.now(); m.passo(); m.drenar(); const d = performance.now() - a; if (k > 300) ts.push(d); k++; if (k % 30 === 0) { const b = m.pessoas.filter(hostil).length; pico = Math.max(pico, b); soma += b; } }
ts.sort((a, b) => a - b); const q = (x: number) => ts[Math.floor(ts.length * x)].toFixed(2);
console.log(`${mapa} ${m.pessoas.length}: passo med ${q(.5)} p95 ${q(.95)} p99 ${q(.99)} pior ${ts.at(-1)!.toFixed(1)} ms | tempo ${(k / 60).toFixed(0)}s fase ${m.fase} | brigando media ${(soma / (k / 30)).toFixed(0)} pico ${pico} | vivos ${m.pessoas.filter(vivo).length} | criar ${criar.toFixed(0)}ms`);
