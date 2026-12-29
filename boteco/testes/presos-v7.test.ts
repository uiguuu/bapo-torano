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

/** Uma cadeira que caía em cima do muro da borda quicava ali para sempre. A briga acabava e a rodada não. O ponto e o embalo vêm da rodada em que isso apareceu. */
const naBorda = (motoristas: number) => {
  const r = rodadaPadrao('ladeira', 102), m = criarMundo({ ...r, ajustes: { ...r.ajustes, motoristas } }, false), o = m.objetos.find((x) => x.tipo === 'cadeira' && x.ocupante < 0)!; let maior = 0;
  Object.assign(o, { estado: 'voando', ativo: false, tVoo: 2, x: -22.76, y: 4.4, z: 25.125, vx: 0, vy: 1.2, vz: 0.59 });
  while (o.estado === 'voando' && m.t < 20) { m.passo(); m.drenar(); maior = Math.max(maior, o.tVoo); }
  return { voando: o.estado === 'voando', maior };
};
test('nenhum objeto quica para sempre: a cadeira em cima do muro da borda desce para dentro do mapa', () => {
  assert.ok(naBorda(0).voando, 'o lugar ainda é o do problema'); const { voando, maior } = naBorda(1);
  assert.ok(!voando); assert.ok(maior > 4 && maior < 8, `${maior.toFixed(1)} s no ar, e passou pelo caso`);
});
