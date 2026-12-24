// Limites do encaixe. Os números completos saem de `npm run encaixe`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { FACETADO } from '../src/original/cena/modelos/facetado.ts';
import { CATALOGO, geometriaDe } from '../src/pecas/catalogo.ts';
import { cabeloSobChapeu, furos, olhosVisiveis } from './encaixe.ts';
import { bate, tris } from './raios.ts';

const BARRA_DOBRADA: Record<string, number> = { 'chapeu.festa': 0.25, 'chapeu.viseira': 0.12, 'chapeu.faixa': 0.12, 'chapeu.flor': 0.14 }; // finos: a barra que entra na pele é parte grande da peça
test('a pele não fura chapéu nem cabelo', () => { for (const p of [...CATALOGO.chapeu, ...CATALOGO.cabelo]) { const f = furos(p); assert.ok(f <= (BARRA_DOBRADA[p.id] ?? 0.03), `${p.id} ${f.toFixed(3)}`); } });
test('nenhum cabelo sai por fora de chapéu de copa', () => { for (const h of CATALOGO.chapeu.filter((x) => x.aperta?.tipo === 'topo' && x.id !== 'chapeu.festa')) for (const c of CATALOGO.cabelo) { const v = cabeloSobChapeu(c, h), limite = h.id === 'chapeu.lenco' && c.id === 'cabelo.coroinha' ? 0.045 : 0.015; assert.ok(v <= limite, `${c.id} sob ${h.id}: ${v.toFixed(3)}`); } });
test('os olhos ficam à mostra em tudo que não foi feito para tapar', () => { for (const p of [...CATALOGO.chapeu, ...CATALOGO.cabelo, ...CATALOGO.oculos, ...CATALOGO.bigode].filter((x) => !x.tapaOlhos)) { const v = olhosVisiveis(p); assert.ok(v >= 0.8, `${p.id} ${v.toFixed(2)}`); } });
test('de baixo, a sola cobre o pé inteiro com folga', () => {
  const perna = tris(FACETADO.criar().perna), cima = new T.Vector3(0, 1, 0), o = new T.Vector3(), perto = (t: Float32Array) => { let m = Infinity; for (let i = 0; i < t.length; i += 9) { const s = bate(o, cima, t, i); if (s > 0 && s < m) m = s; } return m; };
  for (const p of CATALOGO.sapato) { const t = p.partes.map((_, i) => tris(geometriaDe(p, i).g)); let n = 0; for (let x = -0.13; x <= 0.13; x += 0.013) for (let z = -0.14; z <= 0.24; z += 0.013) { o.set(x, -1, z); const pele = perto(perna); if (pele === Infinity) continue; n++; assert.ok(Math.min(...t.map(perto)) <= pele - 0.004, `${p.id} em ${x.toFixed(2)}, ${z.toFixed(2)}`); } assert.ok(n > 200); }
});
