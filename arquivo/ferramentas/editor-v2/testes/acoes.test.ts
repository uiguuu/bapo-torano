import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Editor } from '../src/app/editor.ts';
import { Gavetas, RESERVA, type Gaveta } from '../src/app/guardar.ts';
import { Loja } from '../src/app/loja.ts';
import { acrescentar, comConteudo, deslocar, duplicar, encaixarEm, girarItens, mapaVazio } from '../src/modelo/acoes.ts';
import { mapaDeExemplo } from '../src/modelo/exemplo.ts';
import { girar, ladoDaPorta, passagemDeEdificio, passagens, pegada } from '../src/modelo/geometria.ts';
import { calcada, casa, mapaCom, modulosDeTeste, movel } from './apoio.ts';

const todos = (m: { itens: readonly { id: string }[] }) => new Set(m.itens.map((i) => i.id));

test('um quarto de volta sobre Y leva a frente (+Z) para a direita (+X)', () => {
  assert.deepEqual([0, 1, 2, 3].map((g) => girar(0, 1, g as 0).map((v) => v + 0)), [[0, 1], [1, 0], [0, -1], [-1, 0]]);
  const e = casa(10, 5, { giro: 1, largura: 8, profundidade: 4 }), p = passagemDeEdificio(e, e.portas[0], 0); assert.deepEqual([p.x, p.z, p.nx, p.nz + 0], [12, 5, 1, 0]); assert.deepEqual(pegada(e, mapaCom(e)), { x0: 8, x1: 12, z0: 1, z1: 9 });
});
test('a porta do módulo gira com ele e abre para a borda mais próxima', () => {
  const modulos = modulosDeTeste(), m = { ...mapaCom({ id: 'a', tipo: 'modulo', modulo: modulos[0].id, x: 0, z: 0, giro: 2 }), modulos }; const [p] = passagens(m.itens[0], m); assert.deepEqual([p.x + 0, p.z, p.nx + 0, p.nz], [0, -4, 0, -1]);
  assert.equal(ladoDaPorta(modulos[0], { x: -6, z: 1, largura: 1 }), 'esquerda'); assert.equal(ladoDaPorta(modulos[0], { x: 1, z: -3.9, largura: 1 }), 'fundo');
});
test('quatro quartos de volta devolvem tudo ao lugar', () => {
  const m = mapaDeExemplo(); let g = m; for (let i = 0; i < 4; i++) g = girarItens(g, todos(m), 1); assert.deepEqual(g.itens, m.itens); assert.deepEqual(girarItens(girarItens(m, todos(m), 1), todos(m), -1).itens, m.itens);
});
test('mover não mexe no que ficou de fora nem no mapa antigo', () => {
  const m = mapaDeExemplo(), antes = structuredClone(m), id = m.itens[5].id, n = deslocar(m, new Set([id]), 1.5, -2); assert.deepEqual(m, antes); assert.equal(n.itens[5].x, m.itens[5].x + 1.5); assert.ok(n.itens.every((x, i) => i === 5 || x === m.itens[i]));
});
test('o edifício leva os móveis de dentro, não os de fora', () => {
  const e = casa(0, 0), a = movel('mesa', 1, 1), b = movel('mesa', 5, 0), f = movel('faixa', 0, 0), m = mapaCom(e, a, b, f); assert.deepEqual(comConteudo(m, new Set([e.id])), new Set([e.id, a.id]));
});
test('duplicar cria ids novos, põe ao lado e fica no terreno', () => {
  const m = mapaCom(casa(0, 0), casa(16, 0)), a = duplicar(m, new Set([m.itens[0].id]), 0.5); assert.equal(a.mapa.itens.length, 3); assert.equal(a.mapa.itens[2].x, 6); const b = duplicar(m, new Set([m.itens[1].id]), 0.5); assert.deepEqual([b.mapa.itens[2].x, b.mapa.itens[2].z], [16, 6]); assert.equal(new Set(b.mapa.itens.map((i) => i.id)).size, 3);
});
test('encolher a parede ajusta a porta e tira a que não cabe', () => {
  const e = casa(0, 0, { largura: 10, portas: [{ lado: 'frente', posicao: 4, largura: 1.6 }, { lado: 'direita', posicao: 0, largura: 2 }] }), n = encaixarEm(e, { x0: -2, x1: 2, z0: -3, z1: 3 }); assert.ok(n.tipo === 'edificio'); assert.deepEqual(n.portas[0], { lado: 'frente', posicao: 1, largura: 1.6 });
  const v = encaixarEm({ ...e, giro: 1 }, { x0: 0, x1: 4, z0: 0, z1: 8 }); assert.ok(v.tipo === 'edificio' && v.largura === 8 && v.profundidade === 4);
});
test('desfazer e refazer passam por toda sequência de mudanças', () => {
  const l = new Loja(mapaDeExemplo()), ed = new Editor(l), estados = [l.mapa], r = l.mapa.itens.map((i) => i.id);
  for (let i = 0; i < 60; i++) { l.escolher([r[(i * 7) % r.length]]); [() => ed.girar(1), () => ed.duplicar(), () => { ed.empurrar(0.5, 0); ed.empurrar(0.5, 0); l.gravar('Mover'); }, () => ed.apagar()][i % 4](); if (l.mapa !== estados.at(-1)) estados.push(l.mapa); }
  assert.ok(estados.length > 40); for (let i = estados.length - 2; i >= 0; i--) { ed.desfazer(); assert.equal(l.mapa, estados[i]); } assert.equal(l.podeDesfazer, null); assert.equal(l.desfazer(), null); for (let i = 1; i < estados.length; i++) { ed.refazer(); assert.equal(l.mapa, estados[i]); } assert.equal(l.podeRefazer, null);
});
test('uma prévia cancelada não deixa rastro, e a gravada vale um passo só', () => {
  const l = new Loja(mapaCom(casa(0, 0))), m = l.mapa, id = m.itens[0].id; l.previa(deslocar(m, new Set([id]), 1, 0)); l.cancelar(); assert.equal(l.mapa, m); assert.equal(l.podeDesfazer, null);
  for (let i = 1; i < 9; i++) l.previa(deslocar(m, new Set([id]), i, 0)); assert.ok(l.gravar('Mover')); l.desfazer(); assert.equal(l.mapa, m); l.previa(deslocar(m, new Set([id]), 3, 0)); l.previa(m); assert.equal(l.gravar('Mover'), false);
});
test('apagar uma entrada não apaga o edifício', () => {
  const l = new Loja(mapaCom(casa(0, 0))), ed = new Editor(l), id = l.mapa.itens[0].id; l.escolher([id], { item: id, indice: 0 }); ed.apagar(); const e = l.mapa.itens[0]; assert.ok(e.tipo === 'edificio' && !e.portas.length); assert.equal(l.porta, null); ed.desfazer(); assert.ok(l.mapa.itens[0].tipo === 'edificio' && l.mapa.itens[0].portas.length === 1);
});
test('ids novos nunca repetem os que vieram de arquivo', () => { const m = mapaCom({ ...calcada(0, 0, 4, 4), id: 'p7' }, { ...calcada(0, 0, 4, 4), id: 'id de fora' }), l = new Loja(m), ed = new Editor(l); assert.equal(ed.por({ ...calcada(0, 0, 2, 2), id: '' }), 'p8'); });

