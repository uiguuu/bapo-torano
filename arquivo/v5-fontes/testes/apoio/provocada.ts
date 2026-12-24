// Repete uma demonstração com muitas sementes, conta no que deu e soma em medicoes/v5/provocadas.json, separado das rodadas normais. Uso: node testes/apoio/provocada.ts <ensaio> <quantas> [perfil]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Ensaio } from '../../src/sim/ensaio.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import { emParalelo } from './paralelo.ts';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
interface Item { semente: number; ensaio: Ensaio; perfil: Perfil['id'] }
function correr({ semente, ensaio, perfil }: Item) {
  const m = criarMundo({ ...rodadaPadrao('ladeira', semente), ajustes: doPerfil(perfil), ensaio }); let ate = 90; const linha: string[] = [];
  while (m.t < ate) { m.passo(); for (const e of m.drenar()) { if (e.tipo === 'incidente') ate = m.t + (ensaio === 'incendio' ? 80 : 14); if (['incidente', 'agarrou', 'escapuliu', 'jogou', 'vidro', 'caiu-no-carro', 'queda-alta', 'capotou', 'colidiu', 'explodiu', 'atropelou', 'rolou', 'despencou', 'rodas-empurrou', 'rodas-atropelou', 'rodas-bateu', 'rodas-tombou', 'incendio', 'bombeiros', 'mangueira-solta', 'fim'].includes(e.tipo)) linha.push(`${e.t.toFixed(1)} ${e.tipo}${e.carro ? '-carro' : ''} ${e.x.toFixed(1)},${e.z.toFixed(1)}`); } }
  const c = m.contagem; return { semente, jogados: c.jogados, noCarro: c.noCarro, quedasAltas: c.quedasAltas, rolaram: c.rolaram, capotagens: c.capotagens, explosoes: c.explosoes, rodadas: c.rodadas, chamas: c.chamas, molhados: c.molhados, linha };
}
if (!isMainThread) parentPort!.postMessage((workerData.itens as Item[]).map(correr));
else {
  const [ensaio = 'janela', n = '48', perfil = 'intenso'] = process.argv.slice(2);
  const r = await emParalelo<Item, ReturnType<typeof correr>>(new URL(import.meta.url), Array.from({ length: +n }, (_, i) => ({ semente: i + 1, ensaio: ensaio as Ensaio, perfil: perfil as Perfil['id'] })));
  const arq = new URL('../../medicoes/v5/provocadas.json', import.meta.url), CONTAS = ['jogados', 'noCarro', 'quedasAltas', 'rolaram', 'capotagens', 'explosoes', 'rodadas', 'chamas', 'molhados'] as const; mkdirSync(new URL('.', arq), { recursive: true });
  const guardado = existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : {}; guardado[ensaio] = { perfil, sementes: r.length, rodadasComPeloMenosUm: Object.fromEntries(CONTAS.map((k) => [k, r.filter((q) => q[k] > 0).length])) }; writeFileSync(arq, JSON.stringify(guardado, null, 1));
  console.log(['jogados', 'noCarro', 'quedasAltas', 'rolaram', 'capotagens', 'explosoes', 'rodadas', 'chamas', 'molhados'].map((k) => `${k} ${r.filter((q) => (q as never)[k] > 0).length}/${n}`).join(' | '));
  for (const q of r.slice(0, 14)) console.log(q.semente, q.linha.join('; ').slice(0, 420));
}
