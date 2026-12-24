import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ArquivoRecusado, escreverMapa, lerTexto } from '../src/modelo/arquivo.ts';
import { ajustarPortas, girarItens, viaNova } from '../src/modelo/acoes.ts';
import { mapaDeExemplo } from '../src/modelo/exemplo.ts';
import { pegada } from '../src/modelo/geometria.ts';
import { janelasDe } from '../src/modelo/janelas.ts';
import { curvaDaVia, menorRaio, pontosNoMapa } from '../src/modelo/manchas.ts';
import { inclinar } from '../src/modelo/relevo.ts';
import type { Edificio, Item, Mapa, Via } from '../src/modelo/tipos.ts';
import { extensoes, paraV1 } from '../src/modelo/versoes.ts';
import { andar, avisosDe, calcada, casa, mapaCom, modulosDeTeste, movel, rua } from './apoio.ts';

const T = { largura: 40, profundidade: 28, piso: 'grama' as const }, textos = (m: Mapa) => avisosDe(m).map((a) => a.texto.replaceAll('\u00a0', ' '));
/** Um mapa com tudo que a V2 acrescenta. */
export const completo = (): Mapa => ({ nome: 'Tudo', terreno: inclinar(T, 3, 'fundo'), modulos: [], trajetos: [{ id: 't1', de: { x: 0, z: 9 }, para: { x: -2, z: 2, andar: 1 } }], itens: [
  { id: 'e', tipo: 'edificio', nome: 'Sobrado', x: 0, z: 2, giro: 1, largura: 10, profundidade: 8, altura: 3, cor: '#aabbcc', corPiso: '#ddeeff', telhado: 'terraco', andares: 2, cota: 1.2, portas: [{ lado: 'frente', posicao: 0, largura: 1.2 }, { andar: 1, lado: 'fundo', posicao: 1, largura: 1.2 }], janelas: [{ andar: 1, lado: 'frente', posicao: 0, largura: 1.5, altura: 1.1, peitoril: 0.9, quebra: 'fraca' }, { lado: 'direita', posicao: 0, largura: 2, altura: 1, peitoril: 1 }], quebras: [{ lado: 'esquerda', posicao: 0, largura: 2, quebra: 'forte' }] },
  { id: 'l', tipo: 'ligacao', forma: 'escada', x: 2, z: 2, giro: 2, largura: 1.4, profundidade: 4, ate: 1, patamar: 1 }, { id: 'k', tipo: 'ligacao', forma: 'elevador', x: -2, z: 4, giro: 0, largura: 2, profundidade: 2, andar: 1, ate: 2, altura: 3 },
  viaNova([[-18, -10], [-5, -8], [5, -12], [18, -9]]) as Item & { id: string }, { id: 'x', tipo: 'cruzamento', x: 14, z: 6, giro: 1, largura: 6, calcada: 2, raio: 1.5, piso: 'asfalto', bracos: ['frente', 'fundo', 'direita'], faixas: true }, { id: 'm', tipo: 'movel', movel: 'mesa', x: -1, z: 1, giro: 0, andar: 1 },
].map((i) => (i.id ? i : { ...i, id: 'v' })) as Item[] });
const recusa = (muda: (m: any) => void, r: RegExp) => { const m = JSON.parse(escreverMapa(completo())); muda(m); assert.throws(() => lerTexto(JSON.stringify(m)), (e: unknown) => e instanceof ArquivoRecusado && r.test([e.message, ...e.problemas].join('\n')) || assert.fail(String((e as ArquivoRecusado).problemas ?? e))); };

