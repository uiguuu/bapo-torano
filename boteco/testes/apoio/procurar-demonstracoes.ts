// Depois de uma mudança nas regras, procura sementes em que cada demonstração se completa e, nas rodadas comuns, as que os testes de cadeia pedem.
// Uso: node testes/apoio/procurar-demonstracoes.ts [quantas sementes] [de] [janela,escada,cadeira,incendio,comum]
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Cronica } from '../../src/jogo/cronica.ts';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Ensaio } from '../../src/sim/ensaio.ts';
import type { Evento } from '../../src/sim/tipos.ts';
import { jogadas } from './cadeia.ts';
import { ATE, CONFERE, demonstracao } from './demonstracoes.ts';
import { emParalelo } from './paralelo.ts';
import type { Perfil } from './perfis.ts';

interface Item { s: number; ensaio: Ensaio | null; perfil?: Perfil }
function ver({ s, ensaio, perfil }: Item): string {
  if (!ensaio) return comum(s);
  const m = criarMundo(demonstracao(ensaio, s, perfil)), ev: Evento[] = [];
  while (m.t < ATE[ensaio] && m.fase !== 'fim') { m.passo(); ev.push(...m.drenar()); }
  try { CONFERE[ensaio](m, ev); return `${ensaio} ${perfil} ${s}`; } catch { return ''; }
}
/** Batida depois do resultado, e os tipos da melhor jogada da rodada. */
function comum(s: number): string {
  const m = criarMundo(rodadaPadrao('ladeira', s)), c = new Cronica(); while (m.fase !== 'fim') { m.passo(); c.anotar(m.tick, m.drenar()); }
  const fim = m.t, j = jogadas(c.eventos)[0], tipos = j ? [...new Set(j.passos.map((p) => p.tipo))] : []; let bateu = 0;
  for (let i = 0; i < 600; i++) { m.passo(); bateu += m.drenar().filter((e) => e.tipo === 'colidiu').length; }
  return `${bateu ? `bateu depois do fim ${s} | ` : ''}${tipos.length > 6 ? `cadeia ${s} fim ${fim.toFixed(0)} jogada até ${j.fim.toFixed(0)}: ${tipos.join(' ')}` : ''}`;
}
if (!isMainThread) parentPort!.postMessage((workerData.itens as Item[]).map(ver));
else {
  const [n = '40', de = '1', quais = 'janela,escada,cadeira,incendio,comum'] = process.argv.slice(2);
  const PERFIL: Record<string, Perfil> = { janela: 'intenso', escada: 'intenso', cadeira: 'rapido', incendio: 'medio' };
  const casos = Array.from({ length: +n }, (_, i) => quais.split(',').map((q): Item => ({ s: +de + i, ensaio: q === 'comum' ? null : (q as Ensaio), perfil: PERFIL[q] }))).flat();
  for (const x of (await emParalelo<Item, string>(new URL(import.meta.url), casos, {}, 4)).filter(Boolean).sort()) console.log(x);
}
