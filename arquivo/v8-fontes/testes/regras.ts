// Roda um bloco de partidas do boteco conferindo as regras a cada passo. Executado em threads por simulacao.test.ts.
import { parentPort, workerData } from 'node:worker_threads';
import { Mundo } from '../src/sim/mundo.ts';
import { Fiscal } from './apoio/fiscal.ts';

const MAX = 300;
export function conferir(de: number, ate: number) {
  const duplas = new Set<string>(), origens = new Set<string>(), finais = new Set<string>();
  const total = { arremessos: 0, acertos: 0, terceiros: 0, mesas: 0, motivoMesa: 0, apagoes: 0, acordaram: 0, mortes: 0, comMorte: 0, escaparam: 0, semGolpe: 0, emCadeia: 0, tropecos: 0, pancadas: 0, jogados: 0, bloqueios: 0 };
  for (let s = de; s <= ate; s++) {
    const m = new Mundo(s), fiscal = new Fiscal(m);
    while (m.fase !== 'fim' && m.t < MAX) for (const e of fiscal.passo()) {
      if (e.tipo === 'motivo' && e.causa === 'mesa') total.motivoMesa++;
      if (e.tipo === 'acordou') total.acordaram++;
    }
    fiscal.final(MAX);
    total.mortes += fiscal.mortos.size; if (fiscal.mortos.size) total.comMorte++;
    duplas.add(`${m.direcao.a}-${m.direcao.b}`); origens.add(m.direcao.tipo); finais.add(m.assinatura());
    for (const k of ['arremessos', 'acertos', 'terceiros', 'mesas', 'apagoes', 'escaparam', 'emCadeia', 'tropecos', 'pancadas', 'jogados', 'bloqueios'] as const) total[k] += m.contagem[k];
    if (!m.registro.length) total.semGolpe++;
  }
  return { total, duplas: [...duplas], origens: [...origens], finais: [...finais] };
}
if (parentPort) parentPort.postMessage(conferir(workerData.de, workerData.ate));
