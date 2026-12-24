import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Malha } from '../src/editor-v1/analise/malha.ts';
import { testarTrajeto } from '../src/editor-v1/analise/trajeto.ts';
import { lerTexto } from '../src/editor-v1/modelo/arquivo.ts';
import { invasao, passagens, pegada } from '../src/editor-v1/modelo/geometria.ts';
import type { Mapa } from '../src/editor-v1/modelo/tipos.ts';
import { conferir, nota } from '../src/nucleo/conferir.ts';
import { exportar, gerar } from '../src/nucleo/gerar.ts';
import { acervo, sortear } from './apoio.ts';

const abrir = (t: string): Mapa => { const l = lerTexto(t); assert.equal(l.tipo, 'mapa'); return (l as { mapa: Mapa }).mapa; };
/** 240 bairros divididos em partes, uma por arquivo de teste, para rodarem ao mesmo tempo. */
export const provarBairros = (parte: number, de: number) => test(`240 bairros sorteados, parte ${parte + 1} de ${de}: sem aviso do editor, toda porta alcançada, população inteira em lugar livre`, () => {
  const lados = new Set<number>();
  for (const c of sortear(240).filter((_, k) => k % de === parte)) {
    const b = gerar(c, acervo), onde = b.codigo, texto = exportar(b), lido = abrir(texto), m = new Malha(lido), f = conferir(lido, m);
    assert.deepEqual(f.avisos.map((a) => a.texto), [], onde); assert.equal(f.aPe, f.entradas, onde); assert.equal(f.ilhas, 0, onde); assert.equal(nota(b.conferencia), 0, onde);
    assert.ok(lido.itens.length <= 3000 && texto.length < 12e6, onde);
    assert.deepEqual([lido.terreno.largura, lido.terreno.profundidade], [c.largura, c.profundidade]);
    // só os módulos usados, todos eles
    assert.deepEqual(lido.modulos.map((q) => q.id).sort(), [...new Set(lido.itens.flatMap((i) => (i.tipo === 'modulo' ? [i.modulo] : [])))].sort(), onde);
    if (c.tipos) for (const q of lido.modulos) assert.ok(c.tipos.includes(q.id), onde);
    // fachadas viradas para a rua: a porta dá numa calçada ou no caminho dela a no máximo 3,5 m
    const ruas = lido.itens.filter((i) => i.tipo === 'calcada').map((i) => pegada(i, lido));
    for (const i of lido.itens) if (i.tipo === 'edificio' || i.tipo === 'modulo') for (const p of passagens(i, lido)) { lados.add(i.giro); assert.ok(ruas.some((r) => { const x = p.x + p.nx * 0.5, z = p.z + p.nz * 0.5; return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1; }), `${onde} ${i.id}`); }
    // chão também não se sobrepõe: calçada sobre rua ou sobre outra calçada
    const chaos = lido.itens.filter((i) => i.tipo === 'calcada' || i.tipo === 'rua');
    for (const [k, i] of chaos.entries()) for (const j of chaos.slice(k + 1)) if (i.tipo === 'calcada' || j.tipo === 'calcada') { const [w, d] = invasao(pegada(i, lido), pegada(j, lido)); assert.ok(w < 0.02 || d < 0.02, `${onde} ${i.id} ${j.id}`); }
    // gente
    const p = b.populacao; assert.equal(p.pessoas.length, c.populacao, onde); assert.equal(Object.values(p.porOnde).reduce((a, n) => a + n, 0), c.populacao);
    for (const q of p.pessoas) { const k = m.indice(q.x, q.z); assert.ok(k >= 0 && m.livre[k] && m.publicas.has(m.regiao[k]), `${onde} pessoa em ${q.x},${q.z}`); if (q.lote >= 0) { const r = b.lotes[q.lote].r; assert.ok(q.x >= r.x0 - 1 && q.x <= r.x1 + 1 && q.z >= r.z0 - 1 && q.z <= r.z1 + 1, onde); } }
    b.lotes.forEach((l, i) => { if (l.tipo !== 'praca') assert.ok(p.porLote[i] <= l.lotacao, onde); });
    // passeios
    assert.ok(lido.trajetos.length > 0 && lido.trajetos.length <= 30, onde); for (const t of lido.trajetos.slice(0, 1)) assert.ok(testarTrajeto(t, m, lido).chega, onde);
  }
  assert.deepEqual([...lados].sort(), [0, 1, 2, 3]);
});
