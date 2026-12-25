// Pontos de bagunça, classificação, empates e textos do resultado.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo } from '../src/jogo/partida.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { BAGUNCA } from '../src/sim/parametros.ts';
import { classificar } from '../src/sim/placar.ts';
import { creditar, creditarDano, pontos } from '../src/sim/regras/bagunca.ts';
import { machucar } from '../src/sim/regras/ferimentos.ts';
import { cairNoChao } from '../src/sim/regras/quedas.ts';
import { manchete } from '../src/ui/resumo.ts';
import { comoMorreu, comoPontuou } from '../src/ui/textos.ts';
import { calmo, rodada } from './apoio/rodar.ts';

const novo = () => calmo(5);
const matar = (m: Mundo, id: number, autor = -1) => { m.pessoas[id].trauma = 999; machucar(m, m.pessoas[id], 100, 'cadeira', autor); };
const resultado = (m: Mundo) => classificar(m.pessoas, m.mortes);

test('cada consequência vale o que está na tabela e o dano soma aos poucos', () => {
  const m = novo(), p = m.pessoas[1];
  assert.equal(pontos(p), 0);
  creditarDano(m, 1, 2, BAGUNCA.danoPorPonto - 1); assert.equal(pontos(p), 0); creditarDano(m, 1, 3, 1); assert.equal(pontos(p), 1);
  let espera = 1;
  for (const [f, v] of Object.entries(BAGUNCA.pontos)) { creditar(m, 1, f as keyof typeof BAGUNCA.pontos, 4); espera += v; assert.equal(pontos(p), espera, f); }
  creditar(m, 1, 'nocaute', 1); creditar(m, -1, 'mesa'); assert.equal(pontos(p), espera, 'contra si mesmo ou sem autor não vale');
  assert.equal(p.bagunca.vitimas.size, 3);
  m.fase = 'fim'; creditar(m, 1, 'mesa'); assert.equal(pontos(p), espera, 'depois do fim não vale');
});

test('apanhar não pontua e a mesma queda não conta duas vezes', () => {
  const m = novo(), v = m.pessoas[2];
  machucar(m, v, 120, 'golpe', 1); assert.equal(m.pessoas[1].bagunca.dano, 100, 'só conta o dano que a pessoa ainda podia sofrer'); assert.equal(pontos(v), 0);
  const q = m.pessoas[3]; cairNoChao(m, q, 1, 1); cairNoChao(m, q, 1, 1); assert.equal(m.pessoas[1].bagunca.feitos.queda, 1);
  matar(m, 4, 1); assert.equal(m.pessoas[1].bagunca.feitos.eliminacao, 1); assert.equal(m.pessoas[1].bagunca.feitos.nocaute, 1, 'a morte não soma nocaute');
});

test('pontos, depois vítimas, depois empate de verdade', () => {
  const m = novo();
  for (let i = 0; i < 3; i++) creditar(m, 5, 'mesa'); creditar(m, 6, 'mesa');
  let r = resultado(m); assert.equal(r.vencedores.length, 1); assert.equal(r.ranking[0].pessoa.id, 5); assert.equal(r.semBagunca.length, 58);
  // mesmos pontos, mais gente atingida
  creditar(m, 6, 'cadeia', 7); creditar(m, 6, 'cadeia', 8); creditar(m, 6, 'queda', 9); r = resultado(m);
  assert.deepEqual(r.ranking.map((c) => [c.pessoa.id, c.pontos, c.posicao]), [[6, 12, 1], [5, 12, 2]]);
  // empate completo divide o primeiro lugar e pula o segundo
  const e = novo(); creditar(e, 5, 'mesa'); creditar(e, 6, 'mesa'); creditar(e, 7, 'garrafa'); r = resultado(e);
  assert.deepEqual(r.ranking.map((c) => c.posicao), [1, 1, 3]); assert.equal(r.vencedores.length, 2); assert.match(manchete(r).titulo, /^Empate: .+ e .+/);
});

test('eliminado sai do ranking mesmo sendo o mais bagunceiro', () => {
  const m = novo(); for (let i = 0; i < 9; i++) creditar(m, 5, 'mesa'); creditar(m, 6, 'mesa'); matar(m, 5, 6);
  const r = resultado(m);
  assert.deepEqual(r.vencedores.map((c) => c.pessoa.id), [6]); assert.deepEqual(r.superaramOsVivos.map((c) => c.pessoa.id), [5]); assert.equal(r.eliminados[0].pontos, 36);
  assert.match(comoMorreu(r.eliminados[0].morte, m.pessoas), new RegExp(`Cadeirada de ${m.pessoas[6].nome}`)); assert.match(comoPontuou(m.pessoas[5]), /9 mesas viradas/);
});

test('zero pontos, todos mortos e um só sobrevivente', () => {
  let m = novo(), r = resultado(m); assert.equal(r.vencedores.length, 0); assert.equal(manchete(r).titulo, 'Ficou só no bate-boca');
  creditar(m, 5, 'mesa'); matar(m, 5); r = resultado(m); assert.equal(r.vencedores.length, 0); assert.equal(manchete(r).titulo, 'Sem vencedor');
  m = novo(); creditar(m, 5, 'mesa'); for (const p of m.pessoas) matar(m, p.id); r = resultado(m);
  assert.equal(r.eliminados.length, 60); assert.equal(r.vencedores.length, 0); assert.equal(manchete(r).titulo, 'Não sobrou ninguém');
  m = novo(); creditar(m, 5, 'mesa'); for (const p of m.pessoas) if (p.id !== 5) matar(m, p.id); r = resultado(m);
  assert.deepEqual(r.vencedores.map((c) => c.pessoa.id), [5]); assert.equal(r.ranking.length, 1);
});

test('a rodada termina mesmo com 0 ou 1 sobrevivente', () => {
  for (const sobra of [0, 1]) {
    const m = criarMundo(rodada(8)); while (m.tPrimeiroGolpe < 0) m.passo();
    for (const p of m.pessoas) if (p.id >= sobra) matar(m, p.id);
    const t = m.t; while (m.fase !== 'fim' && m.t < t + 40) m.passo();
    assert.equal(m.fase, 'fim'); assert.equal(m.pessoas.filter((p) => p.estado !== 'morto').length, sobra);
  }
});
