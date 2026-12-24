import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrir, andar, CENAS, disparar, guardar, mexeu } from './apoio.ts';

for (const c of CENAS) {
  test(`${c.nome}: ninguém mexe, nada mexe`, () => {
    const s = andar(abrir(c.id), 20), antes = guardar(s); andar(s, 280);
    assert.ok(mexeu(s, antes) < 0.02, `andou ${mexeu(s, antes)} m`);
    assert.equal(s.mundo.acordados, 0, 'tudo dormindo em 5 s'); assert.ok(s.mundo.sao());
    for (const e of s.mundo.estruturas) { assert.equal(e.dePe, 1); assert.equal(e.rompidas + e.cedeu, 0); assert.ok(e.esforco < 0.9, `esforço ${e.esforco}`); }
    assert.ok(s.mundo.bonecos.every((b) => b.emPe), 'todos de pé');
  });
  test(`${c.nome}: depois do evento, tudo volta a dormir`, () => {
    const s = disparar(andar(abrir(c.id), 30)); let i = 0;
    for (; i < 2400; i++) { s.avancar(); if (i > 90 && !s.mundo.acordados && !s.mundo.fogo.acesos) break; }
    assert.ok(i < 2400, `ainda acordados: ${s.mundo.corpos.filter((x) => !x.dorme && x.rb.isDynamic()).map((x) => x.nome).slice(0, 5)}`); assert.ok(s.mundo.sao());
    for (const x of s.mundo.corpos) if (!x.rb.isFixed() && x.rb.isEnabled()) assert.ok(x.p.y > -0.05 - (x.boneco ? 0.25 : x.carro ? 0.3 : 0), `${x.nome} parou dentro do chão, em ${x.p.y}`);
  });
}
