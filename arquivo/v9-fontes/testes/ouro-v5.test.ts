// A ladeira da versão 5 é a referência da comparação: sem a briga nova, a mesma semente sai idêntica à do código arquivado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emParalelo } from './apoio/paralelo.ts';
import { CASOS_V5 } from './ouro/casos-v5.ts';
import type { Marca } from './ouro/correr-v4.ts';

test(`${CASOS_V5.length} rodadas da ladeira saem idênticas às da versão 5`, async () => {
  const ouro = JSON.parse(readFileSync(new URL('./ouro/v5.json', import.meta.url), 'utf8')) as Marca[];
  assert.deepEqual(await emParalelo(new URL('./ouro/correr-v5.ts', import.meta.url), CASOS_V5, { fontes: new URL('../src/', import.meta.url).href }), ouro);
});
