// Com os motoristas desligados, a mesma semente sai idêntica à do código arquivado da versão 6.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emParalelo } from './apoio/paralelo.ts';
import { CASOS_V6 } from './ouro/casos-v6.ts';
import type { Marca } from './ouro/correr-v4.ts';

test(`${CASOS_V6.length} rodadas da ladeira saem idênticas às da versão 6`, async () => {
  const ouro = JSON.parse(readFileSync(new URL('./ouro/v6.json', import.meta.url), 'utf8')) as Marca[];
  assert.deepEqual(await emParalelo(new URL('./ouro/correr-v6.ts', import.meta.url), CASOS_V6, { fontes: new URL('../src/', import.meta.url).href }), ouro);
});
