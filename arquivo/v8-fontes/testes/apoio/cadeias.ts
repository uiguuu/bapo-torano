// Procura demonstrações em que uma jogada só, de um autor só, passa por todos os passos pedidos. Uso: node testes/apoio/cadeias.ts <ensaio> <perfil> <de> <quantas> <passo,passo,...> [até, em s]
// Na janela, com as mesmas sementes do provocada.ts, guarda também a contagem da cadeia inteira.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { jogadas } from '../../src/jogo/cadeia.ts';
import { Cronica } from '../../src/jogo/cronica.ts';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Ensaio } from '../../src/sim/ensaio.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import { emParalelo } from './paralelo.ts';

interface Item { s: number; ensaio: Ensaio; perfil: Perfil['id']; quer: string[]; ate: number }
function achar({ s, ensaio, perfil, quer, ate }: Item) {
  const m = criarMundo({ ...rodadaPadrao('ladeira', s), ajustes: doPerfil(perfil), ensaio }), c = new Cronica(); while (m.t < ate && m.fase !== 'fim') { m.passo(); c.anotar(m.tick, m.drenar()); }
  const j = jogadas(c.eventos).find((x) => quer.every((q) => x.passos.some((p) => p.tipo === q))); return j ? { s, passos: j.passos.map((p) => `${p.t.toFixed(1)} ${p.tipo}`).join(', ') } : null;
}
if (!isMainThread) parentPort!.postMessage((workerData.itens as Item[]).map(achar));
else {
  const [ensaio, perfil, de, n, quer, ate = '60'] = process.argv.slice(2);
  const r = await emParalelo<Item, ReturnType<typeof achar>>(new URL(import.meta.url), Array.from({ length: +n }, (_, i) => ({ s: +de + i, ensaio: ensaio as Ensaio, perfil: perfil as Perfil['id'], quer: quer.split(','), ate: +ate })));
  const boas = r.filter((x) => x !== null), arq = new URL('../../medicoes/v7/provocadas.json', import.meta.url);
  if (ensaio === 'janela' && quer.includes('capotou') && existsSync(arq)) { const g = JSON.parse(readFileSync(arq, 'utf8')); if (g.janela?.sementes === +n) { g.janela.cadeiaCompleta = boas.length; writeFileSync(arq, JSON.stringify(g, null, 1)); } }
  console.log(`${boas.length} de ${n}`); for (const x of boas.slice(0, 12)) console.log(`  ${x.s}: ${x.passos}`);
}
