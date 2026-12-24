// O boteco aprovado não pode mudar sem querer: compara com assinaturas gravadas pelo código arquivado da versão 3.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emParalelo } from './apoio/paralelo.ts';
import { CASOS } from './ouro/casos.ts';
import type { Marca } from './ouro/correr.ts';

test(`${CASOS.length} rodadas do boteco e do pátio saem idênticas às da versão 3`, async () => {
  const ouro = JSON.parse(readFileSync(new URL('./ouro/v3.json', import.meta.url), 'utf8')) as Marca[];
  const agora = await emParalelo(new URL('./ouro/correr.ts', import.meta.url), CASOS, { fontes: new URL('../src/', import.meta.url).href });
  assert.deepEqual(agora, ouro);
});
