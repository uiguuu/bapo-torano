import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { tentar } from '../src/sim/receitas/receitas.ts';
import { LOTES } from '../src/sim/vila/lotes.ts';
import { cabe, portasLivres, sortearLugares } from '../src/sim/vila/sorteio.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';
import { auditar, mundoDaVila } from './apoio/auditoria-vila.ts';
import { Fiscal } from './apoio/fiscal.ts';

/** A cada rodada a vila tem outros lugares nos mesmos lotes. Para conferir mais bairros de uma vez: BAIRROS=200 node --test testes/bairros.test.ts */
const QUANTOS = Number(process.env.BAIRROS ?? 14), SEMENTES = Array.from({ length: QUANTOS }, (_, i) => 101 + i * 37);
const resumo = (s: number) => sortearLugares(s).map((l) => `${l.tipo} ${l.nome} ${l.obra.pedido.semente}`).join('|');

test('todo lote é ocupado por algo que cabe, com porta livre e sem nome repetido', () => {
  for (const s of SEMENTES) {
    const lugares = sortearLugares(s); assert.equal(lugares.length, LOTES.length); assert.equal(lugares[0].tipo, 'bar'); assert.equal(new Set(lugares.map((l) => l.nome)).size, LOTES.length, `semente ${s}`);
    lugares.forEach((l, i) => { const { x0, x1, z0, z1, base, rua } = LOTES[i]; assert.deepEqual([l.x0, l.x1, l.z0, l.z1, l.base, l.rua], [x0, x1, z0, z1, base, rua]); assert.ok(cabe(l.tipo, l), `${l.nome} no lote ${i}`); assert.ok(portasLivres(l.obra, l), `${l.nome} no lote ${i}`); assert.ok(i === 0 || l.tipo !== 'bar'); });
    const n = new Map<string, number>(); for (const l of lugares) n.set(l.tipo, (n.get(l.tipo) ?? 0) + 1); assert.ok(n.size >= 8 && Math.max(...n.values()) <= 2, `semente ${s}: ${[...n]}`);
  }
});
test('se o sorteio falhar, o lugar de reserva de cada lote serve', () => {
  for (const l of LOTES) { const [tipo, semente] = l.reserva, o = tentar({ tipo, semente, larg: l.x1 - l.x0, prof: l.z1 - l.z0, rua: l.rua, saidas: l.saidas, janelas: l.janelas, altas: l.altas }); assert.ok(!Array.isArray(o) && portasLivres(o, l), `${tipo} ${semente}`); }
});
test('mesma semente, mesmo bairro; sementes diferentes, bairros diferentes', () => {
  assert.equal(new Set(SEMENTES.map(resumo)).size, QUANTOS); for (const s of SEMENTES.slice(0, 4)) assert.equal(resumo(s), resumo(s));
  assert.equal(vilaDe(7), vilaDe(7), 'repetir a rodada não monta outra vez'); const a = JSON.stringify(vilaDe(7)); vilaDe(8); vilaDe(9); vilaDe(10); assert.equal(JSON.stringify(vilaDe(7)), a);
});
test('em qualquer bairro, mil moradores nascem soltos e tudo é alcançável', () => {
  for (const s of SEMENTES) {
    const m = mundoDaVila(s), b = m.planta.bairro!, n = b.regioes.map(() => 0); for (const p of m.pessoas) n[p.regiao]++;
    assert.equal(m.pessoas.length, 1000); assert.deepEqual(auditar(m), [], `semente ${s}`); b.regioes.forEach((r, i) => assert.ok(!r.fechada || n[i] >= 3, `semente ${s}: ${r.nome} abriu com ${n[i]}`));
    assert.deepEqual([...b.paradas, ...b.refugios].filter((q) => b.regiaoEm(q.x, q.z) !== q.regiao), []);
    const praca = { x: 0, z: 17.2 }; for (const r of b.regioes) { const a = r.areas[0], { d } = b.caminhada(praca, { x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2 }, []); assert.ok(d < 200, `semente ${s}: ${r.nome} a ${d} m`); }
  }
});
test('dois mundos com bairros diferentes andam juntos sem se misturar', () => {
  const nova = (s: number) => criarMundo(rodadaPadrao('vila', s)), sozinho = (s: number) => { const m = nova(s); while (m.t < 25) { m.passo(); m.drenar(); } return m.assinatura(); };
  const a = nova(21), b = nova(22); assert.notEqual(a.planta, b.planta); while (a.t < 25) { a.passo(); a.drenar(); b.passo(); b.drenar(); } assert.deepEqual([a.assinatura(), b.assinatura()], [sozinho(21), sozinho(22)]);
});
for (const s of [138, 323, 582]) test(`nada impossível acontece em 40 segundos no bairro ${s}`, () => {
  const m = mundoDaVila(s), f = new Fiscal(m); while (m.t < 40) f.passo(); assert.ok(m.registro.length > 0); assert.ok(f.travados.length < 12, JSON.stringify(f.travados.slice(0, 12)));
});
