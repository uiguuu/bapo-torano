import assert from 'node:assert/strict';
import test from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';

/** O maior tempo seguido em que alguém ficou segurado, contando agarrões emendados no mesmo lugar. */
function maiorAgarrao(semente: number, ate: number, motoristas: number): number {
  const r = rodadaPadrao('ladeira', semente), m = criarMundo({ ...r, ajustes: { ...r.ajustes, motoristas } }), preso = m.pessoas.map(() => 0); let maior = 0;
  while (m.t < ate && m.fase !== 'fim') { m.passo(); m.drenar(); for (const p of m.pessoas) { if (p.estado === 'apaziguando' && p.olhando >= 0 && m.pessoas[p.olhando].estado === 'segurado') maior = Math.max(maior, (preso[p.id] += 1 / 60)); else if (p.estado !== 'apaziguando') preso[p.id] = 0; } }
  return maior;
}
test('quem apazigua segura uma vez, decide e solta, sem agarrar de novo a mesma pessoa até travar os dois', () => {
  for (const [s, ate] of [[123, 125], [131, 92]]) { const t = maiorAgarrao(s, ate, 1); assert.ok(t > 1.9 && t < 2.4, `semente ${s}: ${t.toFixed(2)} s`); }
});

/** Na semente 102, uma cadeira caía em cima do muro da borda e quicava ali para sempre. A briga acabava e a rodada não. */
test('nenhum objeto quica para sempre: a cadeira em cima do muro da borda desce para dentro do mapa', () => {
  const m = criarMundo(rodadaPadrao('ladeira', 102)); let maior = 0;
  while (m.fase !== 'fim' && m.t < 260) { m.passo(); m.drenar(); for (const o of m.objetos) if (o.estado === 'voando') maior = Math.max(maior, o.tVoo); }
  assert.equal(m.fase, 'fim'); assert.ok(maior > 4 && maior < 8, `${maior.toFixed(1)} s no ar, e a rodada passou pelo caso`);
});
