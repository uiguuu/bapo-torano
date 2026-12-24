// Cada ajuste no mínimo e no máximo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITES_AJUSTE } from '../src/sim/parametros.ts';
import { rodar } from './apoio/rodar.ts';

test('os extremos do painel não quebram a rodada', () => {
  for (const [n, [min, max]] of Object.entries(LIMITES_AJUSTE)) for (const v of [min, max]) for (const s of [3, 8]) {
    const m = rodar(s, { [n]: v }, 90);
    assert.ok(m.pessoas.every((p) => Number.isFinite(p.x + p.y + p.z + p.vida)), `${n}=${v}`);
    assert.ok(m.pessoas.every((p) => p.y < 12), `${n}=${v} mandou alguém para longe demais`);
  }
});
