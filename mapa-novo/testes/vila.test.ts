import { viaDe, viasDe } from '../src/sim/ambiente/faixa.ts';
import { acender } from '../src/sim/fogo/chama.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escreverEndereco, lerEndereco } from '../src/jogo/endereco.ts';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';
import { auditar, mundoDaVila } from './apoio/auditoria-vila.ts';
import { Fiscal } from './apoio/fiscal.ts';

/** O bairro da rodada 1. O que muda de uma rodada para outra está em bairros.test.ts. */
const b = vilaDe(1).bairro!;

test('tudo na vila é alcançável a pé e ninguém nasce preso', () => { for (const s of [1, 2, 3]) assert.deepEqual(auditar(mundoDaVila(s)), [], `semente ${s}`); });
test('mil moradores, mil nomes', () => {
  const m = mundoDaVila(1); assert.equal(m.pessoas.length, 1000); assert.equal(new Set(m.pessoas.map((p) => p.nome)).size, 1000);
  const n = new Array(b.regioes.length).fill(0); for (const p of m.pessoas) n[p.regiao]++; for (const [i, r] of b.regioes.entries()) if (r.fechada) assert.ok(n[i] >= 3, `${r.nome} abriu com ${n[i]}`);
});
test('cada ponto declarado está na região que diz', () => { assert.deepEqual([...b.paradas, ...b.refugios].filter((q) => b.regiaoEm(q.x, q.z) !== q.regiao).map((q) => `${q.x},${q.z} ${b.regioes[q.regiao].nome}`), []); });
test('de todo lugar dá para chegar a todo lugar', () => {
  const c = b.regioes.map((r) => { const a = r.areas[0]; return { x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2 }; });
  for (let i = 0; i < c.length; i++) for (let j = 0; j < c.length; j++) if (i !== j) { const { d } = b.caminhada(c[i], c[j], []); assert.ok(Number.isFinite(d) && d < 260, `${b.regioes[i].nome} → ${b.regioes[j].nome}: ${d}`); }
});
test('o endereço abre a vila com mil moradores e com os ajustes dela', () => {
  const { rodada } = lerEndereco('#mapa=vila&rodada=8'); assert.deepEqual(rodada, rodadaPadrao('vila', 8)); assert.equal(rodada.moradores, 1000);
  const r = { ...rodadaPadrao('vila', 8), ajustes: { ...rodada.ajustes, contagio: 2.5, forca: 1.4 } }; assert.deepEqual(lerEndereco(escreverEndereco(r)).rodada, r); assert.equal(escreverEndereco(rodadaPadrao('vila', 8)), '#mapa=vila&rodada=8&moradores=1000');
});
test('voltar no tempo e seguir dá o mesmo que nunca ter voltado', () => {
  const nova = (): Mundo => criarMundo(rodadaPadrao('vila', 3)), m = nova(), FIM = 60 * 50; let foto; while (m.tick < FIM) { m.passo(); m.drenar(); if (m.tick === 60 * 38) foto = fotografar(m); }
  const fim = m.assinatura(); revelar(m, foto!); while (m.tick < FIM) { m.passo(); m.drenar(); } assert.equal(m.assinatura(), fim); const n = nova(); revelar(n, foto!); while (n.tick < FIM) { n.passo(); n.drenar(); } assert.equal(n.assinatura(), fim);
});
for (const s of [2, 5]) test(`nada impossível acontece em 60 segundos da rodada ${s}`, () => {
  const m = mundoDaVila(s), f = new Fiscal(m); while (m.t < 60) f.passo(); assert.ok(m.registro.length > 0); assert.ok(f.travados.length < 12, JSON.stringify(f.travados.slice(0, 12)));
});
test('as duas avenidas têm trânsito, cada carro na sua', () => {
  const m = mundoDaVila(3), vias = viasDe(m), rodou = vias.map(() => new Set<number>()); assert.equal(vias.length, 2);
  const nasceu = m.carros.map((c) => vias.indexOf(viaDe(m, c)));
  while (m.t < 12) { m.passo(); for (const c of m.carros) { const v = vias.indexOf(viaDe(m, c)); assert.equal(v, nasceu[c.id]); if (c.estado === 'andando') { rodou[v].add(c.id); assert.ok(Math.abs(c.z - vias[v].pista - 1) < 3.3, `carro ${c.id} em z ${c.z}`); } } }
  for (const r of rodou) assert.ok(r.size >= 3);
});
for (const [onde, x, z] of [['de cima', -20, 14], ['de baixo', 6, 38]] as const) test(`fogo na avenida ${onde}: os bombeiros chegam por ela`, () => {
  const m = mundoDaVila(4); while (m.t < 1) m.passo(); acender(m, x, z, -1);
  while (m.t < 40 && m.brigada?.etapa !== 'trabalhando') m.passo(); assert.equal(m.brigada?.etapa, 'trabalhando');
  for (const j of m.brigada!.jatos) { const p = m.pessoas[j.quem]; assert.ok(Math.abs(p.z - z) < 8, `${p.nome} desceu em z ${p.z.toFixed(1)}`); }
});
