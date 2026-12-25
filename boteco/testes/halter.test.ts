import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { FICHAS } from '../src/sim/objetos/fichas.ts';
import { sofrerAcidente } from '../src/sim/regras/acidentes.ts';
import { acharArma } from '../src/sim/regras/armas.ts';
import { impacto } from '../src/sim/regras/combate.ts';
import { armarDefesa, estaProtegido } from '../src/sim/regras/defesa.ts';
import type { Objeto, Pessoa, TipoObjeto } from '../src/sim/tipos.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';
import { comoMorreu } from '../src/ui/textos.ts';
import { mundoDaVila } from './apoio/auditoria-vila.ts';

/** Duas pessoas e um objeto num pedaço vazio de rua; todo o resto fica longe. O objeto está a meio metro da primeira. */
function cena(tipo: TipoObjeto, semente = 2): { m: Mundo; p: Pessoa; q: Pessoa; o: Objeto } {
  const m = mundoDaVila(semente, 40), [p, q] = m.pessoas, o = m.objetos.find((x) => x.tipo === tipo)!, { rua } = m.planta.bairro;
  const x = 0, z = (rua.z0 + rua.z1) / 2, longe = { x: -40, z, px: -40, pz: z };
  for (const c of m.carros) c.x = -45;
  for (const g of m.pessoas) if (g !== p && g !== q) Object.assign(g, longe);
  for (const g of m.objetos) if (g !== o) Object.assign(g, longe);
  Object.assign(p, { x, z, px: x, pz: z, y: 0, sentadoEm: -1, estado: 'parado', item: -1, quer: -1, papel: 'morador' });
  Object.assign(q, { x: x + 3, z, px: x + 3, pz: z, y: 0, sentadoEm: -1, estado: 'parado', item: -1, quer: -1 });
  Object.assign(o, { x: x + 0.5, z, px: x + 0.5, pz: z, y: 0, estado: 'pe', ocupante: -1, reserva: -1, mesa: -1, vx: 0, vz: 0 });
  m.moveisPerto.anotar(m.objetos, m.quantosMoveis); m.gentePerto.anotar(m.pessoas);
  return { m, p, q, o };
}

test('quem não tem força não pega o halter, e uma cadeira qualquer um pega', () => {
  const { m, p, o } = cena('halter'), { forca } = FICHAS.halter.pega!;
  p.forca = forca - 0.01; assert.equal(acharArma(m, p, 1.9), null);
  p.forca = forca; assert.equal(acharArma(m, p, 1.9), o);
  const c = cena('cadeira'); c.p.forca = 0.15; assert.equal(acharArma(c.m, c.p, 1.9), c.o);
  const fortes = mundoDaVila(2).pessoas.filter((x) => x.forca >= forca).length;
  assert.ok(fortes > 200 && fortes < 500, `${fortes} de 1000 conseguem: nem todo mundo, nem quase ninguém`);
});

test('halter arremessado machuca mais que cadeira', () => {
  const dano = (tipo: TipoObjeto, semente: number) => {
    const { m, p, q, o } = cena(tipo, semente);
    Object.assign(o, { estado: 'voando', ativo: true, autor: p.id, pretendido: q.id, x: q.x - 0.3, z: q.z, y: 1, vx: 5, vz: 0 });
    const antes = q.vida, trauma = q.trauma; impacto(m, o, q);
    return { vida: antes - q.vida, trauma: q.trauma - trauma };
  };
  for (const s of [1, 2, 3, 4]) {
    const h = dano('halter', s), c = dano('cadeira', s);
    assert.ok(c.vida > 0 && h.vida > c.vida, `semente ${s}: ${h.vida} contra ${c.vida}`); assert.ok(h.trauma > c.trauma);
  }
});

test('correndo se tropeça no halter do jeito que ele está; na cadeira, só depois de derrubada', () => {
  const tombos = (tipo: TipoObjeto, estado: Objeto['estado']) => {
    const { m, p, o } = cena(tipo); let n = 0;
    for (let i = 0; i < 300; i++) {
      Object.assign(p, { x: o.x - 0.2, z: o.z, vx: 3, vz: 0, kx: 0, kz: 0, estado: 'fugindo', tAcidente: -99, vida: 100, trauma: 0 }); o.estado = estado;
      if (sofrerAcidente(m, p)) n++;
    }
    return n;
  };
  assert.ok(tombos('halter', 'pe') > 30); assert.ok(tombos('halter', 'caida') > 30);
  assert.equal(tombos('cadeira', 'pe'), 0); assert.ok(tombos('cadeira', 'caida') > 30);
});

test('quem morre tropeçando no halter é contado como halter, e não como cadeira', () => {
  const { m, p, q, o } = cena('halter');
  for (let i = 0; i < 400 && !m.mortes.length; i++) {
    Object.assign(p, { x: o.x - 0.2, z: o.z, vx: 3, vz: 0, kx: 0, kz: 0, estado: 'fugindo', tAcidente: -99, vida: 1, trauma: 500 }); o.autor = q.id;
    sofrerAcidente(m, p);
  }
  assert.equal(m.mortes[0].tropecouEm, 'halter'); assert.equal(comoMorreu(m.mortes[0], m.pessoas), `Tropeçou no halter largado por ${q.nome}`);
});

test('o halter não serve de escudo', () => {
  const armou = (tipo: TipoObjeto) => { const { m, p, q } = cena(tipo); p.forca = 1; p.coragem = 1; let n = 0; for (let i = 0; i < 40; i++) if (armarDefesa(m, p, q, 0.5)) n++; return n; };
  assert.equal(armou('halter'), 0); assert.ok(armou('cadeira') > 0);
  const naMao = (tipo: TipoObjeto) => { const { m, p, q, o } = cena(tipo); Object.assign(o, { estado: 'mao', reserva: p.id }); Object.assign(p, { item: o.id, estado: 'mirando', dir: Math.PI / 2 }); return estaProtegido(m, p, q); };
  assert.equal(naMao('halter'), false); assert.equal(naMao('cadeira'), true);
});

test('só há halter dentro de academia, no chão livre e em pouca quantidade', () => {
  assert.equal(LADEIRA.soltos.length, 0); let com = 0;
  for (let s = 1; s <= 12; s++) {
    const v = vilaDe(s), academias = v.lugares.filter((l) => l.obra.pedido.tipo === 'academia'); com += +(v.soltos.length > 0);
    assert.ok(v.soltos.length <= 6 * academias.length, `semente ${s}: ${v.soltos.length} halteres`);
    for (const h of v.soltos) {
      assert.equal(h.tipo, 'halter');
      assert.ok(academias.some((l) => h.x > l.x0 && h.x < l.x1 && h.z > l.z0 && h.z < l.z1), `semente ${s}: halter fora da academia`);
      assert.ok(!v.fixos.some((r) => h.x > r.x0 - 0.18 && h.x < r.x1 + 0.18 && h.z > r.z0 - 0.18 && h.z < r.z1 + 0.18), `semente ${s}: halter dentro de um móvel`);
    }
  }
  assert.ok(com >= 8, `${com} de 12 bairros com halter`);
});
