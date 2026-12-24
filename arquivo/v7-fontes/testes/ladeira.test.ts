import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAXIMO, MINIMO } from '../src/sim/bairro/povoar.ts';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { DEGRAU } from '../src/sim/relevo.ts';
import { chao } from './apoio/mapa.ts';

const b = LADEIRA.bairro!, CENTRO: [number, number] = [2, 9.8];

test('todo lugar da ladeira é alcançável a pé, sem pular beirada', () => {
  const alcanca = chao(new Mundo(1, { planta: LADEIRA }), CENTRO), ruins: string[] = [];
  const ver = (nome: string, x: number, z: number) => { if (!alcanca(x, z)) ruins.push(`${nome} em ${x.toFixed(1)}, ${z.toFixed(1)}`); };
  for (const [i, q] of b.paradas.entries()) ver(`parada ${i} (${b.regioes[q.regiao].nome})`, q.x, q.z);
  for (const e of b.equipes) for (const q of e.postos) ver(`posto de ${b.regioes[e.regiao].nome}`, q.x, q.z);
  for (const q of b.refugios) ver(`refúgio de ${b.regioes[q.regiao].nome}`, q.x, q.z);
  for (const g of b.regioes) for (const q of g.portas) ver(`passagem de ${g.nome}`, q.x, q.z);
  assert.deepEqual(ruins, []);
});

test('cada ponto declarado está na região que diz', () => {
  const ruins = [...b.paradas, ...b.refugios].filter((q) => b.regiaoEm(q.x, q.z) !== q.regiao).map((q) => `${q.x}, ${q.z}: ${b.regioes[q.regiao].nome} ≠ ${b.regioes[b.regiaoEm(q.x, q.z)].nome}`);
  assert.deepEqual(ruins, []);
});

test('quem nasce na ladeira nasce em lugar livre, no chão, com nome único', () => {
  for (const habitantes of [MINIMO, 120, MAXIMO]) for (const s of [1, 2, 3]) {
    const m = new Mundo(s, { planta: LADEIRA, habitantes }), alcanca = chao(m, CENTRO);
    assert.equal(m.pessoas.length, habitantes); assert.equal(new Set(m.pessoas.map((p) => p.nome)).size, habitantes);
    for (const p of m.pessoas) { assert.equal(p.y, m.chao(p.x, p.z)); if (p.sentadoEm < 0) assert.ok(alcanca(p.x, p.z), `${p.nome} nasceu presa em ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`); }
  }
});

test('os caminhos calculados nunca pulam uma beirada', () => {
  const m = new Mundo(1, { planta: LADEIRA }), pontos = [...b.paradas, ...b.refugios];
  for (let i = 0; i < pontos.length; i++) {
    const a = pontos[i], c = pontos[(i * 37 + 11) % pontos.length], rota = m.grade.caminho(a.x, a.z, c.x, c.z); let x = a.x, z = a.z;
    for (let k = 0; k < rota.length; k += 2) {
      const n = Math.ceil(Math.hypot(rota[k] - x, rota[k + 1] - z) / 0.1);
      for (let j = 1, h = m.chao(x, z); j <= n; j++) { const y = m.chao(x + ((rota[k] - x) * j) / n, z + ((rota[k + 1] - z) * j) / n); assert.ok(Math.abs(y - h) < DEGRAU, `degrau de ${(y - h).toFixed(2)} entre ${a.x}, ${a.z} e ${c.x}, ${c.z}`); h = y; }
      x = rota[k]; z = rota[k + 1];
    }
  }
});
