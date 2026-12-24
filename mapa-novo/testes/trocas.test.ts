import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trocarDeAlvo } from '../src/sim/porrada/caca.ts';
import { proximoRancor } from '../src/sim/regras/briga.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';
import { mundoDaVila } from './apoio/auditoria-vila.ts';

test('trocar de alvo no meio da corrida não recomeça a contagem de quem persegue', () => {
  const m = mundoDaVila(1, 200), [p, a, b] = m.pessoas.filter((q) => q.sentadoEm < 0 && q.rodas.em < 0);
  for (const [i, q] of [p, a, b].entries()) Object.assign(q, { x: 10 + i, z: 20, px: 10 + i, pz: 20, y: m.chao(10 + i, 20), grupo: 9000 + i, estado: 'parado' });
  Object.assign(p, { estado: 'perseguindo', alvo: a.id, tPerseguindo: 8, disposicao: 1 }); p.rancor.set(b.id, 1);
  assert.ok(trocarDeAlvo(m, p, a)); assert.equal(p.alvo, b.id); assert.equal(p.tPerseguindo, 8);
  for (let i = 0; i < 20 && p.estado !== 'perseguindo'; i++) proximoRancor(m, p);
  assert.equal(p.tPerseguindo, 8);
  Object.assign(p, { estado: 'parado' }); assert.ok(trocarDeAlvo(m, p, a)); assert.equal(p.tPerseguindo, 0, 'quem começa agora tem o tempo inteiro');
});

test('nenhum móvel fixo deixa um corpo preso contra uma vidraça', () => {
  const F = 0.3, GROSSO = 0.1; // a mesma distância que construir.ts olha de cada lado do móvel
  for (let s = 1; s <= 100; s++) {
    const { fixos, vidros, nome } = vilaDe(s);
    for (const r of fixos) {
      if (!r.tapado || !r.nome.startsWith('r:')) continue;
      assert.ok(r.tapado.some((t) => !t), `${nome} ${s}: ${r.nome} sem saída`);
      const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, lados = [[r.x0 - F, z], [r.x1 + F, z], [x, r.z0 - F], [x, r.z1 + F]];
      for (const [i, [px, pz]] of lados.entries()) if (!r.tapado[i]) for (const v of vidros) assert.ok(px < v.x0 - GROSSO || px > v.x1 + GROSSO || pz < v.z0 - GROSSO || pz > v.z1 + GROSSO, `${nome} ${s}: ${r.nome} em ${x.toFixed(1)}, ${z.toFixed(1)} joga contra o vidro`);
    }
  }
});
