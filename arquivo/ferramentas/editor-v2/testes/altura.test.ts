import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Malha } from '../src/analise/malha.ts';
import { comConteudo, girarItens, ligacaoNova } from '../src/modelo/acoes.ts';
import { alturasDe, aparece, lanceDe, paradas, reassentar } from '../src/modelo/alturas.ts';
import { alturaDoTerreno, aplainar, comAlturas, esculpir, extremos, inclinacaoEm, inclinar, redimensionar } from '../src/modelo/relevo.ts';
import type { Item, Ligacao, Mapa, Terreno } from '../src/modelo/tipos.ts';
import { andar, avisosDe, calcada, casa, mapaCom, movel, rua } from './apoio.ts';

const T: Terreno = { largura: 40, profundidade: 28, piso: 'grama' };
const textos = (m: Mapa) => avisosDe(m).map((a) => a.texto.replaceAll('\u00a0', ' ')), perto = (a: number, b: number, f = 0.02) => assert.ok(Math.abs(a - b) <= f, `${a} longe de ${b}`);
const so = (m: Mapa, r: RegExp) => { const t = textos(m); assert.equal(t.length, 1, t.join('\n') || 'nenhum aviso'); assert.match(t[0], r); };
let n = 0; const liga = (l: Partial<Ligacao>): Ligacao => ({ id: `l${++n}`, tipo: 'ligacao', forma: 'escada', x: 0, z: 0, giro: 0, largura: 1.4, profundidade: 4, ...l });
const passeio = () => calcada(0, 9, 38, 3), sobrado = (o = {}) => casa(0, 2, { largura: 10, profundidade: 10, andares: 2, ...o });
const ladeira = (desnivel: number, ...itens: Item[]): Mapa => ({ ...mapaCom(...itens), terreno: inclinar(T, desnivel, 'fundo') });

