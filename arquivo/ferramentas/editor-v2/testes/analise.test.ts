import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapaDeExemplo } from '../src/modelo/exemplo.ts';
import { meiosFios, riscosDaRua } from '../src/modelo/pintura.ts';
import type { Mapa } from '../src/modelo/tipos.ts';
import { andar, avisosDe, calcada, casa, mapaCom, modulosDeTeste, movel, rua } from './apoio.ts';

const textos = (m: Mapa) => avisosDe(m).map((a) => a.texto.replaceAll('\u00a0', ' '));
const so = (m: Mapa, r: RegExp) => { const t = textos(m); assert.equal(t.length, 1, t.join('\n') || 'nenhum aviso'); assert.match(t[0], r); };
const passeio = () => calcada(0, 5, 30, 3);

test('o mapa de exemplo não tem nenhum aviso e os trajetos chegam', () => { const m = mapaDeExemplo(); assert.deepEqual(textos(m), []); for (const t of m.trajetos) { const r = andar(m, t.de, t.para); assert.ok(r.chega); assert.equal(r.foraDaFaixa, false); } });
test('encostar não é sobrepor', () => { assert.deepEqual(textos(mapaCom(passeio(), casa(0, 0.5), casa(6, 0.5), casa(-6, 0.5))), []); });
test('construções no mesmo lugar, na rua, na calçada e fora do terreno', () => {
  so(mapaCom(passeio(), casa(0, 0.5), casa(5, 0.5)), /ocupam o mesmo lugar, num trecho de 1 m por 6 m/);
  so(mapaCom(passeio(), casa(0, 0.5), rua(5, 0, 6, 6)), /invade a rua em 1 m/); so(mapaCom(passeio(), casa(0, 1)), /avança 0,5 m sobre a calçada/);
  so(mapaCom(passeio(), casa(-18, 0.5)), /passa da borda do terreno/); so(mapaCom(rua(0, 0, 10, 6), calcada(0, 3, 10, 2)), /rua ocupam o mesmo lugar/);
  assert.deepEqual(textos(mapaCom(calcada(0, 0, 20, 20), casa(0, 0))), [], 'construção inteira dentro de uma praça é permitida');
});
test('móveis que se atravessam ou furam parede', () => {
  so(mapaCom(movel('mesa', 0, 0), movel('mesa', 0.5, 0)), /ocupam o mesmo lugar/); assert.deepEqual(textos(mapaCom(movel('mesa', 0, 0), movel('mesa', 0.86, 0))), []);
  so(mapaCom(passeio(), casa(0, 0.5), movel('sinuca', 2.5, -0.5)), /“Mesa de sinuca” atravessa a parede/); so(mapaCom(rua(0, 0, 12, 6), movel('banco', 0, 0)), /no meio da rua/); assert.deepEqual(textos(mapaCom(rua(0, 0, 12, 6), movel('carro', 0, 0))), []);
  assert.deepEqual(textos(mapaCom(movel('arvore', 0, 0), movel('banco', 0, 0.7))), [], 'banco na sombra da copa pode'); so(mapaCom(movel('faixa', 0, 0)), /não está toda em cima de uma rua/);
});
test('caixa sólida de módulo conta como parede; caixa alta e caixa vazada não', () => {
  const modulos = modulosDeTeste(), com = (...i: Parameters<typeof mapaCom>) => ({ ...mapaCom(passeio(), { id: 'a', tipo: 'modulo', modulo: 'padaria-de-teste', x: 0, z: -0.5, giro: 0 }, ...i), modulos });
  assert.deepEqual(textos(com()), []); so(com(movel('mesa', 0, -2)), /bate numa peça de “Padaria de teste”/); assert.deepEqual(textos(com(movel('mesa', -3, 1))), []);
});
test('edifício sem entrada, porta tapada por fora e por dentro, porta estreita', () => {
  so(mapaCom(passeio(), casa(0, 0.5, { portas: [] })), /não tem entrada/);
  so(mapaCom(passeio(), casa(0, 0.5), movel('balcao', 0, 4.2)), /tapada do lado de fora por “Balcão”/); so(mapaCom(passeio(), casa(0, 0.5), movel('balcao', 0, 2.6)), /tapada do lado de dentro por “Balcão”/);
  assert.deepEqual(textos(mapaCom(passeio(), casa(0, 0.5, { portas: [{ lado: 'frente', posicao: 0, largura: 3 }] }), movel('mesa', 0.8, 4.2))), [], 'meia porta livre ainda serve');
  so(mapaCom(passeio(), casa(0, -11, { portas: [{ lado: 'fundo', posicao: 0, largura: 1.2 }] })), /abre para fora do terreno/);
  const m = modulosDeTeste()[0]; so({ ...mapaCom(passeio(), { id: 'a', tipo: 'modulo', modulo: m.id, x: 0, z: -0.5, giro: 0 }), modulos: [{ ...m, portas: [{ x: 0, z: 4, largura: 0.5 }] }] }, /estreita demais: 0,5 m/);
});
test('porta livre mas cercada não tem caminho até a calçada', () => {
  const cerca = [casa(0, 0.5, { largura: 6, portas: [{ lado: 'fundo', posicao: 0, largura: 1.2 }] }), casa(-5.5, -4, { largura: 5, profundidade: 15 }), casa(5.5, -4, { largura: 5, profundidade: 15 }), casa(0, -9, { largura: 6, profundidade: 5 })], t = textos(mapaCom(passeio(), ...cerca));
  assert.ok(t.some((x) => /não tem caminho até uma calçada/.test(x)), t.join('\n'));
});
test('ponto de uso trancado avisa; atrás do balcão com passagem, não', () => {
  const [m] = modulosDeTeste(), trancado = { ...m, pontos: [{ x: 0, z: -2.5, uso: 'atendente' }], pecas: [...m.pecas, ...[-4.6, 4.7].map((x) => ({ ...m.pecas[6], x, largura: 2.4 }))] }; const mapa = { ...mapaCom(passeio(), { id: 'a', tipo: 'modulo', modulo: m.id, x: 0, z: -0.5, giro: 0 } as const), modulos: [trancado] }; so(mapa, /Ninguém chega ao ponto “atendente”/); assert.deepEqual(textos({ ...mapa, modulos: [m] }), []);
});
test('o pedestre dá a volta no obstáculo, usa a faixa e diz quando não chega', () => {
  const base = [rua(0, 0, 30, 6), calcada(0, -4.5, 30, 3), calcada(0, 4.5, 30, 3)], sem = andar(mapaCom(...base), { x: 0, z: -5 }, { x: 0, z: 5 }); assert.ok(sem.chega && sem.foraDaFaixa); assert.ok(Math.abs(sem.metros - 10) < 0.6, String(sem.metros));
  const com = andar(mapaCom(...base, movel('faixa', 5, 0)), { x: 0, z: -5 }, { x: 0, z: 5 }); assert.ok(com.chega && !com.foraDaFaixa); assert.ok(com.metros > 11 && com.metros < 16);
  const parede = andar(mapaCom(casa(0, 0, { largura: 10, portas: [] })), { x: 0, z: -5 }, { x: 0, z: 5 }); assert.ok(parede.chega && parede.metros > 13); const preso = andar(mapaCom(casa(0, 0, { portas: [] })), { x: 0, z: 6 }, { x: 0, z: 0 }); assert.equal(preso.chega, false); assert.match(preso.motivo, /até dentro de “Casa/); assert.ok(preso.pontos.length > 1);
  assert.match(andar(mapaCom(movel('sinuca', 0, 0), movel('sinuca', 0, 1.35), movel('sinuca', 0, -1.35)), { x: 8, z: 0 }, { x: 0, z: 0 }).motivo, /O destino está em cima de “Mesa de sinuca”/); assert.match(andar(mapaCom(), { x: 90, z: 0 }, { x: 0, z: 0 }).motivo, /partida está fora/);
});
test('o caminho nunca passa por dentro de nada', () => {
  const m = mapaDeExemplo(); for (let k = 0; k < 60; k++) { const de = { x: ((k * 7.3) % 46) - 23, z: ((k * 5.1) % 30) - 15 }, para = { x: ((k * 11.7) % 46) - 23, z: ((k * 3.7) % 30) - 15 }, r = andar(m, de, para); if (!r.chega) continue; for (let i = 1; i < r.pontos.length; i++) { const a = r.pontos[i - 1], b = r.pontos[i]; for (let u = 0; u <= 1; u += 0.1) for (const c of m.itens) if (c.tipo === 'edificio') { const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, w = (c.giro % 2 ? c.profundidade : c.largura) / 2, d = (c.giro % 2 ? c.largura : c.profundidade) / 2; const naParede = Math.abs(x - c.x) < w && Math.abs(z - c.z) < d && !(Math.abs(x - c.x) < w - 0.2 && Math.abs(z - c.z) < d - 0.2); if (naParede) { const [lx, lz] = c.giro === 0 ? [x - c.x, z - c.z] : c.giro === 2 ? [c.x - x, c.z - z] : c.giro === 3 ? [z - c.z, c.x - x] : [c.z - z, x - c.x]; assert.ok(c.portas.some((p) => Math.abs((p.lado === 'frente' || p.lado === 'fundo' ? lx : lz) - p.posicao) < p.largura / 2), `${k}: atravessou a parede de ${c.nome}`); } } } }
});
test('risco e meio-fio seguem as ruas', () => { const a = rua(0, 0, 30, 6), b = rua(0, -8, 6, 10); assert.ok(riscosDaRua(mapaCom(a)).length > 8); assert.ok(riscosDaRua(mapaCom(a, b)).every((r) => !(r.x1 - r.x0 > 1 && r.x1 > -3 && r.x0 < 3 && r.z0 < -3))); assert.equal(meiosFios(mapaCom(a, calcada(0, 4, 30, 2))).length, 1); assert.equal(meiosFios(mapaCom(a, calcada(0, 6, 30, 2))).length, 0); });
test('conferir um mapa no limite não trava a mão', () => {
  const itens = [calcada(0, 0, 200, 200), ...Array.from({ length: 2900 }, (_, i) => movel('cadeira', (i % 100) * 1.9 - 95, Math.floor(i / 100) * 6 - 90))], m = { ...mapaCom(...itens), terreno: { largura: 200, profundidade: 200, piso: 'grama' as const } }, t = performance.now(); avisosDe(m); andar(m, { x: -99, z: -99 }, { x: 99, z: 99 }); assert.ok(performance.now() - t < 3000, `${performance.now() - t} ms`);
});
