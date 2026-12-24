// O quarteirão aprovado na versão 4 não pode mudar sem querer: compara com marcas gravadas pelo código arquivado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emParalelo } from './apoio/paralelo.ts';
import { CASOS_V4 } from './ouro/casos-v4.ts';
import type { Marca } from './ouro/correr-v4.ts';

test(`${CASOS_V4.length} rodadas do quarteirão saem idênticas às da versão 4`, async () => {
  const ouro = JSON.parse(readFileSync(new URL('./ouro/v4.json', import.meta.url), 'utf8')) as Marca[];
  assert.deepEqual(await emParalelo(new URL('./ouro/correr-v4.ts', import.meta.url), CASOS_V4, { fontes: new URL('../src/', import.meta.url).href }), ouro);
});
