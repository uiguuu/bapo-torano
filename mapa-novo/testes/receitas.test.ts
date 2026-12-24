import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conferir } from '../src/sim/receitas/conferir.ts';
import { fazer } from '../src/sim/receitas/receitas.ts';
import { TIPOS } from '../src/sim/receitas/tipos.ts';
import { pedido } from './apoio/pedido.ts';

for (const tipo of TIPOS) test(`receita de ${tipo}: trinta pedidos diferentes dão lugares que funcionam`, () => {
  const vistos = new Set<string>();
  for (let s = 1; s <= 30; s++) { const o = fazer(pedido(tipo, s)); assert.deepEqual(conferir(o), [], `semente ${s}`); assert.ok(o.vaos.some((v) => !v.vidro), `semente ${s} sem porta`); assert.ok(o.paradas.length > 0 || o.bar, `semente ${s} sem nada para fazer`); vistos.add(JSON.stringify(o.pecas.map((p) => [p.nome, p.x0, p.z0]))); }
  assert.ok(vistos.size >= 28, `só ${vistos.size} plantas diferentes em 30`);
});
test('o mesmo pedido dá sempre o mesmo lugar', () => { for (const tipo of TIPOS) assert.deepEqual(fazer(pedido(tipo, 7)), fazer(pedido(tipo, 7))); });
