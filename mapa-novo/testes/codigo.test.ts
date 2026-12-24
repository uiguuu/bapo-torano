import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digital, escreverCodigo, lerCodigo } from './apoio/codigo.ts';
import { ESCOLHIDAS } from './apoio/escolhidas.ts';
import { pedidoCompleto } from '../src/jogo/endereco.ts';
import { criarMundo, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { VERSAO } from '../src/sim/versao.ts';
import { buscar } from '../src/ui/busca.ts';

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

test('só um endereço que descreve uma rodada deste jogo é aberto no meio de outra', () => {
  for (const bom of ['#rodada=8', '#mapa=ladeira&rodada=17', '#mapa=boteco&rodada=8&t=20']) assert.ok(pedidoCompleto(bom), bom);
  for (const ruim of ['', '#', '#mapa=ladeira', '#rodada=xis', '#mapa=lua&rodada=8']) assert.ok(!pedidoCompleto(ruim), ruim);
});

test('a busca ignora acento e maiúscula e põe quem começa com o texto na frente', () => {
  const l = ['Zé da Ana', 'Ânderson', 'Mariana', 'ana Paula'].map((nome) => ({ nome }));
  assert.deepEqual(buscar(l, ' ANA').map((p) => p.nome), ['ana Paula', 'Zé da Ana', 'Mariana']); assert.deepEqual(buscar(l, 'anderson').map((p) => p.nome), ['Ânderson']); assert.deepEqual(buscar(l, '  '), []);
});

test('toda rodada escolhida abre na versão atual', () => { for (const e of ESCOLHIDAS) { const c = lerCodigo(e.codigo); assert.ok(c, e.titulo); assert.equal(c.versao, VERSAO); assert.ok(e.titulo.length > 3);
    const m = criarMundo(c.pedido.rodada as Rodada), ate = Math.round(c.pedido.t! * 60); while (m.tick < ate) { m.passo(); m.drenar(); } assert.equal(digital(m), c.conf, `${e.titulo}: o código não chega mais ao mesmo estado`); } });
