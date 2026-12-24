import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOGO, TODAS } from '../src/pecas/catalogo.ts';
import { ENCAIXES } from '../src/pecas/tipos.ts';
import { CONJUNTOS } from '../src/visual/conjuntos.ts';
import { arrumarNome, copiar, ErroDeVisual, exportar, exportarColecao, importar, iguais, LIMITES, original, vestir, type Visual } from '../src/visual/formato.ts';
import { dado, sortear, sortearVarios } from '../src/visual/sorteio.ts';

const base = (mais: object = {}) => ({ formato: 'bapinho-visual', versao: 1, nome: 'x', pecas: {}, ...mais }), ler = (o: unknown) => importar(JSON.stringify(o)), recusa = (o: unknown, por: RegExp) => assert.throws(() => ler(o), (e) => e instanceof ErroDeVisual && por.test(e.message));

test('todo visual exportado volta igual: cada peça sozinha, os conjuntos e 500 sorteios', () => {
  const r = dado(7), vs: Visual[] = [original(), ...CONJUNTOS, ...TODAS.map((p) => ({ nome: p.nome.slice(0, LIMITES.nome), pecas: { [p.encaixe]: vestir(p.id) } })), ...Array.from({ length: 500 }, () => sortear(r))];
  for (const v of vs) { const l = importar(exportar(v)); assert.deepEqual(l.avisos, []); assert.equal(l.colecao, false); assert.ok(iguais(l.visuais[0], v)); assert.equal(l.visuais[0].nome, v.nome); }
});
test('a coleção cheia cabe no limite de tamanho e volta inteira', () => {
  const r = dado(3), vs = Array.from({ length: LIMITES.colecao }, () => ({ ...sortear(r), nome: 'ã'.repeat(LIMITES.nome) })), t = exportarColecao(vs), l = importar(t);
  assert.ok(new TextEncoder().encode(t).length <= LIMITES.bytes, `${t.length} bytes`); assert.equal(l.visuais.length, vs.length); assert.ok(l.colecao); assert.ok(l.visuais.every((v, i) => iguais(v, vs[i])));
});
test('recusa o que não é um visual, com motivo', () => {
  for (const t of ['', '{', 'oi', '{"formato":']) assert.throws(() => importar(t), /JSON válido/);
  for (const o of [null, 3, [], {}, { formato: 'outro', versao: 1, pecas: {} }]) recusa(o, /não é de um visual/);
  for (const versao of [undefined, '1', 0, -1, 1.5, null]) recusa(base({ versao }), /versão válida/);
  recusa(base({ versao: 2 }), /versão 2/); recusa(base({ nome: 3 }), /nome/); for (const pecas of [undefined, null, [], 'x']) recusa(base({ pecas }), /lista de peças/);
  recusa(base({ pecas: { chapeu: 'bone' } }), /identificação/); recusa(base({ pecas: { chapeu: { id: 3 } } }), /identificação/); recusa(base({ pecas: { chapeu: { id: 'chapeu.bone', cores: '#fff' } } }), /cores/);
  recusa({ formato: 'bapinho-visuais', versao: 1, visuais: [] }, /nenhum visual/); recusa({ formato: 'bapinho-visuais', versao: 1, visuais: Array(LIMITES.colecao + 1).fill(base()) }, /passa de/);
  assert.throws(() => importar(' '.repeat(LIMITES.bytes + 1)), /grande demais/);
});
test('um visual ruim na coleção recusa a coleção toda', () => recusa({ formato: 'bapinho-visuais', versao: 1, visuais: [base(), base({ pecas: 1 })] }, /lista de peças/));
test('peça, encaixe e cor desconhecidos viram aviso e o resto entra', () => {
  const l = ler(base({ pecas: { chapeu: { id: 'chapeu.nave' }, roupa: { id: 'chapeu.bone' }, cauda: { id: 'x' }, sapato: { id: 'sapato.tenis', cores: ['red', '#ABCDEF', '#111111'] }, calca: null } }));
  assert.equal(l.avisos.length, 4); assert.deepEqual(l.visuais[0].pecas, { sapato: { id: 'sapato.tenis', cores: [CATALOGO.sapato.find((p) => p.id === 'sapato.tenis')!.cores[0].valor, '#abcdef'] } });
});
test('chaves de protótipo não entram nem sujam objetos', () => {
  const l = importar('{"formato":"bapinho-visual","versao":1,"__proto__":{"sujo":1},"pecas":{"__proto__":{"chapeu":{"id":"chapeu.bone"}},"constructor":{"id":"x"},"cabelo":{"id":"__proto__"}}}');
  assert.deepEqual(l.visuais[0].pecas, {}); assert.equal(({} as Record<string, unknown>).sujo, undefined); assert.equal(l.avisos.length, 3);
});
test('nome perde controles e marcas invisíveis, e corta sem partir emoji', () => { assert.equal(arrumarNome('  a\u0000\u202eb \n c '), 'a b c'); assert.equal([...arrumarNome('🙂'.repeat(60))].length, LIMITES.nome); assert.equal(importar('\uFEFF' + exportar(original())).avisos.length, 0); });
test('copiar não divide nada com o original', () => { const a = copiar(CONJUNTOS[0]), b = copiar(a); b.pecas.chapeu!.cores[0] = '#000000'; assert.notEqual(a.pecas.chapeu!.cores[0], '#000000'); });
test('sorteio só usa peça do encaixe certo, repete com a mesma semente e passa por todo o catálogo', () => {
  const r = dado(11), vs = Array.from({ length: 2000 }, () => sortear(r)), usadas = new Set(vs.flatMap((v) => Object.values(v.pecas).map((p) => p.id)));
  for (const v of vs) for (const e of ENCAIXES) if (v.pecas[e]) assert.ok(CATALOGO[e].some((p) => p.id === v.pecas[e]!.id));
  assert.equal(usadas.size, TODAS.length); assert.deepEqual(sortear(dado(5)), sortear(dado(5)));
});
test('numa rua de 200 ninguém repete cabeça e roupa', () => { const vs = sortearVarios(200, dado(4)); assert.equal(new Set(vs.map((v) => JSON.stringify([v.pecas.chapeu, v.pecas.cabelo, v.pecas.roupa]))).size, 200); });