function gaveta(limite = Infinity): Gaveta & { d: Map<string, string> } { const d = new Map<string, string>(); return { d, getItem: (k) => d.get(k) ?? null, setItem: (k, v) => { if (v.length > limite) throw new Error('cheia'); d.set(k, v); }, removeItem: (k) => { d.delete(k); } }; }
test('guardar, listar, abrir e apagar no navegador', () => {
  const g = new Gavetas(gaveta()), m = { ...mapaDeExemplo(), modulos: modulosDeTeste() }; assert.ok(g.funciona && g.guardar(m, 'a', 1) && g.guardar(mapaVazio('B'), 'b', 2) && g.guardar(m, 'a', 3) && g.guardar(m, RESERVA, 0)); assert.deepEqual(g.lista().map((x) => x.id), ['a', 'b', RESERVA]); assert.deepEqual(g.abrir('a'), m); g.apagar('a'); assert.equal(g.abrir('a'), null); assert.equal(g.lista().length, 2); assert.ok(g.guardarRascunho(m)); assert.deepEqual(g.rascunho(), m);
});
test('navegador cheio, bloqueado ou com lixo guardado não derruba o editor', () => {
  const cheia = new Gavetas(gaveta(50)); assert.equal(cheia.guardarRascunho(mapaDeExemplo()), false); assert.equal(cheia.guardar(mapaDeExemplo(), 'a'), false); const nada = new Gavetas(null); assert.equal(nada.funciona, false); assert.equal(nada.rascunho(), null); assert.deepEqual(nada.lista(), []);
  const s = gaveta(); s.d.set('bapo-editor-v2.rascunho', '{"formato":"bapo-mapa-1"'); s.d.set('bapo-editor-v2.mapas', '[1,null,{"id":3}]'); s.d.set('bapo-editor-v2.preferencias', '[]'); const lixo = new Gavetas(s); assert.ok(lixo.rascunhoEstragado); assert.equal(lixo.rascunho(), null); assert.deepEqual(lixo.lista(), []); assert.deepEqual(lixo.preferencias(), {});
});
test('o mapa vazio aceita peça e o limite de peças é respeitado', () => { const l = new Loja(mapaVazio()), ed = new Editor(l), falas: string[] = []; ed.falar = (t) => falas.push(t); l.mapa = acrescentar(l.mapa, Array.from({ length: 3000 }, () => movel('cone', 0, 0))); assert.equal(ed.por(movel('mesa', 0, 0)), null); assert.match(falas[0], /limite de 3000/); });