test('ladeira reta, pincéis e platô', () => {
  const t = inclinar(T, 4, 'fundo'); perto(alturaDoTerreno(t, 0, 14), 0); perto(alturaDoTerreno(t, 0, -14), 4); perto(alturaDoTerreno(t, 13.3, 0), 2); perto(inclinacaoEm(t, 0, 0), 4 / 28); assert.deepEqual(extremos(t), [0, 4]);
  assert.equal(inclinar(T, 0, 'fundo').relevo, undefined, 'plano no zero não guarda relevo');
  const m = esculpir(T, 'subir', 5, 5, 3, 1); perto(alturaDoTerreno(m, 5, 5), 1); assert.equal(alturaDoTerreno(m, 9, 5), 0); assert.deepEqual(esculpir(m, 'baixar', 5, 5, 3, 1).relevo, undefined);
  const p = aplainar(t, { x0: -3, x1: 3, z0: -3, z1: 3 }, 2); for (const [x, z] of [[-3, -3], [3, 3], [0, 0]]) perto(alturaDoTerreno(p, x, z), 2);
  const g = redimensionar(t, { largura: 60, profundidade: 40 }); perto(alturaDoTerreno(g, 0, 0), 2, 0.05); perto(alturaDoTerreno(g, 25, -14), 4, 0.1); perto(alturaDoTerreno(g, 0, -20), 4);
});
test('edifício assenta na altura da entrada; cota fixa manda', () => {
  const c = casa(0, 0), m = ladeira(4, c, movel('mesa', 0, 0), movel('mesa', 10, 0)), a = alturasDe(m); perto(a.de(c), 4 * (1 - (3.4 + 14) / 28)); assert.equal(a.de(m.itens[1]), a.de(c)); perto(a.de(m.itens[2]), 2);
  assert.equal(alturasDe({ ...m, itens: [{ ...c, cota: 7 }] }).de({ ...c, cota: 7 }), 7);
});
test('mapa plano da V1 continua com uma camada e sem altura', () => { const m = new Malha(mapaCom(passeio(), casa(0, 0))); assert.equal(m.camadas, 1); assert.equal(m.y, null); });
test('porta fora da altura do chão avisa; na altura certa, não', () => {
  assert.deepEqual(textos(ladeira(3, passeio(), casa(0, 4))), []);
  so(ladeira(3, passeio(), casa(0, 4, { portas: [{ lado: 'frente', posicao: 0, largura: 1.2 }, { lado: 'fundo', posicao: 0, largura: 1.2 }] })), /Entrada 2 .* fica 0,7\d? m abaixo do chão de fora/);
  so(ladeira(3, passeio(), casa(0, 4, { cota: 2 })), /A entrada .* fica .* acima do chão/);
});
test('sobrado sem escada avisa; com escada, o trajeto sobe e a escada abre a laje', () => {
  so(mapaCom(passeio(), sobrado()), /Ninguém chega ao 1º andar de/);
  const e = liga({ x: 3, z: 1, ate: 1 }), m = mapaCom(passeio(), sobrado(), e), k = lanceDe(e, m); assert.deepEqual([k.y0, k.y1, k.achou], [0, 3, true]); assert.deepEqual(textos(m), []);
  const r = andar(m, { x: 0, z: 9 }, { x: -3, z: 0, andar: 1 } as never); assert.ok(r.chega, r.motivo); perto(r.pontos.at(-1)!.y!, 3); assert.equal(r.pontos.at(-1)!.andar, 1); assert.ok(r.pontos.some((p) => p.y! > 1 && p.y! < 2), 'passa pelo meio da escada');
  const g = new Malha(m); assert.equal(g.livre[g.indice(3, 1, 1)], 0, 'vão na laje'); assert.equal(g.livre[g.indice(-3, 1, 1)], 1);
  assert.match(andar(mapaCom(passeio(), sobrado()), { x: 0, z: 9 }, { x: -3, z: 0, andar: 1 } as never).motivo, /Não há escada, rampa, elevador ou porta livre até o 1º andar/);
});
test('o caminho nunca pula de altura fora do elevador', () => {
  const m = ladeira(3, passeio(), sobrado({ portas: [{ lado: 'frente', posicao: 0, largura: 1.2 }] }), liga({ x: 3, z: 1, ate: 1 })), r = andar(m, { x: -15, z: 9 }, { x: -3, z: 0, andar: 1 } as never); assert.ok(r.chega, r.motivo);
  for (let i = 1; i < r.pontos.length; i++) { const a = r.pontos[i - 1], b = r.pontos[i], d = Math.hypot(a.x - b.x, a.z - b.z); assert.ok(d < 0.8 && Math.abs(a.y! - b.y!) <= d * 0.85 + 0.36, `${JSON.stringify(a)} ${JSON.stringify(b)}`); }
});
test('elevador para em todos os pisos e no terraço', () => {
  const e = liga({ forma: 'elevador', x: 3, z: 0, largura: 2, profundidade: 2, ate: 3 }), m = mapaCom(passeio(), sobrado({ andares: 3, telhado: 'terraco' }), e); assert.deepEqual(paradas(e, m).map((p) => [p.andar, p.y]), [[0, 0], [1, 3], [2, 6], [3, 9]]); assert.deepEqual(textos(m), []);
  const r = andar(m, { x: 0, z: 9 }, { x: -2, z: 0, andar: 3 } as never); assert.ok(r.chega); assert.ok(r.segundos > r.metros / 1.3 + 7.9, 'conta a espera'); perto(r.pontos.at(-1)!.y!, 9);
  assert.match(textos({ ...m, itens: [...m.itens, movel('balcao', 3, 1.8)] }).join('\n'), /porta tapada no térreo/);
});
test('escada e elevador na rua vencem um barranco', () => {
  const barranco = comAlturas(T, (_x, z) => (z < 0 ? 4 : 0)), base = [calcada(0, 9, 38, 3), calcada(0, -9, 38, 3)], de = { x: -5, z: 9 }, para = { x: -5, z: -9 };
  const m = (...i: Item[]): Mapa => ({ ...mapaCom(...base, ...i), terreno: barranco }); assert.equal(andar(m(), de, para).chega, false);
  const s = m(liga({ x: 0, z: 1, profundidade: 6 })); assert.deepEqual(textos(s), []); const r = andar(s, de, para); assert.ok(r.chega, r.motivo); perto(r.pontos.at(-1)!.y!, 4);
  const e = m(liga({ forma: 'elevador', x: 0, z: -0.2, largura: 2, profundidade: 2 })); assert.deepEqual(textos(e), []); assert.ok(andar(e, de, para).chega);
});
test('porta do andar de cima dá na rua de trás, mais alta', () => {
  const m = (y: number): Mapa => ({ ...mapaCom(calcada(0, 9, 38, 3), calcada(0, -9, 38, 3), casa(0, 2, { largura: 8, profundidade: 10, andares: 2, portas: [{ lado: 'frente', posicao: 0, largura: 1.2 }, { lado: 'fundo', posicao: 0, largura: 1.2, andar: 1 }] })), terreno: comAlturas(T, (_x, z) => (z < -2 ? y : 0)) });
  assert.deepEqual(textos(m(3)), []); assert.match(textos(m(1)).join('\n'), /Entrada 2 .* do 1º andar fica 2 m acima do chão de fora/);
});
test('escada que não chega, íngreme, solta e rampa forte avisam', () => {
  so(mapaCom(passeio(), sobrado(), liga({ x: 3, z: 1, ate: 1 }), liga({ x: -10, z: 0, ate: 1 })), /não chega a lugar nenhum: não há 1º andar/); assert.match(textos(mapaCom(passeio(), sobrado(), liga({ x: 3, z: 1, ate: 1, profundidade: 2 }))).join(), /íngreme demais: sobe 3 m em 2 m/);
  assert.match(textos(mapaCom(passeio(), sobrado(), liga({ x: 3, z: 1, ate: 1, altura: 2 }))).join(), /acaba 1 m abaixo do piso/); so(mapaCom(passeio(), liga({ x: 0, z: 0 })), /não vence altura nenhuma/); assert.match(textos(mapaCom(passeio(), sobrado(), liga({ forma: 'rampa', x: 3, z: 1, ate: 1, profundidade: 6 }))).join(), /íngreme demais: 50%/);
});
test('peças só batem em quem está no mesmo andar', () => {
  const e = liga({ x: 3, z: 1, ate: 1 }), m = mapaCom(passeio(), sobrado(), e, { ...movel('mesa', -2, 0), andar: 1 } as Item, movel('mesa', -2, 0)); assert.deepEqual(textos(m), []);
  so(mapaCom(passeio(), casa(0, 0), { ...movel('mesa', 0, 0), andar: 1 } as Item), /está no 1º andar, mas ali não existe esse piso/); so({ ...m, itens: [...m.itens, movel('mesa', 3, 1.5)] }, /está em cima de “Escada”/);
});
test('levar a casa leva a escada e os móveis de cima; girar mantém', () => {
  const s = sobrado(), e = liga({ x: 3, z: 1, ate: 1 }), c = { ...movel('mesa', -2, 0), andar: 1 } as Item, m = mapaCom(s, e, c); assert.deepEqual([...comConteudo(m, new Set([s.id]))].sort(), [s.id, e.id, c.id].sort());
  const g = girarItens(m, new Set([s.id, e.id, c.id]), 1, new Set([s.id])); assert.equal(lanceDe(g.itens[1] as Ligacao, g).achou, true); assert.equal((g.itens[2] as { andar: number }).andar, 1);
});
test('o que aparece em cada andar', () => {
  const s = sobrado(), e = liga({ x: 3, z: 1, ate: 1 }), em1 = { ...movel('mesa', -2, 0), andar: 1 } as Item, em0 = movel('mesa', -2, 1), fora = movel('poste', 15, 0), r = rua(0, 12, 20, 3), m = mapaCom(s, e, em1, em0, fora, r), v = (k: number, so = false) => [e, em1, em0, fora, r].map((i) => aparece(i, m, k, so));
  assert.deepEqual(v(0), [true, false, true, true, true]); assert.deepEqual(v(1), [true, true, false, true, true]); assert.deepEqual(v(1, true), [true, true, false, false, true]);
  const saiu = { ...m, itens: m.itens.map((i) => (i.id === em1.id ? { ...i, x: 15, z: 3 } : i)) }; assert.equal('andar' in reassentar(saiu, new Set([em1.id]), m).itens[2], false);
});
test('ligação nova guarda só o que não é padrão', () => { assert.deepEqual(Object.keys(ligacaoNova('escada', 0, 0, 0, 0, 0)).sort(), ['forma', 'giro', 'id', 'largura', 'profundidade', 'tipo', 'x', 'z']); assert.equal(ligacaoNova('rampa', 0, 0, 0, 1, 2).ate, 2); });
test('malha com relevo e três pisos no limite do terreno não trava', () => {
  const itens = [calcada(0, 90, 198, 6), ...Array.from({ length: 60 }, (_, i) => casa((i % 10) * 18 - 81, Math.floor(i / 10) * 20 - 60, { largura: 12, profundidade: 12, andares: 3 }))], m: Mapa = { ...mapaCom(...itens), terreno: inclinar({ largura: 200, profundidade: 200, piso: 'grama' }, 20, 'fundo') }, t = performance.now(); avisosDe(m); const d = performance.now() - t; assert.ok(d < 4000, `${d} ms`); console.log(`  ${Math.round(d)} ms`);
});
