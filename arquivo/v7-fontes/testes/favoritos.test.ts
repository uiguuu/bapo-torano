import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digital, escreverCodigo, lerCodigo } from '../src/jogo/codigo.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { Favoritos, MAX_FAVORITOS, MAX_NOTA } from '../src/jogo/favoritos.ts';
import { criarMundo, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { VERSAO } from '../src/sim/versao.ts';
import { buscar } from '../src/ui/busca.ts';

const gaveta = (v: string | null = null) => ({ v, getItem() { return this.v; }, setItem(_k: string, x: string) { this.v = x; } });

test('o código de teste leva versão, rodada, ajustes e instante, e quem abre chega ao mesmo estado', () => {
  const r: Rodada = { ...rodadaPadrao('quarteirao', 12), moradores: 60, rotas: 'novas' }, m = criarMundo(r);
  for (let i = 0; i < 1234; i++) m.passo();
  const texto = escreverCodigo(r, m), c = lerCodigo(texto)!;
  assert.equal(c.versao, VERSAO); assert.deepEqual(c.pedido.rodada, r); assert.equal(Math.round(c.pedido.t! * 60), 1234);
  const outro = criarMundo(c.pedido.rodada as Rodada); for (let i = 0; i < Math.round(c.pedido.t! * 60); i++) outro.passo();
  assert.equal(digital(outro), c.conf);
  assert.ok(!/[\\/]|users|file:/i.test(texto), 'nenhum caminho pessoal no código');
  assert.deepEqual(lerCodigo(`  file:///C:/qualquer/Quarteirao.html${texto.slice(texto.indexOf('#'))} `)!.pedido, c.pedido);
  for (const ruim of ['', 'oi', '#', '#mapa=quarteirao', 'BAPO-4.0', '#rodada=xis', `#rodada=1&${'x'.repeat(2000)}`]) assert.equal(lerCodigo(ruim), null, ruim.slice(0, 30));
  assert.equal(lerCodigo('#rodada=8&conf=<b>')!.conf, null);
});

test('favoritos guardam, saem e entram por arquivo, e recusam o que não presta', () => {
  const g = gaveta(), f = new Favoritos(g), cod = 'BAPO-4.0#mapa=quarteirao&rodada=8&t=12';
  assert.ok(f.guardar(cod, `  cadeira   voou <img src=x onerror=alert(1)> ${'a'.repeat(300)}`)); assert.ok(!f.guardar('lixo', 'x'));
  assert.equal(f.lista[0].nota.length, MAX_NOTA); assert.ok(f.lista[0].nota.startsWith('cadeira voou <img'));
  assert.deepEqual(new Favoritos(g).lista, f.lista); assert.equal(new Favoritos(gaveta('{estragado')).lista.length, 0); assert.equal(new Favoritos(gaveta('[1,null,{"codigo":5}]')).lista.length, 0);
  const outro = new Favoritos(gaveta());
  assert.deepEqual(outro.importar(f.exportar()), { entraram: 1, recusados: 0 }); assert.deepEqual(outro.importar(f.exportar()), { entraram: 0, recusados: 1 });
  for (const ruim of ['', 'null', '[]', '{"formato":"outro","favoritos":[]}', '{"formato":"bapo-torano-favoritos"}']) assert.equal(outro.importar(ruim), null);
  assert.deepEqual(outro.importar(JSON.stringify({ formato: 'bapo-torano-favoritos', favoritos: [{ codigo: '<script>' }, { codigo: cod, nota: 7, quando: 'ontem' }] })), { entraram: 1, recusados: 1 });
  for (let i = 0; i < MAX_FAVORITOS + 5; i++) outro.guardar(cod, String(i)); assert.equal(outro.lista.length, MAX_FAVORITOS);
  const semGaveta = new Favoritos(null); assert.ok(semGaveta.guardar(cod, 'x')); assert.equal(semGaveta.guardou, false);
});

test('a busca ignora acento e maiúscula e põe quem começa com o texto na frente', () => {
  const l = ['Zé da Ana', 'Ânderson', 'Mariana', 'ana Paula'].map((nome) => ({ nome }));
  assert.deepEqual(buscar(l, ' ANA').map((p) => p.nome), ['ana Paula', 'Zé da Ana', 'Mariana']); assert.deepEqual(buscar(l, 'anderson').map((p) => p.nome), ['Ânderson']); assert.deepEqual(buscar(l, '  '), []);
});

test('toda rodada escolhida abre na versão atual', () => { for (const e of ESCOLHIDAS) { const c = lerCodigo(e.codigo); assert.ok(c, e.titulo); assert.equal(c.versao, VERSAO); assert.ok(e.titulo.length > 3);
    const m = criarMundo(c.pedido.rodada as Rodada), ate = Math.round(c.pedido.t! * 60); while (m.tick < ate) { m.passo(); m.drenar(); } assert.equal(digital(m), c.conf, `${e.titulo}: o código não chega mais ao mesmo estado`); } });
