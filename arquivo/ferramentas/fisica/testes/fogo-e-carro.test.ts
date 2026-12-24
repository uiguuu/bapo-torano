import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tam } from '../src/fisica/contas.ts';
import { abrir, andar, disparar } from './apoio.ts';

const calorPorBarraca = (vento: number, passos: number): number[] => { const s = andar(disparar(abrir('incendio', { vento, gas: 0 })), passos); const n = [0, 0, 0]; for (const b of s.mundo.fogo.brasas) if (b.ardendo) n[Math.max(0, Math.min(2, Math.round(s.mundo.fogo.onde(b).x / 2.9) + 1))]++; return n; };
test('o fogo passa de barraca em barraca e o vento manda', () => {
  const cedo = calorPorBarraca(0.4, 60), depois = calorPorBarraca(0.4, 420), contra = calorPorBarraca(-1, 420);
  assert.ok(cedo[0] > 0 && cedo[2] === 0, `${cedo}`); assert.ok(depois[1] > 0, `${depois}`); assert.ok(contra[1] + contra[2] < depois[1] + depois[2], `contra o vento ${contra}, a favor ${depois}`);
});
test('longe, o fogo não pula; apagado, não volta', () => {
  const s = andar(disparar(abrir('incendio', { vao: 2, vento: 0, gas: 0 })), 900); assert.ok(s.mundo.fogo.brasas.every((b) => !b.ardendo || s.mundo.fogo.onde(b).x < -1.5));
  const t = andar(disparar(abrir('incendio')), 90); assert.ok(t.mundo.fogo.acesos > 0); for (const b of t.mundo.fogo.brasas) if (b.ardendo) t.mandar({ t: 'apagar', p: { ...t.mundo.fogo.onde(b) } }); assert.equal(t.mundo.fogo.acesos, 0); andar(t, 300); assert.equal(t.mundo.fogo.acesos, 0);
});
test('barraca queimada desaba', () => { const s = andar(disparar(abrir('incendio', { gas: 0 })), 1000); assert.ok(s.mundo.estruturas[0].dePe < 0.7 || s.mundo.estruturas[0].pedacos.length < 40); });
test('sem cinto voa, com cinto fica; mais rápido bate mais', () => {
  const r = (v: Record<string, number>) => andar(disparar(andar(abrir('batida', v), 20)), 150).mundo; const solto = r({}), preso = r({ cinto: 1 }), leve = r({ forca: 4 }), forte = r({ forca: 20 });
  assert.equal(solto.carros.reduce((n, c) => n + c.gente.length, 0), 0); assert.equal(preso.carros.reduce((n, c) => n + c.gente.length, 0), 4);
  const p = (m: typeof solto) => Math.max(...m.carros.map((c) => c.maiorPancada)); assert.ok(p(leve) < p(solto) && p(solto) < p(forte), `${p(leve)} ${p(solto)} ${p(forte)}`);
  assert.ok(solto.carros[0].amassos.length > 0 && solto.carros[0].soltas.length < 11);
});
test('carro não ganha energia do nada', () => { for (const jeito of [0, 1, 2, 3]) { const s = disparar(andar(abrir('batida', { jeito }), 20)); let pico = 0; andar(s, 240, () => { for (const c of s.mundo.carros) if (c.corpo.p.y > -0.5) pico = Math.max(pico, tam(c.corpo.v)); }); assert.ok(pico < 16, `jeito ${jeito}: ${pico}`); } });
