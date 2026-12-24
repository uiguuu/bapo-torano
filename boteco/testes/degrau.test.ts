import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moverObjetos, subirDegraus } from '../src/sim/fisica/objetos.ts';
import { DEGRAU } from '../src/sim/relevo.ts';
import type { Objeto } from '../src/sim/tipos.ts';
import { CORETO } from '../src/sim/vila/terreno.ts';
import { mundoDaVila } from './apoio/auditoria-vila.ts';

/** Um móvel empurrado por outro para cima de um degrau sobe no mesmo passo; nunca fica dentro do chão nem sobe de um salto numa parede. */
test('móvel empurrado por outro acompanha a altura do chão', () => {
  assert.ok(CORETO.y < DEGRAU);
  for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) { // de cada lado do coreto, empurrado para cima dele
    const m = mundoDaVila(1, 40), [a, b] = m.objetos.filter((o) => o.tipo === 'cadeira' && o.ocupante < 0 && o.mesa >= 0) as [Objeto, Objeto];
    const x = dx ? (dx > 0 ? CORETO.x0 : CORETO.x1) - dx * 0.02 : 0.3, z = dz ? (dz > 0 ? CORETO.z0 : CORETO.z1) - dz * 0.02 : 20.2;
    for (const [o, longe] of [[a, 0], [b, 0.2]] as const) Object.assign(o, { x: x - dx * longe, z: z - dz * longe, px: x - dx * longe, pz: z - dz * longe, y: m.chao(x, z), py: m.chao(x, z), vx: 0, vz: 0, estado: 'caida' });
    let subiu = false;
    for (let i = 0; i < 40; i++) {
      for (const o of [a, b]) { o.px = o.x; o.py = o.y; o.pz = o.z; } m.moveisPerto.anotar(m.objetos, m.quantosMoveis); moverObjetos(m); subirDegraus(m);
      for (const o of [a, b]) assert.ok(o.y > m.chao(o.x, o.z) - 0.05, `passo ${i}: ${o.x.toFixed(2)},${o.z.toFixed(2)} a ${(m.chao(o.x, o.z) - o.y).toFixed(2)} m abaixo do chão`);
      subiu ||= m.chao(a.x, a.z) > 0.3;
    }
    assert.ok(subiu, 'o empurrão tem de passar do degrau, senão não prova nada');
  }
});

test('cadeira empurrada por um carrinho também sobe', () => {
  const m = mundoDaVila(1), r = m.rodados.find((o) => o.tipo === 'carrinho')!, o = m.objetos.find((q) => q.tipo === 'cadeira' && q.ocupante < 0 && q.mesa >= 0)!, x = CORETO.x0 - 0.03, z = 20.2;
  for (const p of m.pessoas) if (Math.hypot(p.x - x, p.z - z) < 3) Object.assign(p, { x: -40, z: 33, px: -40, pz: 33, y: m.chao(-40, 33) });
  Object.assign(o, { x, z, y: 0, px: x, pz: z, py: 0, vx: 0, vz: 0, estado: 'caida' }); Object.assign(r, { x: x - 0.45, z, y: 0, px: x - 0.45, pz: z, py: 0, vx: 2, vz: 0, travada: false });
  let subiu = false;
  for (let i = 0; i < 60; i++) { m.passo(); assert.ok(o.y > m.chao(o.x, o.z) - 0.05, `passo ${i}: ${(m.chao(o.x, o.z) - o.y).toFixed(2)} m abaixo do chão`); subiu ||= m.chao(o.x, o.z) > 0.3; }
  assert.ok(subiu, 'o empurrão tem de passar do degrau, senão não prova nada');
});
