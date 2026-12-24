import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emParalelo } from './apoio/paralelo.ts';
import type { Caso, correrBairro } from './bairro-rodadas.ts';

test('20 rodadas do caos intenso respeitam as regras, terminam e ninguém ressuscita', async () => {
  const casos: Caso[] = Array.from({ length: 20 }, (_, i) => ({ semente: 300 + i, habitantes: [120, 146, 120, 80][i % 4], rotas: i % 5 === 4 ? 'novas' : 'natural', perfil: 'intenso' }));
  const r = await emParalelo<Caso, ReturnType<typeof correrBairro>>(new URL('./bairro-rodadas.ts', import.meta.url), [...casos, casos[0]]);
  assert.equal(r[20].assinatura, r[0].assinatura, 'a mesma semente precisa repetir a rodada');
  const x = r.slice(0, 20), pct = (f: (q: (typeof x)[0]) => number) => (x.reduce((s, q) => s + f(q) / q.moradores, 0) / x.length) * 100, travados = x.reduce((s, q) => s + q.travados, 0);
  console.log(`envolvidos ${pct((q) => q.envolvidos).toFixed(0)}% | mortos ${pct((q) => q.mortes).toFixed(0)}% | vidros ${x.reduce((s, q) => s + q.vidros, 0)} | explosões ${x.reduce((s, q) => s + q.explosoes, 0)} | travados ${travados} | maior duração ${Math.max(...x.map((q) => q.duracao)).toFixed(0)} s`);
  for (const q of x) { assert.ok(q.incidentes <= 1); assert.ok(q.registros, 'alguém entrou duas vezes na briga'); }
  assert.ok(x.some((q) => q.vidros > 0) && x.some((q) => q.explosoes > 0), 'o ambiente precisa entrar na história em alguma rodada');
  assert.ok(travados <= 6, `${travados} pessoas travadas`);
});
