// A ladeira e a vila não podem mudar sem querer. Mudou de propósito? Grave de novo com testes/ouro/gravar-mapas.ts e explique no commit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emParalelo } from './apoio/paralelo.ts';
import { CADA, CASOS, nome } from './ouro/casos-mapas.ts';
import type { Marca } from './ouro/correr-mapas.ts';

/** Em que trecho da rodada apareceu a primeira diferença. */
function onde(agora: Marca, ouro: Marca): string {
  const i = agora.marcas.findIndex((v, k) => v !== ouro.marcas[k]);
  if (i === 0) return 'já nasce diferente';
  return `diferente a partir de ${i < 0 ? 'depois do fim' : `${(i - 1) * CADA} a ${i * CADA} s`}; terminava ${ouro.fim}, agora ${agora.fim}`;
}

test(`${CASOS.length} rodadas da ladeira e da vila saem idênticas às gravadas`, async () => {
  const ouro = JSON.parse(readFileSync(new URL('./ouro/mapas.json', import.meta.url), 'utf8')) as Record<string, Marca>;
  const agora = await emParalelo<unknown, Marca>(new URL('./ouro/correr-mapas.ts', import.meta.url), CASOS);
  const mudaram = CASOS.flatMap((c, i) => {
    const antes = ouro[nome(c)];
    if (!antes) return [`${nome(c)}: sem gravação`];
    return JSON.stringify(agora[i]) === JSON.stringify(antes) ? [] : [`${nome(c)}: ${onde(agora[i], antes)}`];
  });
  assert.deepEqual(mudaram, []);
});