test('mapa sem nada novo sai em bapo-mapa-1, idêntico ao arquivo da V1', () => {
  const ref = readFileSync(new URL('./referencia/exemplo-v1.mapa.json', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), c = lerTexto(ref); assert.ok(c.tipo === 'mapa'); assert.deepEqual(c.deFora, []); assert.deepEqual(extensoes(c.mapa), []); assert.equal(escreverMapa(c.mapa), ref); assert.equal(escreverMapa(mapaDeExemplo()), ref);
});
test('mapa com tudo da V2 vai e volta igual', () => { const m = completo(), t = escreverMapa(m), c = lerTexto(t); assert.ok(c.tipo === 'mapa'); assert.equal(JSON.parse(t).formato, 'bapo-mapa-2'); assert.deepEqual(c.mapa, m); assert.deepEqual(c.deFora, []); assert.equal(escreverMapa(c.mapa), t); assert.equal(extensoes(m).length, 10, extensoes(m).join()); });
test('cada novidade sozinha já pede o formato 2', () => {
  const f = (m: Mapa) => JSON.parse(escreverMapa(m)).formato, c = casa(0, 0); assert.equal(f(mapaCom(c)), 'bapo-mapa-1');
  for (const o of [{ andares: 2 }, { cota: 0 }, { janelas: [] }, { telhado: 'terraco' as const }, { quebras: [{ lado: 'frente' as const, posicao: 2, largura: 1, quebra: 'media' as const }] }]) { const m = mapaCom({ ...c, ...o }), l = lerTexto(escreverMapa(m)); assert.equal(f(m), 'bapo-mapa-2', JSON.stringify(o)); assert.ok(l.tipo === 'mapa'); assert.deepEqual(l.mapa, m); }
});
test('campo da V2 dentro de um bapo-mapa-1 não entra calado', () => { const m = JSON.parse(escreverMapa(mapaCom(casa(0, 0)))); m.itens[0].andares = 3; m.itens[0].portao = true; m.autor = 'x'; const c = lerTexto(JSON.stringify(m)); assert.ok(c.tipo === 'mapa'); assert.deepEqual(c.deFora.sort(), ['autor', 'itens.andares', 'itens.portao']); assert.equal((c.mapa.itens[0] as Edificio).andares, undefined); });
test('dado errado do formato 2 aponta o lugar', () => {
  recusa((m) => { m.terreno.relevo.alturas[2].pop(); }, /relevo\.alturas\[2\]: deveria ter 41 números/); recusa((m) => { m.terreno.relevo.linhas = 3; }, /tem 29 linhas; deveria ter 3/); recusa((m) => { m.itens[0].portas[1].andar = 2; }, /portas\[1\]\.andar: 2 não existe: o edifício tem 2 pisos/); recusa((m) => { m.itens[0].janelas[0].peitoril = 2.5; }, /passa do teto/); recusa((m) => { m.itens[0].quebras[0].quebra = 'muito'; }, /quebra: deveria ser/);
  recusa((m) => { m.itens[1].forma = 'corda'; }, /forma: deveria ser/); recusa((m) => { m.itens[2].ate = 0; }, /ate: deveria ser igual ou maior/); recusa((m) => { m.itens[3].pontos = [[0, 0]]; }, /pelo menos 2 pontos/); recusa((m) => { m.itens[3].pontos[1] = [0, 'a']; }, /pontos\[1\]: deveria ser um par/); recusa((m) => { m.itens[4].bracos = ['norte']; }, /bracos\[0\]/); recusa((m) => { m.itens[5].andar = 1.5; }, /andar: deveria ser um número inteiro/);
});
test('exportar para a V1 lista o que perde e dá um bapo-mapa-1 válido', () => {
  const m = completo(), { mapa, perdas } = paraV1(m), c = lerTexto(escreverMapa(mapa)); assert.ok(c.tipo === 'mapa'); assert.equal(JSON.parse(escreverMapa(mapa)).formato, 'bapo-mapa-1'); assert.deepEqual(extensoes(mapa), []); assert.equal(perdas.length, 10, perdas.join('\n'));
  assert.ok(mapa.itens.some((i) => i.tipo === 'rua') && mapa.itens.some((i) => i.tipo === 'calcada') && !mapa.itens.some((i) => i.tipo === 'movel')); assert.equal((mapa.itens[0] as Edificio).portas.length, 1); assert.deepEqual(paraV1(mapaDeExemplo()), { mapa: mapaDeExemplo(), perdas: [] }); assert.deepEqual(completo(), m);
});
test('módulo com campos a mais sai do mapa como entrou', () => { const [m] = modulosDeTeste(), rico = { ...m, extras: { categoria: 'Comida' }, pecas: [{ ...m.pecas[0], extras: { opacidade: 0.34, corte: 'fundo' } }], pontos: [{ x: 0, z: 0, uso: 'sentar', extras: { nome: 'Sentar', assento: { x: 1, y: 0.45, z: 0 } } }] }, mapa = { ...mapaCom({ id: 'a', tipo: 'modulo', modulo: m.id, x: 0, z: 0, giro: 0 }), modulos: [rico] }, t = escreverMapa(mapa), c = lerTexto(t); assert.ok(c.tipo === 'mapa'); assert.deepEqual(c.mapa, mapa); assert.match(t, /"opacidade":0\.34/); assert.doesNotMatch(t, /extras/); assert.deepEqual(c.deFora, []); });

const via = (...p: [number, number][]) => ({ ...viaNova(p), id: 'v' }) as Via;
test('a rua em curva passa pelos pontos, gira e avisa curva fechada', () => {
  const v = via([-15, 0], [0, 5], [15, 0]), c = curvaDaVia(v); for (const [x, z] of v.pontos) assert.ok(c.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1e-6)); assert.deepEqual(pontosNoMapa(v).map((p) => p.map((n) => Math.round(n * 100) / 100)), [[-15, 0], [0, 5], [15, 0]]);
  const m = mapaCom(v), a = pegada(v, m), g = girarItens(m, new Set(['v']), 1), b = pegada(g.itens[0], g); assert.ok(Math.abs(a.x1 - a.x0 - (b.z1 - b.z0)) < 0.01); let q = m; for (let k = 0; k < 4; k++) q = girarItens(q, new Set(['v']), 1); assert.deepEqual((q.itens[0] as Via).pontos, v.pontos);
  const f = via([-4, 0], [0, 4], [4, 0], [0, -1]); assert.ok(menorRaio(f) < 5); assert.match(textos(mapaCom(f)).join(), /curva fechada demais/);
});
test('construção e móvel contra a curva e o cruzamento; pedestre usa a faixa', () => {
  const v = via([-18, 0], [0, 0], [18, 0]); assert.deepEqual(textos(mapaCom(v, casa(0, -8.1))), []); assert.match(textos(mapaCom(v, casa(0, -7))).join(), /avança 1 m sobre a calçada/); assert.match(textos(mapaCom(v, casa(0, -5))).join(), /invade a rua em 1 m/); assert.match(textos(mapaCom(v, movel('banco', 0, 0))).join(), /no meio da rua/); assert.deepEqual(textos(mapaCom(v, movel('faixa', 0, 0, 0))), []); assert.deepEqual(textos(mapaCom(v, movel('banco', 0, 4))), []);
  const x: Item = { id: 'x', tipo: 'cruzamento', x: 0, z: 0, giro: 0, largura: 6, calcada: 2, raio: 1.5, piso: 'asfalto', bracos: ['frente', 'direita', 'fundo', 'esquerda'], faixas: true }, m = mapaCom(x, rua(-10, 0, 10, 6), rua(10, 0, 10, 6), rua(0, 9.5, 6, 9), rua(0, -9.5, 6, 9), ...[-1, 1].flatMap((a) => [calcada(10 * a, 4, 10, 2), calcada(10 * a, -4, 10, 2), calcada(4, 9.5 * a, 2, 9), calcada(-4, 9.5 * a, 2, 9)]));
  assert.deepEqual(textos(m), []); const r = andar(m, { x: -8, z: 4 }, { x: 8, z: 4 }); assert.ok(r.chega && !r.foraDaFaixa, 'atravessa pela faixa do cruzamento'); assert.match(textos({ ...m, itens: [...m.itens, movel('arvore', 0, 0)] }).join(), /no meio da rua/); assert.deepEqual(textos({ ...m, itens: [...m.itens, movel('poste', 4.4, 4.4)] }), []);
});
test('janelas automáticas seguem a V1, e as escolhidas encolhem com o andar', () => { const c = casa(0, 0, { largura: 8 }), j = janelasDe(c); assert.equal(j.filter((x) => x.lado === 'fundo').length, 3); assert.equal(j.filter((x) => x.lado === 'frente').length, 2); assert.equal(janelasDe({ ...c, andares: 2 }).filter((x) => x.andar === 1).length, janelasDe({ ...c, portas: [] }).length); const a = ajustarPortas({ ...c, altura: 2.4, largura: 3, janelas: [{ lado: 'fundo', posicao: 3, largura: 1.2, altura: 1.5, peitoril: 1.4 }] }); assert.deepEqual(a.janelas, [{ lado: 'fundo', posicao: 0.7, largura: 1.2, altura: 1.5, peitoril: 0.85 }]); });
