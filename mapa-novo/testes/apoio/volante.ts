// Audita os motoristas em rodadas padrão da ladeira, com todas as conferências do fiscal ligadas. Uso: node testes/apoio/volante.ts <de> <até> [json ou -] [0 para os carros da versão 6]
import { writeFileSync } from 'node:fs';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { emParalelo } from './paralelo.ts';
import { Fiscal } from './fiscal.ts';

function ver(s: number) {
  const base = rodadaPadrao('ladeira', s), m = criarMundo({ ...base, ajustes: { ...base.ajustes, motoristas: workerData.motoristas as number } }), f = new Fiscal(m), ev: Record<string, number> = {}, exemplos: string[] = []; let erro = '', carros = 0, passos = 0, sentados = 0, presoFora = 0;
  try {
    while (m.fase !== 'fim' && m.t < 260) {
      for (const e of f.passo()) { ev[e.tipo] = (ev[e.tipo] ?? 0) + 1; if (['embarcou', 'desembarcou', 'cuspido', 'partiu'].includes(e.tipo)) exemplos.push(`${e.t.toFixed(1)} ${e.tipo}${e.forca ? '!' : ''} ${m.pessoas[e.a]?.nome} ${e.x.toFixed(0)},${e.z.toFixed(0)}`); }
      if (m.tick % 30 === 0) { passos++; carros += m.carros.filter((c) => c.estado === 'andando').length; sentados += m.pessoas.filter((p) => p.carona.em >= 0).length; }
      for (const p of m.pessoas) if (p.carona.em >= 0 && m.carros[p.carona.em].estado === 'fora') presoFora = Math.max(presoFora, m.t - m.carros[p.carona.em].tMotorista);
    }
    f.final(260);
  } catch (e) { erro = (e as Error).message.split('\n')[0]; }
  return { s, erro, dur: +m.t.toFixed(1), carros: +(carros / passos).toFixed(2), sentados: +(sentados / passos).toFixed(2), presoFora: +presoFora.toFixed(1), travados: f.travados.length, mortes: m.mortes.length, golpes: m.contagem.golpes, porBatida: m.mortes.filter((x) => x.causa === 'batida').length, embarques: m.contagem.embarques, fugas: m.contagem.fugasDeCarro, desembarques: m.contagem.desembarques, cuspidos: m.contagem.cuspidos, colisoes: ev.colidiu ?? 0, capotou: ev.capotou ?? 0, explodiu: ev.explodiu ?? 0, atropelou: ev.atropelou ?? 0, exemplos };
}
export type Volta = ReturnType<typeof ver>;
if (!isMainThread) parentPort!.postMessage((workerData.itens as number[]).map(ver));
else {
  const [de = 1, ate = 12] = process.argv.slice(2).map(Number), r = await emParalelo<number, Volta>(new URL(import.meta.url), Array.from({ length: ate - de + 1 }, (_, i) => de + i), { motoristas: process.argv[5] === '0' ? 0 : 1 }), n = r.length;
  for (const x of r) { const { exemplos, ...y } = x; console.log(JSON.stringify(y)); if (n <= 6) console.log('   ' + exemplos.join(' | ')); }
  const soma = (k: keyof Volta) => r.reduce((a, x) => a + (x[k] as number), 0); console.log(`\n${n} rodadas, ${r.filter((x) => x.erro).length} com erro. Por rodada: ` + (['dur', 'carros', 'sentados', 'mortes', 'porBatida', 'golpes', 'embarques', 'fugas', 'desembarques', 'cuspidos', 'colisoes', 'capotou', 'explodiu', 'atropelou', 'travados'] as const).map((k) => `${k} ${(soma(k) / n).toFixed(2)}`).join(', '));
  if ((process.argv[4] ?? '-') !== '-') writeFileSync(process.argv[4], JSON.stringify(r, null, 1));
}
