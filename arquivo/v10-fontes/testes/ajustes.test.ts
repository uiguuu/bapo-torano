// Os ajustes do painel fazem o que prometem e continuam repetíveis.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Mundo } from '../src/sim/mundo.ts';
import { type Ajustes, AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import { rodar, SEMENTES } from './apoio/rodar.ts';

test('os mesmos ajustes com a mesma semente repetem a rodada', () => {
  const a = { agressividade: 1.6, forca: 0.7, gravidade: 0.5, agarrao: 3 };
  assert.equal(rodar(21, a, 60).assinatura(), rodar(21, a, 60).assinatura());
  assert.notEqual(rodar(21, a, 60).assinatura(), rodar(21, {}, 60).assinatura());
  assert.equal(rodar(21, AJUSTES_PADRAO, 60).assinatura(), rodar(21, {}, 60).assinatura());
});

const LIMITE = 80; // segundos de rodada: a briga já se definiu e o teste não se arrasta
const soma = (a: Partial<Ajustes>, f: (m: Mundo) => number) => SEMENTES.reduce((s, x) => s + f(rodar(x, a, LIMITE)), 0);

test('cada ajuste muda a rodada na direção que o painel promete', () => {
  const golpes = (m: Mundo) => m.contagem.golpes, fugas = (m: Mundo) => m.contagem.fugas;
  assert.ok(soma({ agressividade: 2.2 }, golpes) > soma({ agressividade: 0.3 }, golpes) * 1.3, 'agressividade');
  assert.ok(soma({ coragem: 0.3 }, fugas) > soma({ coragem: 2.2 }, fugas) * 1.2, 'coragem');
  assert.equal(soma({ arremesso: 0 }, (m) => m.contagem.arremessos), 0, 'arremesso zerado');
  assert.equal(soma({ agarrao: 0 }, (m) => m.contagem.agarroes), 0, 'agarrão zerado');
  assert.ok(soma({ agarrao: 5 }, (m) => m.contagem.jogados) > soma({}, (m) => m.contagem.jogados) * 1.5, 'agarrão');
  assert.ok(soma({ forca: 2 }, (m) => m.contagem.apagoes / (m.contagem.golpes + 1)) > soma({ forca: 0.5 }, (m) => m.contagem.apagoes / (m.contagem.golpes + 1)), 'força');
});
