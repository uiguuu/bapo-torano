import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { Mundo } from '../src/sim/mundo.ts';
import type { conferir } from './regras.ts';

const RODADAS = 120, BLOCOS = 6;

test('a mesma semente repete a rodada e sementes diferentes variam', () => {
  const corre = (s: number) => { const m = new Mundo(s); for (let i = 0; i < 60 * 60; i++) m.passo(); return m.assinatura(); };
  assert.equal(corre(42), corre(42));
  assert.notEqual(corre(42), corre(43));
});

test('o elenco tem de 20 a 30 pessoas com nomes únicos', () => {
  const m = new Mundo(1);
  assert.ok(m.pessoas.length >= 20 && m.pessoas.length <= 30);
  assert.equal(new Set(m.pessoas.map((p) => p.nome)).size, m.pessoas.length);
});

test('reiniciar no meio da confusão devolve gente e móveis inteiros', () => {
  const novo = new Mundo(8), m = new Mundo(8);
  while (m.contagem.garrafas < 3) m.passo();
  const r = new Mundo(m.semente);
  assert.equal(r.assinatura(), novo.assinatura());
  assert.ok(r.pessoas.every((p) => p.vida === 100 && !p.envolvido));
  assert.ok(r.objetos.every((o) => o.estado === 'pe'));
});

test('sem liberar a desavença, o boteco só vive a rotina', () => {
  const m = new Mundo(5, { incidentes: false });
  for (let i = 0; i < 60 * 180; i++) m.passo();
  assert.equal(m.fase, 'rotina');
  assert.equal(m.contagem.golpes + m.contagem.arremessos, 0);
});

test(`${RODADAS} rodadas respeitam as regras da simulação`, async () => {
  type Bloco = ReturnType<typeof conferir>;
  const n = RODADAS / BLOCOS;
  const blocos = await Promise.all(Array.from({ length: BLOCOS }, (_, i) => new Promise<Bloco>((ok, erro) => {
    const w = new Worker(new URL('./regras.ts', import.meta.url), { workerData: { de: i * n + 1, ate: (i + 1) * n } });
    w.once('message', ok); w.once('error', erro);
  })));
  const total = blocos[0].total;
  for (const b of blocos.slice(1)) for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += b.total[k];
  const duplas = new Set(blocos.flatMap((b) => b.duplas)), origens = new Set(blocos.flatMap((b) => b.origens)), finais = new Set(blocos.flatMap((b) => b.finais));
  console.log('totais', total, '| duplas iniciais', duplas.size, '| origens', [...origens].join(', '));
  assert.ok(duplas.size > RODADAS * 0.7, 'as rodadas começam sempre com as mesmas duplas');
  assert.equal(origens.size, 5);
  assert.equal(finais.size, RODADAS);
  assert.ok(total.acertos < total.arremessos, 'nenhum arremesso errou');
  assert.ok(total.terceiros > 0 && total.motivoMesa > 0 && total.escaparam > 0);
  assert.equal(total.apagoes, total.acordaram, 'quem só desmaia sempre acorda');
  assert.ok(total.comMorte > RODADAS * 0.35 && total.comMorte < RODADAS * 0.8, 'morte rara demais ou obrigatória');
  assert.ok(total.apagoes > total.mortes, 'desmaio deve ser mais comum que morte');
  assert.ok(total.semGolpe < RODADAS * 0.12, 'rodadas paradas demais');
});
