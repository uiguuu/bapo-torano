import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOGO, geometriaDe, TODAS } from '../src/pecas/catalogo.ts';
import { ENCAIXES, JUNTAS } from '../src/pecas/tipos.ts';
import { CONJUNTOS } from '../src/visual/conjuntos.ts';
import { corValida, LIMITES, vestir } from '../src/visual/formato.ts';
import { resolver } from '../src/visual/resolver.ts';
import { custo } from './geometria.ts';

test('ids únicos, no encaixe certo, com nome e uma ou duas cores válidas', () => {
  assert.equal(new Set(TODAS.map((p) => p.id)).size, TODAS.length);
  for (const e of ENCAIXES) { assert.equal(new Set(CATALOGO[e].map((p) => p.nome)).size, CATALOGO[e].length); for (const p of CATALOGO[e]) { assert.match(p.id, new RegExp(`^${e}\\.[a-z-]+$`)); assert.equal(p.encaixe, e); assert.ok(p.nome); assert.ok(p.cores.length === 1 || p.cores.length === 2, p.id); assert.ok(p.cores.every((c) => c.nome && corValida(c.valor) && c.valor === c.valor.toLowerCase()), p.id); } }
});
test('toda geometria tem os atributos do contrato e nenhum número quebrado', () => {
  for (const p of TODAS) p.partes.forEach((_, i) => { const { g } = geometriaDe(p, i), n = g.getAttribute('position').count; assert.ok(n > 0); for (const a of ['position', 'normal', 'color', 'zona']) { const x = g.getAttribute(a); assert.ok(x && x.count === n, `${p.id} sem ${a}`); assert.ok((x.array as Float32Array).every(Number.isFinite), `${p.id} ${a}`); } assert.ok([...(g.getAttribute('zona').array as Float32Array)].every((z) => z === 0 || z === 1 || z === 2)); });
});
test('cada cor que a pessoa pode trocar aparece mesmo na peça', () => { for (const p of TODAS) p.cores.forEach((_, i) => assert.ok(p.partes.some((__, k) => [...(geometriaDe(p, k).g.getAttribute('zona').array as Float32Array)].includes(i + 1)), `${p.id}: cor ${i + 1}`)); });
test('orçamento: nenhuma peça passa de 500 triângulos, nenhum conjunto de 1400', () => {
  for (const p of TODAS) assert.ok(custo(p).triangulos <= 500, `${p.id} ${custo(p).triangulos}`);
  for (const c of CONJUNTOS) { const t = Object.values(c.pecas).reduce((s, x) => s + custo(TODAS.find((p) => p.id === x.id)!).triangulos, 0); assert.ok(t <= 1400, `${c.nome} ${t}`); }
});
test('conjuntos com nome único que cabe no limite, e tudo neles aparece', () => { assert.equal(new Set(CONJUNTOS.map((c) => c.nome)).size, CONJUNTOS.length); for (const c of CONJUNTOS) { assert.ok(c.nome.length <= LIMITES.nome); assert.equal(new Set(resolver(c).map((d) => d.encaixe)).size, Object.keys(c.pecas).length, c.nome); } });
test('todo par de chapéu e cabelo resolve em juntas conhecidas', () => { for (const h of CATALOGO.chapeu) for (const c of CATALOGO.cabelo) for (const d of resolver({ nome: '', pecas: { chapeu: vestir(h.id), cabelo: vestir(c.id) } })) assert.ok((JUNTAS as readonly string[]).includes(d.junta)); });
