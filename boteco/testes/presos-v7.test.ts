import assert from 'node:assert/strict';
import test from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';

/** O maior tempo seguido em que alguém ficou segurado, contando agarrões emendados no mesmo lugar. */
function maiorAgarrao(semente: number, ate: number): number {
  const m = criarMundo(rodadaPadrao('ladeira', semente)), preso = m.pessoas.map(() => 0); let maior = 0;
  while (m.t < ate && m.fase !== 'fim') { m.passo(); m.drenar(); for (const p of m.pessoas) { if (p.estado === 'apaziguando' && p.olhando >= 0 && m.pessoas[p.olhando].estado === 'segurado') maior = Math.max(maior, (preso[p.id] += 1 / 60)); else if (p.estado !== 'apaziguando') preso[p.id] = 0; } }
  return maior;
}
test('quem apazigua segura uma vez, decide e solta, sem agarrar de novo a mesma pessoa até travar os dois', () => {
  for (const [s, ate] of [[123, 125], [131, 92]]) { const t = maiorAgarrao(s, ate); assert.ok(t > 1.9 && t < 2.4, `semente ${s}: ${t.toFixed(2)} s`); }
});

/** Enquanto algo está no ar, a rodada não acaba. O caso da cadeira no muro da borda está montado em resgate.test.ts. */
test('nenhum objeto quica para sempre', () => {
  const m = criarMundo(rodadaPadrao('ladeira', 102)); let maior = 0;
  while (m.fase !== 'fim' && m.t < 260) { m.passo(); m.drenar(); for (const o of m.objetos) if (o.estado === 'voando') maior = Math.max(maior, o.tVoo); }
  assert.equal(m.fase, 'fim'); assert.ok(maior < 8, `${maior.toFixed(1)} s no ar`);
});
