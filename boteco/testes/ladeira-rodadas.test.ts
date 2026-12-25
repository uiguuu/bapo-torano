// Rodadas inteiras da ladeira com o fiscal conferindo cada passo: terminam, variam, repetem e ninguém fica preso.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAXIMO, MINIMO } from '../src/sim/bairro/povoar.ts';
import { emParalelo } from './apoio/paralelo.ts';
import type { Caso, Corrida } from './ladeira-rodadas.ts';

const correr = (casos: Caso[]) => emParalelo<Caso, Corrida>(new URL('./ladeira-rodadas.ts', import.meta.url), casos);
const total = (r: Corrida[], f: (x: Corrida) => number) => r.reduce((s, x) => s + f(x), 0);

test('24 rodadas em ritmos e lotações diferentes respeitam as regras, terminam, variam e repetem', { timeout: 600_000 }, async () => {
  const casos: Caso[] = Array.from({ length: 24 }, (_, i) => ({
    semente: i + 1, moradores: [120, 100, MAXIMO, MINIMO][i % 4], perfil: (['jogo', 'rapido', 'medio', 'carregado', 'intenso', 'jogo'] as const)[i % 6],
  }));
  const r = await correr([...casos, casos[0], casos[7]]), x = r.slice(0, 24);
  assert.equal(r[24].assinatura, r[0].assinatura, 'a mesma semente precisa repetir a rodada'); assert.equal(r[25].assinatura, r[7].assinatura);
  for (const q of x) {
    const qual = `semente ${q.semente}, ${q.perfil}, ${q.moradores} moradores`;
    assert.equal(q.erro, '', qual); assert.ok(q.acabou, `${qual}: não terminou`); assert.ok(q.incidentes <= 1, `${qual}: ${q.incidentes} incidentes iniciais`);
  }
  const travados = x.flatMap((q) => q.travados);
  console.log(`envolvidos ${total(x, (q) => q.envolvidos)} | mortes ${total(x, (q) => q.mortes)} | vidros ${total(x, (q) => q.vidros)} | explosões ${total(x, (q) => q.explosoes)} | travados ${travados.length} | maior duração ${Math.max(...x.map((q) => q.duracao)).toFixed(0)} s`);
  assert.equal(new Set(x.map((q) => q.assinatura)).size, 24);
  assert.ok(x.some((q) => q.vidros > 0) && x.some((q) => q.explosoes > 0), 'o ambiente precisa entrar na história em alguma rodada');
  assert.ok(new Set(x.map((q) => q.comecou)).size > 20, 'as rodadas começam sempre com as mesmas pessoas');
  assert.ok(total(x, (q) => q.apagoes) > 0 && x.some((q) => q.mortes === 0) && x.some((q) => q.mortes > 0), 'há quem desmaie, rodada com morte e rodada sem');
  assert.ok(total(x, (q) => q.acertos) < total(x, (q) => q.arremessos), 'nenhum arremesso errou');
  const soNoComeco = x.filter((q) => q.porRegiao.filter((n) => n > 0).length <= 1).length;
  assert.ok(soNoComeco > 0 && soNoComeco < 24, `${soNoComeco} ficaram num lugar só: a briga precisa poder ficar e também se espalhar`);
  assert.ok(travados.length <= 2, `presos: ${travados.join(' | ')}`);
});
