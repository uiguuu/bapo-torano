import assert from 'node:assert/strict';
import { test } from 'node:test';
import { padroes } from '../src/cenas/cena.ts';
import { abrir, andar, CENAS, disparar } from './apoio.ts';

/** Cada ajuste no mínimo e no máximo, um de cada vez, e cada opção de cada escolha. Dividido em três arquivos para rodar junto. */
export function extremos(parte: number): void {
  const casos = CENAS.flatMap((c) => c.ajustes.flatMap((a) => (a.tipo === 'faixa' ? [a.de, a.ate] : a.tipo === 'escolha' ? a.opcoes.map((_, i) => i) : [0, 1]).filter((v) => v !== padroes(c)[a.id]).map((v) => ({ c, a, v }))));
  for (const { c, a, v } of casos.filter((_, i) => i % 3 === parte)) test(`${c.nome}: ${a.nome} = ${v}`, () => {
    const s = andar(abrir(c.id, { [a.id]: v }), 45); for (const e of s.mundo.estruturas) assert.equal(e.dePe, 1, 'de pé antes do evento'); assert.ok(s.mundo.bonecos.every((b) => b.emPe), 'ninguém caiu antes da hora');
    let veloz = 0; andar(disparar(s), 200, () => { for (const x of s.mundo.corpos) if (!x.dorme) veloz = Math.max(veloz, Math.hypot(x.v.x, x.v.y, x.v.z)); });
    assert.ok(s.mundo.sao()); assert.ok(veloz < 45, `algo chegou a ${veloz.toFixed(0)} m/s`); assert.ok(s.mundo.soltos <= s.mundo.o.limite + 12); s.mundo.descartar();
  });
}
