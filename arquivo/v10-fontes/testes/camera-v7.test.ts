// Câmera, preferência de balanço e explosões da versão 7, na parte que não precisa de tela.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Impulso, IMPULSO } from '../src/cena/impulso.ts';
import { receita } from '../src/cena/explosao/receitas.ts';
import { guardarVisual, lerVisual } from '../src/jogo/preferencias.ts';
import { SomDeExplosao } from '../src/jogo/sons/explosao.ts';

const gaveta = (inicio: Record<string, string> = {}) => { const v = new Map(Object.entries(inicio)); return { v, getItem: (k: string) => v.get(k) ?? null, setItem: (k: string, x: string) => { v.set(k, x); } }; };
const maior = (i: Impulso, s: number, cada?: (t: number) => void) => { let r = 0; for (let t = 0; t < s; t += 1 / 60) { cada?.(t); const d = i.quadro(1 / 60); r = Math.max(r, Math.hypot(d.x, d.y)); } return r; };

test('o impulso tem teto em pixels, acaba logo e não se soma', () => {
  const i = new Impulso(); i.intensidade = 1; i.pedir(1); const pico = maior(i, 0.3); assert.ok(pico > 3 && pico <= IMPULSO.teto + 1e-9, `${pico}`); assert.equal(maior(i, 2), 0);
  let mexeu = 0; const j = new Impulso(); j.intensidade = 1; for (let t = 0; t < 20; t += 1 / 60) { j.pedir(1); const d = j.quadro(1 / 60); assert.ok(Math.hypot(d.x, d.y) <= IMPULSO.teto + 1e-9); if (d.y) mexeu++; } // pedido em todo quadro
  assert.ok(mexeu / 1200 < 0.12, `${(mexeu / 12).toFixed(0)}% do tempo`);
});
test('no zero a câmera nunca se mexe, nem com um impulso já em curso', () => {
  const i = new Impulso(); i.intensidade = 0; assert.equal(maior(i, 5, () => i.pedir(1)), 0); i.intensidade = 1; i.pedir(1); i.quadro(0.05); i.intensidade = 0; assert.equal(maior(i, 1), 0);
});
test('balanço: guarda o zero, respeita quem pede menos movimento e não escreve nas gavetas antigas', () => {
  const g = gaveta({ 'bapo.visual-6': JSON.stringify({ sangue: false, estilo: 'fino' }) }), antes = g.v.get('bapo.visual-6'), a = lerVisual(g); assert.equal(a.sangue, false); assert.equal(a.impulso, IMPULSO.padrao);
  guardarVisual(g, { ...a, impulso: 0 }); assert.equal(lerVisual(g).impulso, 0); assert.equal(lerVisual(g).sangue, false); assert.equal(g.v.get('bapo.visual-6'), antes); assert.ok(!g.v.has('bapo.visual-7'), 'a gaveta da versão 8 fica como estava');
  assert.equal(lerVisual(gaveta(), true).impulso, 0); assert.equal(lerVisual(gaveta({ 'bapo.visual-7': '{"impulso":0.7}' }), true).impulso, 0.7, 'a escolha da pessoa vale mais que a do sistema'); assert.equal(lerVisual(gaveta({ 'bapo.visual-7': '{"impulso":99}' })).impulso, 1); assert.equal(lerVisual(gaveta({ 'bapo.visual-7': '{"impulso":"x"}' })).impulso, IMPULSO.padrao);
});
test('explosão de carro é maior que a de botijão em tudo que se vê, e as duas somem', () => {
  const b = receita(false), c = receita(true); for (const k of ['raio', 'fogo', 'fumaca', 'fagulhas', 'mancha', 'duraFumaca', 'luz'] as const) assert.ok(c[k] > b[k], k); assert.ok(c.duraFumaca <= 2); assert.notDeepEqual(b.pedacos, c.pedacos);
});
test('explosões coladas não empilham som', () => {
  const s = new SomDeExplosao(); assert.equal(s.vez(1), 1); assert.equal(s.vez(1.03), 0); const v = [1.2, 1.4, 1.6, 1.8].map((t) => s.vez(t)); assert.ok(v.every((x, i) => x < 1 && (i === 0 || x <= v[i - 1]))); assert.equal(s.vez(9), 1);
});
