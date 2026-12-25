// O andamento da ladeira. O ouro diz se uma rodada mudou; este diz se, mudando, ela continua sendo o mesmo jogo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITE, media, type Medida, medirTodas, SEMENTES } from './apoio/equilibrio.ts';

/** Médias das sementes 1 a 24 em 25/12/2026. Uma mudança de propósito que saia da faixa troca estes números e diz por quê. */
const HOJE: Partial<Record<keyof Medida, number>> = { duracao: 134, envolvidos: 73, mortes: 25.8, apagoes: 7.7, golpes: 296 };
const FOLGA = 0.3;

test(`${SEMENTES} rodadas da ladeira acabam, sem nada impossível, e duram e machucam como sempre`, async () => {
  const l = await medirTodas(Array.from({ length: SEMENTES }, (_, i) => i + 1));
  assert.ok(l.every((x) => x.duracao < LIMITE), 'uma rodada não acabou');
  for (const [de, hoje] of Object.entries(HOJE) as [keyof Medida, number][]) {
    const agora = media(l, de);
    assert.ok(Math.abs(agora / hoje - 1) < FOLGA, `${de}: média ${agora.toFixed(1)}, era ${hoje}`);
  }
  // Explosão é rara demais para uma média: hoje são 7 nas 24 rodadas.
  const explosoes = media(l, 'explosoes') * l.length;
  assert.ok(explosoes >= 1 && explosoes <= 24, `${explosoes} explosões`);
  const travados = media(l, 'travados') * l.length;
  assert.ok(travados <= 2, `${travados} vezes alguém andou sem sair do lugar`);
});
