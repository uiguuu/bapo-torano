import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Rng } from '../src/do-jogo/sim/rng.ts';
import { area, estrela, grade, voronoi } from '../src/fisica/voronoi.ts';
import { abrir, andar, disparar } from './apoio.ts';

test('os pedaços cobrem a placa inteira, sem sobrar nem faltar', () => {
  for (let k = 1; k < 30; k++) { const r = new Rng(k), w = 1 + r.n() * 5, h = 1 + r.n() * 3; for (const s of [grade(w, h, 0.5, r), estrela([r.sino() * w * 0.4, r.sino() * h * 0.4], w, h, 40, r)]) { const c = voronoi(s, w, h); assert.ok(Math.abs(c.reduce((a, x) => a + area(x.contorno), 0) - w * h) < 1e-6); c.forEach((x, i) => x.vizinhos.forEach((j) => { if (j >= 0) assert.ok(c[j].vizinhos.includes(i)); })); } }
});
test('vidro aguenta encostão, quebra com pancada e o duro resiste', () => {
  const v = (o: Record<string, number>) => andar(disparar(andar(abrir('vidraca', o), 5)), 120).mundo.estruturas[0];
  assert.equal(v({ forca: 1 }).rompidas, 0); assert.ok(v({ forca: 8 }).rompidas > 20); assert.equal(v({ dureza: 12 }).rompidas, 0);
});
test('quem atravessa o vidro perde só parte da velocidade', () => {
  const s = disparar(abrir('vidraca')), b = s.mundo.bonecos[0]; andar(s, 40); assert.ok(b.centro().z > -0.6, `parou em ${b.centro().z}`); assert.ok(b.velocidade().z > 2.5 && b.velocidade().z < 8, `${b.velocidade().z}`);
});
for (const semente of [1, 2, 3]) test(`sem as paredes da frente e de um lado, a laje cede só pelo peso (semente ${semente})`, () => {
  const s = andar(abrir('parede', {}, { semente }), 10), e = s.mundo.estruturas[0], tanque = s.mundo.corpos.find((c) => c.nome.startsWith('caixa-d'))!, y = tanque.p.y;
  for (const x of e.pedacos.filter((q) => q.liga === 'tijolo' && (q.centro().z > 1.2 || q.centro().x < -1.9))) e.consumir(x);
  andar(s, 240); assert.ok(e.cedeu > 0, 'emendas cederam por peso'); assert.ok(tanque.p.y < y - 0.8, `a caixa-d’água está em ${tanque.p.y}, era ${y}`); assert.ok(e.dePe > 0.1 && e.dePe < 0.9, `de pé ${e.dePe}`);
});
test('parede mais firme perde menos', () => { const f = (firme: number) => andar(disparar(abrir('parede', { firme })), 200).mundo.estruturas[0].dePe; const a = f(0.6), b = f(1), c = f(3); assert.ok(a <= b && b < c, `${a} ${b} ${c}`); });
test('o limite de corpos vale mesmo demolindo', () => {
  for (const limite of [100, 150]) { const s = disparar(abrir('parede', { que: 1, lado: 0.4 }, { limite })); let pico = 0; andar(s, 300, () => { pico = Math.max(pico, s.mundo.soltos); }); assert.ok(pico <= limite + 12, `${pico} de ${limite}`); assert.ok(s.mundo.sao()); }
});
