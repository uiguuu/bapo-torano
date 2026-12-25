// O que fica na conta de cada um, classificação, empates e textos do resultado.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo } from '../src/jogo/partida.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { classificar } from '../src/sim/placar.ts';
import { creditar, creditarDano, derrubadas } from '../src/sim/regras/bagunca.ts';
import { machucar } from '../src/sim/regras/ferimentos.ts';
import { cairNoChao } from '../src/sim/regras/quedas.ts';
import { manchete } from '../src/ui/resumo.ts';
import { comoMorreu, oQueFez } from '../src/ui/textos.ts';
import { calmo, rodada } from './apoio/rodar.ts';

const novo = () => calmo(5);
const matar = (m: Mundo, id: number, autor = -1) => {
  m.pessoas[id].trauma = 999;
  machucar(m, m.pessoas[id], 100, 'cadeira', autor);
};
const derrubar = (m: Mundo, autor: number, quem: number) => machucar(m, m.pessoas[quem], 120, 'golpe', autor);
const resultado = (m: Mundo) => classificar(m.pessoas, m.mortes);

test('cada consequência fica uma vez na conta de quem provocou, e o dano soma aos poucos', () => {
  const m = novo(),
    p = m.pessoas[1],
    { feitos } = p.bagunca;
  creditarDano(m, 1, 2, 9);
  creditarDano(m, 1, 3, 1);
  assert.equal(p.bagunca.dano, 10);
  for (const f of Object.keys(feitos) as (keyof typeof feitos)[]) {
    creditar(m, 1, f, 4);
    assert.equal(feitos[f], 1, f);
  }
  creditar(m, 1, 'nocaute', 1);
  creditar(m, -1, 'mesa');
  assert.deepEqual([feitos.nocaute, feitos.mesa], [1, 1], 'contra si mesmo ou sem autor não vale');
  assert.equal(p.bagunca.vitimas.size, 3);
  assert.equal(derrubadas(p), 2, 'só desmaio e morte são derrubar alguém');
  m.fase = 'fim';
  creditar(m, 1, 'mesa');
  assert.equal(feitos.mesa, 1, 'depois do fim não vale');
});

test('apanhar não conta e a mesma queda não conta duas vezes', () => {
  const m = novo(),
    v = m.pessoas[2],
    { bagunca } = m.pessoas[1];
  derrubar(m, 1, 2);
  assert.equal(bagunca.dano, 100, 'só conta o dano que a pessoa ainda podia sofrer');
  assert.equal(derrubadas(v), 0);
  const q = m.pessoas[3];
  cairNoChao(m, q, 1, 1);
  cairNoChao(m, q, 1, 1);
  assert.equal(bagunca.feitos.queda, 1);
  matar(m, 4, 1);
  assert.equal(bagunca.feitos.eliminacao, 1);
  assert.equal(bagunca.feitos.nocaute, 1, 'a morte não soma nocaute');
});

test('maior nível, depois quem derrubou mais, depois empate de verdade', () => {
  const m = novo();
  // bagunça sem derrubar ninguém não põe no ranking
  for (let i = 0; i < 9; i++) creditar(m, 7, 'mesa');
  derrubar(m, 5, 10);
  let r = resultado(m);
  assert.deepEqual(
    r.ranking.map((c) => c.pessoa.id),
    [5]
  );
  assert.equal(r.semDerrubar.length, 59);
  // o 6 derrubou menos gente, mas de nível maior: fica na frente
  for (const id of [11, 12]) derrubar(m, 8, id);
  derrubar(m, 6, 5);
  derrubar(m, 6, 8);
  derrubar(m, 9, 20);
  derrubar(m, 9, 21);
  derrubar(m, 9, 22);
  r = resultado(m);
  assert.deepEqual(
    r.ranking.slice(0, 2).map((c) => [c.pessoa.id, c.nivel, c.derrubou, c.posicao]),
    [
      [6, 5, 2, 1],
      [9, 4, 3, 2]
    ]
  );
  // no nível 5, quem derrubou mais
  const n = novo();
  for (let id = 20; id < 25; id++) derrubar(n, 1, id);
  for (let id = 30; id < 34; id++) derrubar(n, 2, id);
  r = resultado(n);
  assert.deepEqual(
    r.ranking.map((c) => [c.pessoa.id, c.nivel, c.derrubou, c.posicao]),
    [
      [1, 5, 5, 1],
      [2, 5, 4, 2]
    ]
  );
  // empate completo divide o primeiro lugar e pula o segundo
  const e = novo();
  for (const [a, b] of [
    [5, 20],
    [5, 21],
    [6, 22],
    [6, 23],
    [7, 24]
  ])
    derrubar(e, a, b);
  r = resultado(e);
  assert.deepEqual(
    r.ranking.map((c) => c.posicao),
    [1, 1, 3]
  );
  assert.equal(r.vencedores.length, 2);
  assert.match(manchete(r).titulo, /^Empate: .+ e .+/);
});

test('eliminado sai do ranking mesmo sendo o de maior nível', () => {
  const m = novo();
  for (let id = 20; id < 25; id++) derrubar(m, 5, id);
  for (let i = 0; i < 9; i++) creditar(m, 5, 'mesa');
  matar(m, 5, 6);
  const r = resultado(m);
  assert.deepEqual(
    r.vencedores.map((c) => c.pessoa.id),
    [6]
  );
  assert.deepEqual(
    r.superaramOsVivos.map((c) => c.pessoa.id),
    [5]
  );
  assert.equal(r.eliminados[0].nivel, 5);
  assert.equal(r.eliminados[0].derrubou, 5);
  assert.match(comoMorreu(r.eliminados[0].morte, m.pessoas), new RegExp(`Cadeirada de ${m.pessoas[6].nome}`));
  assert.match(oQueFez(m.pessoas[5]), /9 mesas viradas/);
});

test('ninguém derrubado, todos mortos e um só sobrevivente', () => {
  let m = novo(),
    r = resultado(m);
  assert.equal(r.vencedores.length, 0);
  assert.equal(manchete(r).titulo, 'Ficou só no bate-boca');
  creditar(m, 5, 'mesa');
  r = resultado(m);
  assert.equal(r.vencedores.length, 0, 'virar mesa não faz vencedor');
  derrubar(m, 5, 6);
  matar(m, 5);
  r = resultado(m);
  assert.equal(r.vencedores.length, 0);
  assert.equal(manchete(r).titulo, 'Sem vencedor');
  m = novo();
  derrubar(m, 5, 6);
  for (const p of m.pessoas) matar(m, p.id);
  r = resultado(m);
  assert.equal(r.eliminados.length, 59, 'o desmaiado só volta a apanhar quando levanta');
  assert.equal(r.vencedores.length, 0);
  m = novo();
  derrubar(m, 5, 6);
  for (const p of m.pessoas) if (p.id !== 5) matar(m, p.id);
  r = resultado(m);
  assert.deepEqual(
    r.vencedores.map((c) => c.pessoa.id),
    [5]
  );
  assert.equal(r.ranking.length, 1);
});

test('a rodada termina mesmo com 0 ou 1 sobrevivente', () => {
  for (const sobra of [0, 1]) {
    const m = criarMundo(rodada(8));
    while (m.tPrimeiroGolpe < 0) m.passo();
    for (const p of m.pessoas) if (p.id >= sobra) matar(m, p.id);
    const t = m.t;
    while (m.fase !== 'fim' && m.t < t + 40) m.passo();
    assert.equal(m.fase, 'fim');
    assert.equal(m.pessoas.filter((p) => p.estado !== 'morto').length, sobra);
  }
});
