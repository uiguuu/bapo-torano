// A briga esfria e volta: a rodada não acaba com a maioria de pé, não fica parada e também não se arrasta para sempre.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { vivo } from '../src/sim/estados.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { bastam, RETORNO, temMais } from '../src/sim/regras/retorno.ts';
import { emParalelo } from './apoio/paralelo.ts';
import type { CasoRitmo, Ritmo } from './ritmo-rodadas.ts';

const novo = (semente: number) => criarMundo(rodadaPadrao('ladeira', semente));
const andar = (m: Mundo, segundos: number, aCada = () => {}) => { const ate = m.t + segundos; while (m.t < ate && m.fase !== 'fim') { aCada(); m.passo(); m.drenar(); } };

/** Antes da retomada, 6, 18, 20 e 36 acabavam em menos de um minuto com quase todo mundo de pé; 2 e 35 paravam por mais de 20 segundos; 31 terminava com 88% vivos. */
test('como o jogo abre, a rodada termina com a minoria de pé e sem silêncio comprido', async () => {
  const r = await emParalelo<CasoRitmo, Ritmo>(new URL('./ritmo-rodadas.ts', import.meta.url), [2, 6, 18, 20, 31, 35, 36, 104].map((semente) => ({ semente })));
  for (const x of r) {
    const qual = `semente ${x.semente}: ${x.vivos} de ${x.total} vivos, ${x.duracao.toFixed(0)} s, pausa de ${x.maiorPausa.toFixed(1)} s`;
    assert.ok(x.acabou && x.duracao < RETORNO.teto + 60, qual); assert.ok(x.vivos * 2 < x.total, qual); assert.ok(x.vivos > 0, qual); assert.ok(x.maiorPausa < 20, qual);
  }
  // Nem todas iguais: cada rodada tem o seu tamanho e o seu tanto de sobreviventes.
  const varia = (f: (x: Ritmo) => number) => Math.max(...r.map(f)) - Math.min(...r.map(f));
  assert.ok(varia((x) => x.duracao) > 40); assert.ok(varia((x) => x.vivos) > 5);
});

test('se ninguém quer mais brigar, a rodada acaba sozinha e ninguém morre por isso', () => {
  const m = novo(20), manso = () => { for (const p of m.pessoas) { p.disposicao = -9; p.ofensa = null; } };
  andar(m, 6); const antes = m.mortes.length; andar(m, 120, manso);
  assert.equal(m.fase, 'fim'); assert.equal(m.mortes.length, antes); assert.ok(m.t > RETORNO.desiste && m.t < 100, `${m.t.toFixed(0)} s`);
});

test('passou do teto, ninguém mais recomeça e a rodada fecha do jeito que estiver', () => {
  const m = novo(5); andar(m, 60); assert.ok(temMais(m)); m.t += RETORNO.teto; m.tViolencia = m.t; assert.ok(!temMais(m));
  const de = m.t; andar(m, 240); assert.equal(m.fase, 'fim'); assert.ok(m.t - de < 200);
});

test('a retomada só dá o motivo: ninguém se machuca nem morre no passo em que ela age', () => {
  const m = novo(18); andar(m, 25); let agiu = 0;
  while (m.t < 60) {
    m.passo(); const ev = m.drenar();
    if (ev.some((e) => e.tipo === 'motivo' && e.causa === 'rixa')) agiu++;
    for (const e of ev) if (e.tipo === 'morreu') assert.ok(e.dano, 'toda morte tem uma pancada por trás');
  }
  assert.ok(agiu > 0);
});

test('quantos bastam para acabar muda de uma rodada para outra e nunca é a maioria', () => {
  const m = novo(1), v = Array.from({ length: 60 }, (_, i) => bastam({ ...m, semente: i + 1, pessoas: m.pessoas } as Mundo) / 120);
  assert.ok(v.every((x) => x >= RETORNO.sobra[0] && x <= RETORNO.sobra[1] && x < 0.5)); assert.ok(Math.max(...v) - Math.min(...v) > 0.12);
});

test('a mesma semente dá a mesma rodada, também voltando no tempo no meio da retomada', () => {
  const m = novo(18); andar(m, 45); const f = fotografar(m); andar(m, 25); const a = m.assinatura(); revelar(m, f); andar(m, 25); assert.equal(m.assinatura(), a);
  const n = novo(18); andar(n, 45); andar(n, 25); assert.equal(n.assinatura(), a); assert.ok(n.pessoas.some(vivo));
});

test('antes de começar, nas demonstrações e nas rodadas antigas a retomada não existe', () => {
  const r = rodadaPadrao('ladeira', 3);
  assert.ok(criarMundo(r).retorno); assert.ok(!criarMundo(r, false).retorno); assert.ok(!criarMundo({ ...r, ensaio: 'escada' }).retorno); assert.ok(!criarMundo({ ...r, ajustes: { ...r.ajustes, motoristas: 0 } }).retorno);
  for (const mapa of ['quarteirao', 'boteco'] as const) assert.ok(!criarMundo(rodadaPadrao(mapa, 3)).retorno);
});
