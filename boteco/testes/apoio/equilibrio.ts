// Mede o andamento das rodadas da ladeira, com o fiscal em cada passo. Executado em threads por equilibrio.test.ts, ou à mão:
// node testes/apoio/equilibrio.ts [quantas sementes] [a primeira]
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { Fiscal } from './fiscal.ts';
import { emParalelo } from './paralelo.ts';

export const SEMENTES = 24, LIMITE = 260;
export interface Medida { semente: number; duracao: number; envolvidos: number; mortes: number; apagoes: number; golpes: number; explosoes: number; travados: number }

function medir(semente: number): Medida {
  const m = criarMundo(rodadaPadrao('ladeira', semente)), fiscal = new Fiscal(m), k = m.contagem;
  while (m.fase !== 'fim' && m.t < LIMITE) fiscal.passo();
  const medida = { semente, duracao: m.t, envolvidos: m.registro.length, mortes: k.mortes, apagoes: k.apagoes, golpes: k.golpes, explosoes: k.explosoes, travados: fiscal.travados.length };
  fiscal.final(LIMITE);
  return medida;
}
export const medirTodas = (sementes: number[]) => emParalelo<number, Medida>(new URL(import.meta.url), sementes);
export const media = (l: readonly Medida[], de: keyof Medida) => l.reduce((s, x) => s + x[de], 0) / l.length;

if (parentPort && workerData?.itens) parentPort.postMessage((workerData.itens as number[]).map(medir));
if (isMainThread && process.argv[1]?.endsWith('equilibrio.ts')) {
  const [quantas = SEMENTES, primeira = 1] = process.argv.slice(2).map(Number);
  const l = await medirTodas(Array.from({ length: quantas }, (_, i) => primeira + i));
  console.table(l.map((x) => ({ ...x, duracao: Math.round(x.duracao) })));
  for (const de of ['duracao', 'envolvidos', 'mortes', 'apagoes', 'golpes', 'explosoes', 'travados'] as const) {
    const v = l.map((x) => x[de]).sort((a, b) => a - b);
    console.log(`${de}: média ${media(l, de).toFixed(2)}, de ${v[0].toFixed(0)} a ${v.at(-1)!.toFixed(0)}`);
  }
}
