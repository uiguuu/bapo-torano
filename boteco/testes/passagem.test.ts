import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Carro } from '../src/sim/ambiente/carro.ts';
import { viasDe } from '../src/sim/ambiente/faixa.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { mundoDaVila } from './apoio/auditoria-vila.ts';

/** Deixa um corpo no meio de uma avenida, entre as duas faixas, e um carro vindo. */
function ruaComCorpo(m: Mundo, qual: number): { c: Carro; x: number } {
  const via = viasDe(m)[qual], meio = (via.pista + via.contorno!) / 2, x = 5;
  const p = m.pessoas[0]; Object.assign(p, { x, z: meio, px: x, pz: meio, y: m.chao(x, meio), py: m.chao(x, meio), vx: 0, vz: 0, kx: 0, kz: 0, vida: 0, estado: 'morto' });
  const c = m.carros.find((o) => Math.abs(o.z - via.pista) < 4 && o.estado === 'fora') ?? m.carros[0], de = x - 12;
  Object.assign(c, { estado: 'andando', x: de, px: de, z: via.pista, pz: via.pista, faixa: via.pista, dir: Math.PI / 2, pdir: Math.PI / 2, vx: 4, vz: 0, tBloqueado: 0, manobra: false, destino: -1, voltas: 3, parar: Infinity });
  c.lugares[0] = 1; Object.assign(m.pessoas[1], { estado: 'embarcado' }); Object.assign(m.pessoas[1].carona, { em: c.id, lugar: 0, fase: 'dentro' });
  return { c, x };
}

for (const qual of [0, 1]) test(`avenida ${qual + 1}: o carro passa rente à guia quando um corpo fecha as duas faixas`, () => {
  const m = mundoDaVila(1, 40), { c, x } = ruaComCorpo(m, qual), z0 = m.planta.bairro!.ruas![qual].z0;
  for (let i = 0; i < 60 * 20 && c.x < x + 6; i++) {
    m.passo();
    assert.notEqual(c.estado, 'desgovernado');
    if (c.estado === 'andando') assert.ok(c.z - 0.74 > z0, 'não sobe na calçada');
  }
  assert.ok(c.x >= x + 6, `ficou preso em x=${c.x.toFixed(1)}, com o corpo em ${x}`);
  assert.equal(m.pessoas[0].estado, 'morto');
});

test('corpos de lado a lado da rua: o carro empurra devagar, sem atropelar', () => {
  const m = mundoDaVila(1, 40), { c, x } = ruaComCorpo(m, 0), via = viasDe(m)[0];
  for (const [i, z] of [[2, via.pista - 0.8], [3, via.contorno! + 0.8]] as const) { const y = m.chao(x, z); Object.assign(m.pessoas[i], { x, z, px: x, pz: z, y, py: y, vx: 0, vz: 0, kx: 0, kz: 0, vida: 0, estado: 'morto' }); }
  let atropelou = 0;
  for (let i = 0; i < 60 * 40 && c.x < x + 6; i++) { m.passo(); atropelou += m.drenar().filter((e) => e.tipo === 'atropelou').length; }
  assert.ok(c.x >= x + 6, `ficou preso em x=${c.x.toFixed(1)}, com os corpos em ${x}`);
  assert.equal(atropelou, 0);
});
