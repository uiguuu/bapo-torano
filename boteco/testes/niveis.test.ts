// Níveis: quanto se ganha, até onde vai e o que muda para quem sobe.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fotografar, revelar } from '../src/sim/foto.ts';
import { DEGRAUS, nivelDe, NIVEIS, NIVEL_MAXIMO, VALE } from '../src/sim/porrada/nivel.ts';
import { creditar, creditarDano } from '../src/sim/regras/bagunca.ts';
import { machucar } from '../src/sim/regras/ferimentos.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { calmo } from './apoio/rodar.ts';

const novo = () => calmo(5);
const porNo = (m: Mundo, id: number, nivel: number) => { const p = m.pessoas[id]; p.nivel = nivel; p.experiencia = DEGRAUS[nivel - 1]; return p; };

test('derrubar vale conforme o nível de quem caiu, e morte e desmaio valem o mesmo', () => {
  assert.ok(VALE.every((v, i) => !i || v >= VALE[i - 1]) && VALE[NIVEL_MAXIMO - 1] > VALE[0], 'vítima de nível alto vale mais');
  for (let n = 1; n <= NIVEL_MAXIMO; n++) for (const morre of [false, true]) {
    const m = novo(), p = m.pessoas[1], v = porNo(m, 2, n); if (morre) v.trauma = 999;
    machucar(m, v, 120, 'golpe', 1);
    assert.equal(v.estado, morre ? 'morto' : 'desmaiado'); assert.equal(p.experiencia, VALE[n - 1]); assert.equal(p.nivel, nivelDe(VALE[n - 1]));
  }
});

test('todo mundo começa no 1; bagunça, dano, acidente e estrago em si mesmo não dão nível', () => {
  const m = novo(), p = m.pessoas[1]; assert.ok(m.pessoas.every((q) => q.nivel === 1 && q.experiencia === 0));
  for (const f of ['objeto', 'queda', 'jogado', 'cadeia', 'armadilha', 'mesa', 'garrafa', 'vidro'] as const) creditar(m, 1, f, 4);
  creditarDano(m, 1, 2, 500); machucar(m, m.pessoas[3], 120, 'tropeco', -1); machucar(m, p, 120, 'parede', 1);
  assert.ok(m.pessoas.every((q) => q.nivel === 1 && q.experiencia === 0));
});

test('o nível para no 5, e nada muda depois do fim da rodada', () => {
  assert.equal(NIVEL_MAXIMO, 5); assert.equal(NIVEIS.length, DEGRAUS.length); assert.equal(NIVEIS.length, VALE.length);
  const m = novo(), p = m.pessoas[1]; for (let id = 2; id < 40; id++) { machucar(m, m.pessoas[id], 120, 'golpe', 1); assert.ok(p.nivel <= 5); }
  assert.equal(p.nivel, 5);
  const n = novo(); machucar(n, n.pessoas[2], 120, 'golpe', 1); const antes = n.pessoas[1].experiencia;
  n.fase = 'fim'; creditar(n, 1, 'nocaute', 4); machucar(n, n.pessoas[5], 120, 'golpe', 1); assert.equal(n.pessoas[1].experiencia, antes);
});

test('voltar no tempo devolve o nível', () => {
  const m = novo(), p = () => m.pessoas[1]; machucar(m, m.pessoas[2], 120, 'golpe', 1); const f = fotografar(m), nivel = p().nivel;
  for (let id = 3; id < 9; id++) machucar(m, m.pessoas[id], 120, 'golpe', 1); assert.equal(p().nivel, 5);
  revelar(m, f); assert.deepEqual([p().nivel, p().experiencia], [nivel, 1]);
});
