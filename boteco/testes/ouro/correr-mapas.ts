// Corre os casos da ladeira e da vila e devolve uma marca a cada dez segundos. Executado em threads.
import { parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { pontos } from '../../src/sim/regras/bagunca.ts';
import { CADA, type Caso, LIMITE } from './casos-mapas.ts';
import { impressao } from './impressao.ts';

export interface Marca { fim: string; pontos: number; marcas: string[] }

function correr(c: Caso): Marca {
  const r = rodadaPadrao(c.mapa, c.semente), marcas: string[] = [];
  const m = criarMundo({ ...r, moradores: c.moradores ?? r.moradores, ensaio: c.ensaio ?? null, ajustes: { ...r.ajustes, ...c.ajustes } });
  marcas.push(impressao(m)); // como a rodada nasce
  while (m.fase !== 'fim' && m.t < (c.ate ?? LIMITE)) {
    m.passo(); m.drenar();
    if (m.tick % (CADA * 60) === 0) marcas.push(impressao(m));
  }
  marcas.push(impressao(m));
  return { fim: `${m.fase} em ${m.t.toFixed(2)}`, pontos: m.pessoas.reduce((s, p) => s + pontos(p), 0), marcas };
}
parentPort!.postMessage((workerData.itens as Caso[]).map(correr));
