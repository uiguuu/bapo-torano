import assert from 'node:assert/strict';
import { test } from 'node:test';
import { v3 } from '../src/fisica/contas.ts';
import { abrir, andar, CENAS, disparar } from './apoio.ts';

for (const c of CENAS) test(`${c.nome}: reiniciar volta ao começo e repetir refaz igual`, () => {
  const s = abrir(c.id), zero = s.mundo.assinatura(); andar(s, 25); disparar(s); andar(s, 60);
  // Mão da pessoa no meio: pega o que estiver no centro, arrasta e larga.
  s.mandar({ t: 'pegar', o: v3(0.2, 9, 0.1), d: v3(0, -1, 0) }); for (let i = 0; i < 20; i++) { s.mandar({ t: 'levar', p: v3(i * 0.05, 2, 1) }); s.avancar(); } s.mandar({ t: 'largar' });
  s.mandar({ t: 'explodir', p: v3(1, 0.2, 0.5) }); andar(s, 160);
  const fim = s.mundo.assinatura(), passo = s.mundo.passo; assert.notEqual(fim, zero);
  s.repetir(); assert.equal(s.mundo.assinatura(), zero, 'mesmo começo'); andar(s, passo); assert.equal(s.mundo.assinatura(), fim, 'mesmo fim');
  s.reiniciar(); assert.equal(s.mundo.assinatura(), zero); andar(s, 40); assert.equal(s.repetindo, false);
});
test('outra semente dá outra parede', () => { assert.notEqual(abrir('parede', {}, { semente: 1 }).mundo.assinatura() + andar(disparar(abrir('parede', {}, { semente: 1 })), 90).mundo.assinatura(), abrir('parede', {}, { semente: 2 }).mundo.assinatura() + andar(disparar(abrir('parede', {}, { semente: 2 })), 90).mundo.assinatura()); });
test('mexer na mão no meio de uma repetição cancela o resto dela', () => { const s = disparar(andar(abrir('pilhas'), 50)); s.repetir(); andar(s, 5); s.mandar({ t: 'explodir', p: v3() }); assert.equal(s.repetindo, false); });
