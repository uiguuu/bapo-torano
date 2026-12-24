import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOTECO_R, chao, NOMES_ESPERADOS } from './apoio/mapa.ts';
import { MAXIMO, MINIMO } from '../src/sim/bairro/povoar.ts';
import { QUARTEIRAO } from '../src/sim/bairro/quarteirao.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { emParalelo } from './apoio/paralelo.ts';
import type { Caso, correrBairro } from './bairro-rodadas.ts';

const b = QUARTEIRAO.bairro!;

test('todo lugar do quarteirão é alcançável a pé, com o corpo inteiro', () => {
  const alcanca = chao(new Mundo(1, { planta: QUARTEIRAO }));
  for (const [i, q] of b.paradas.entries()) assert.ok(alcanca(q.x, q.z), `parada ${i} em ${q.x}, ${q.z} (${b.regioes[q.regiao].nome})`);
  for (const e of b.equipes) for (const q of e.postos) assert.ok(alcanca(q.x, q.z), `posto em ${q.x}, ${q.z}`);
  for (const q of b.refugios) assert.ok(alcanca(q.x, q.z), `refúgio em ${q.x}, ${q.z} (${b.regioes[q.regiao].nome})`);
  for (const g of b.regioes) for (const q of g.portas) assert.ok(alcanca(q.x, q.z), `porta de ${g.nome} em ${q.x}, ${q.z}`);
});

test('cada ponto declarado está mesmo na região que diz', () => {
  assert.deepEqual(b.regioes.map((g) => g.nome), NOMES_ESPERADOS);
  for (const q of [...b.paradas, ...b.refugios]) assert.equal(b.regiaoEm(q.x, q.z), q.regiao, `${q.x}, ${q.z}`);
  for (const g of b.regioes) assert.equal(g.portas.length > 0, g.fechada, `${g.nome} fechada sem porta, ou aberta com porta`);
  assert.ok(b.regioes[BOTECO_R].portas.length >= 2, 'o boteco precisa de saída de verdade');
});

test('quem nasce no quarteirão nasce em lugar livre, com nome único', () => {
  for (const habitantes of [MINIMO, 100, 120, MAXIMO]) for (const s of [1, 2, 3]) {
    const m = new Mundo(s, { planta: QUARTEIRAO, habitantes }), alcanca = chao(m);
    assert.equal(m.pessoas.length, habitantes); assert.equal(new Set(m.pessoas.map((p) => p.nome)).size, habitantes);
    for (const p of m.pessoas) if (p.sentadoEm < 0 && p.estado !== 'sentado') assert.ok(alcanca(p.x, p.z), `${p.nome} nasceu presa em ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
  }
  assert.throws(() => new Mundo(1, { planta: QUARTEIRAO, habitantes: MAXIMO + 1 })); assert.throws(() => new Mundo(1, { planta: QUARTEIRAO, habitantes: MINIMO - 1 }));
});

test('parede fechada bloqueia a visão e a porta aberta não', () => {
  assert.equal(QUARTEIRAO.enxerga(-7, 0, -9, 0), false, 'boteco e padaria dividem parede');
  assert.equal(QUARTEIRAO.enxerga(-7.6, 3, -7.6, 6), false, 'fachada do boteco');
  assert.equal(QUARTEIRAO.enxerga(-2, 3, -2, 6), true, 'porta da frente do boteco');
  assert.equal(QUARTEIRAO.enxerga(7, -0.4, 9, -0.4), true, 'porta do beco');
  const vitrine = QUARTEIRAO.vidros[0], x = (vitrine.x0 + vitrine.x1) / 2, z = (vitrine.z0 + vitrine.z1) / 2, m = new Mundo(1, { planta: QUARTEIRAO });
  assert.equal(QUARTEIRAO.enxerga(x, z - 1, x, z + 1), true, 'vitrine deixa ver'); assert.equal(m.alcanca(x, z - 1, x, z + 1), false, 'e não deixa bater');
});

test('sem liberar a desavença o quarteirão circula e ninguém briga', () => {
  const m = new Mundo(5, { planta: QUARTEIRAO, habitantes: 100, incidentes: false }), estiveram = b.regioes.map(() => new Set<number>());
  for (let i = 0; i < 60 * 150; i++) { m.passo(); m.drenar(); if (i % 30 === 0) m.pessoas.forEach((p) => estiveram[p.regiao].add(p.id)); }
  assert.equal(m.fase, 'rotina'); assert.equal(m.contagem.golpes + m.contagem.arremessos, 0);
  assert.ok(m.pessoas.filter((p) => estiveram.filter((r) => r.has(p.id)).length > 1).length > 40, 'quase ninguém muda de lugar');
  for (const [i, r] of estiveram.entries()) assert.ok(r.size > 1, `ninguém passou por ${b.regioes[i].nome}`);
});

test('40 rodadas do quarteirão respeitam as regras, terminam e variam', async () => {
  const casos: Caso[] = Array.from({ length: 40 }, (_, i) => ({ semente: i + 1, habitantes: [120, 100, 146, 60][i % 4], rotas: i % 6 === 5 ? 'novas' : 'natural', perfil: (['rapido', 'rapido', 'carregado', 'rapido', 'v3'] as const)[i % 5] }));
  const r = await emParalelo<Caso, ReturnType<typeof correrBairro>>(new URL('./bairro-rodadas.ts', import.meta.url), [...casos, casos[0], casos[5]]);
  assert.equal(r[40].assinatura, r[0].assinatura, 'a mesma semente precisa repetir a rodada'); assert.equal(r[41].assinatura, r[5].assinatura);
  const rodadas = r.slice(0, 40), ficou = rodadas.filter((x) => x.envolvidos > 0 && x.saiu < 0).length, saiu = rodadas.filter((x) => x.saiu >= 0).length, travados = rodadas.reduce((s, x) => s + x.travados, 0);
  console.log(`ficou no bar ${ficou} | saiu ${saiu} | sem briga ${rodadas.filter((x) => !x.envolvidos).length} | travados ${travados} | maior duração ${Math.max(...rodadas.map((x) => x.duracao)).toFixed(0)} s`);
  for (const x of rodadas) { assert.ok(x.incidentes <= 1, `semente ${x.semente}: ${x.incidentes} incidentes iniciais`); assert.ok(x.registros, 'alguém entrou duas vezes na briga'); }
  assert.equal(new Set(rodadas.map((x) => x.assinatura)).size, 40);
  assert.ok(ficou > 0 && saiu > 0, 'as rodadas precisam poder ficar no bar e também sair');
  assert.ok(travados <= 5, `${travados} pessoas travadas`);
});
