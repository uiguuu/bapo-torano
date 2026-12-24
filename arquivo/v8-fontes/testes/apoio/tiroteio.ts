// Compara as mesmas sementes com e sem o tiroteio experimental. Uso: node testes/apoio/tiroteio.ts <quantas> <perfil>
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import { Fiscal } from './fiscal.ts';
import { emParalelo } from './paralelo.ts';
interface Item { s: number; perfil: Perfil['id']; tiros: number }
function correr({ s, perfil, tiros }: Item) {
  const m = criarMundo({ ...rodadaPadrao('ladeira', s), ajustes: { ...doPerfil(perfil), tiroteio: tiros } }), f = new Fiscal(m); let erro = '';
  try { while (m.fase !== 'fim' && m.t < 480) f.passo(); f.final(480); } catch (e) { erro = (e as Error).message.split('\n')[0]; }
  const c = m.contagem; return { s, tiros: c.tiros, baleados: c.baleados, mortes: m.mortes.length, deTiro: m.mortes.filter((x) => x.causa === 'tiro').length, vidros: c.vidros, dura: m.tFim, env: m.registro.length, golpes: c.golpes, explosoes: c.explosoes, erro };
}
if (!isMainThread) parentPort!.postMessage((workerData.itens as Item[]).map(correr));
else {
  const [n = '16', perfil = 'medio'] = process.argv.slice(2), med = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
  const r = await emParalelo<Item, ReturnType<typeof correr>>(new URL(import.meta.url), [0, 1].flatMap((tiros) => Array.from({ length: +n }, (_, i) => ({ s: i + 1, perfil: perfil as Perfil['id'], tiros }))));
  for (const [nome, l] of [['sem', r.slice(0, +n)], ['com', r.slice(+n)]] as const) console.log(nome, JSON.stringify({ tiros: med(l.map((x) => x.tiros)), rodadasComTiro: l.filter((x) => x.tiros).length, baleados: med(l.map((x) => x.baleados)), mortes: med(l.map((x) => x.mortes)), deTiro: l.reduce((s, x) => s + x.deTiro, 0), vidros: l.reduce((s, x) => s + x.vidros, 0), explosoes: l.reduce((s, x) => s + x.explosoes, 0), dura: med(l.map((x) => x.dura)), env: med(l.map((x) => x.env)), golpes: med(l.map((x) => x.golpes)), erros: l.filter((x) => x.erro).map((x) => `${x.s}: ${x.erro}`) }));
}
