import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Malha } from '../src/editor-v1/analise/malha.ts';
import { invasao, passagens, pegada } from '../src/editor-v1/modelo/geometria.ts';
import type { Mapa } from '../src/editor-v1/modelo/tipos.ts';
import { itemDoCatalogo } from '../src/editor-v1/modelo/catalogo.ts';
import { montarAcervo } from '../src/nucleo/acervo.ts';
import { Acaso } from '../src/nucleo/acaso.ts';
import { codigoDe, examinar, lerCodigo, limparSemente, MINIMO, TRACADOS, type Config } from '../src/nucleo/config.ts';
import { conferir, nota } from '../src/nucleo/conferir.ts';
import { exportar, exportarPopulacao, gerar, Impossivel } from '../src/nucleo/gerar.ts';
import { ratear } from '../src/nucleo/populacao.ts';
import { acervo, biblioteca, config, sortear } from './apoio.ts';

test('o mesmo pedido dá o mesmo arquivo, byte por byte, e outra semente dá outro bairro', () => {
  for (const tracado of TRACADOS) {
    const c = config({ tracado, largura: 120, profundidade: 96 }), a = gerar(c, acervo), b = gerar({ ...c }, montarAcervo([structuredClone(biblioteca)], 'outra'));
    assert.equal(exportar(a), exportar(b)); assert.equal(exportarPopulacao(a), exportarPopulacao(b));
    assert.notEqual(exportar(a), exportar(gerar({ ...c, semente: 'OUTRA' }, acervo)));
  }
});
test('o núcleo não usa sorteio, data nem tela do sistema', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), pasta = new URL('../src/nucleo/', import.meta.url);
  for (const f of readdirSync(pasta)) assert.doesNotMatch(readFileSync(new URL(f, pasta), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), /Math\.random|Date\b|performance|document\.|window\.|Math\.(sin|cos|tan|exp|log|pow)\b|localeCompare/, f);
});
test('trocar população, mistura ou tipos não muda as ruas', () => {
  const a = gerar(config(), acervo), b = gerar(config({ populacao: 400, comercio: 'muito', tipos: ['padaria', 'farmacia'] }), acervo);
  assert.deepEqual(a.planta.vias, b.planta.vias); assert.notDeepEqual(a.mapa.itens, b.mapa.itens);
});

test('a conferência acusa defeito de verdade', () => {
  const b = gerar(config(), acervo), casa = b.lotes.find((l) => l.tipo === 'casa')!, item = b.mapa.itens.find((i) => i.id === casa.item)!, p = passagens(item, b.mapa)[0];
  const tapado: Mapa = { ...b.mapa, itens: [...b.mapa.itens, { id: 'x1', tipo: 'movel', movel: 'fonte', x: p.x + p.nx * 1.2, z: p.z + p.nz * 1.2, giro: 0 }] }; assert.ok(nota(conferir(tapado, new Malha(tapado))) > 0);
  const semFaixa: Mapa = { ...b.mapa, itens: b.mapa.itens.filter((i) => !(i.tipo === 'movel' && i.movel === 'faixa')) }, f = conferir(semFaixa, new Malha(semFaixa)); assert.ok(f.aPe < f.entradas && f.ilhas > 0);
  const colado: Mapa = { ...b.mapa, itens: [...b.mapa.itens, { ...item, id: 'x2', x: item.x + 1 }] }; assert.ok(conferir(colado, new Malha(colado)).avisos.some((a) => a.grupo === 'sobreposicao'));
});
test('faixas em cima de rua, carros na pista e nunca sobre faixa', () => {
  for (const c of sortear(40)) {
    const { mapa } = gerar(c, acervo), moveis = mapa.itens.filter((i) => i.tipo === 'movel'), faixas = moveis.filter((i) => i.movel === 'faixa').map((i) => pegada(i, mapa)), ruas = mapa.itens.filter((i) => i.tipo === 'rua').map((i) => pegada(i, mapa)); assert.ok(faixas.length);
    for (const i of moveis) if (itemDoCatalogo(i.movel)?.veiculo) { const r = pegada(i, mapa); assert.ok(ruas.some((q) => r.x0 >= q.x0 && r.x1 <= q.x1 && r.z0 >= q.z0 && r.z1 <= q.z1)); assert.ok(!faixas.some((q) => invasao(r, q)[0] > 0)); }
  }
});

test('tamanho, ocupação, mistura e população mudam o resultado no sentido esperado', () => {
  const soma = (o: Partial<Config>, conta: (b: ReturnType<typeof gerar>) => number) => ['A', 'B', 'C', 'D', 'E', 'F'].reduce((s, semente) => s + conta(gerar(config({ semente, ...o }), acervo)), 0);
  const lotes = (t: string) => (b: ReturnType<typeof gerar>) => b.lotes.filter((l) => l.tipo === t).length, todos = (b: ReturnType<typeof gerar>) => b.lotes.length;
  assert.ok(soma({ comercio: 'pouco' }, lotes('comercio')) < soma({ comercio: 'meio' }, lotes('comercio'))); assert.ok(soma({ comercio: 'meio' }, lotes('comercio')) < soma({ comercio: 'muito' }, lotes('comercio')));
  assert.ok(soma({ densidade: 'baixa' }, todos) < soma({ densidade: 'alta' }, todos)); assert.ok(soma({ largura: 64, profundidade: 48 }, todos) < soma({ largura: 144, profundidade: 112 }, todos));
  assert.ok(soma({ comercio: 'pouco', populacao: 20 }, lotes('comercio')) < soma({ comercio: 'pouco', populacao: 600 }, lotes('comercio')));
});
test('tipos escolhidos: aparecem todos quando cabem, e o que não cabe é dito pelo nome', () => {
  for (const semente of ['UM', 'DOIS', 'TRES', 'QUATRO']) { const tipos = ['posto', 'supermercado', 'academia', 'oficina'], b = gerar(config({ semente, tipos, largura: 144, profundidade: 112 }), acervo); assert.deepEqual([...new Set(b.lotes.flatMap((l) => (l.lugar ? [l.lugar.id] : [])))].sort(), [...tipos].sort()); }
  const m = gerar(config({ largura: 40, profundidade: 40, populacao: 30, tipos: ['posto', 'padaria', 'supermercado', 'academia', 'oficina', 'pizzaria', 'bar-sinuca'] }), acervo), postos = new Set(m.lotes.map((l) => l.nome)); assert.ok(m.avisos.some((a) => /Sem lugar|Não cabe/.test(a))); for (const l of acervo.comercios) if (m.config.tipos!.includes(l.id) && !postos.has(l.nome)) assert.ok(m.avisos.some((a) => a.includes(l.nome)), l.nome);
  const so = gerar(config({ tipos: [] }), acervo); assert.equal(so.lotes.filter((l) => l.tipo === 'comercio').length, 0); assert.ok(so.lotes.some((l) => l.tipo === 'casa')); assert.equal(so.mapa.modulos.length, 0);
});
test('pedidos impossíveis são recusados com saída, sem gerar nada torto', () => {
  const recusa = (o: Partial<Config>, re: RegExp) => assert.throws(() => gerar(config(o), acervo), (e: unknown) => e instanceof Impossivel && re.test(e.message));
  recusa({ largura: 20 }, /largura.*40 a 200/); recusa({ profundidade: 201 }, /profundidade/); recusa({ largura: NaN }, /largura/); recusa({ largura: 60.5 }, /inteiro/); recusa({ populacao: 5000 }, /população/); recusa({ semente: '' }, /semente/); recusa({ semente: 'com espaço' }, /semente/);
  recusa({ tracado: 'matriz', largura: 60, profundidade: 60 }, /Praça da matriz.*76 × 68/); recusa({ largura: 40, profundidade: 40, populacao: 900 }, /não cabem/); recusa({ tracado: 'nada' as never }, /desconhecidos/);
  for (const t of TRACADOS) for (const densidade of ['baixa', 'media', 'alta'] as const) for (const semente of ['A', 'B', 'C']) { const [largura, profundidade] = MINIMO[t], b = gerar(config({ semente, tracado: t, densidade, largura, profundidade, populacao: 40 }), acervo); assert.equal(nota(b.conferencia), 0); assert.ok(b.planta.quadras.length >= 2 && b.lotes.length >= 4, `${t} mínimo`); }
});
test('população apertada: avisa, e nunca some gente calada', () => {
  const b = gerar(config({ largura: 64, profundidade: 48, populacao: 500 }), acervo); assert.ok(b.avisos.some((a) => /apertadas|Só couberam/.test(a))); assert.equal(b.populacao.pessoas.length < 500, b.avisos.some((a) => /Só couberam/.test(a)));
});
test('ratear fecha a soma, respeita teto e não quebra com zeros', () => {
  const r = new Acaso('rateio'); for (let k = 0; k < 500; k++) { const n = r.inteiro(1, 9), pesos = Array.from({ length: n }, () => (r.chance(0.2) ? 0 : r.num())), tetos = pesos.map(() => r.inteiro(0, 30)), total = r.inteiro(0, 200), s = ratear(total, pesos, tetos); assert.equal(s.reduce((a, b) => a + b, 0), Math.min(total, tetos.reduce((a, b) => a + b, 0))); s.forEach((v, i) => assert.ok(v >= 0 && v <= tetos[i])); }
});
test('código vai e volta, e recusa o que está errado', () => {
  for (const c of sortear(24)) { const cod = codigoDe(c, acervo), l = lerCodigo(cod, acervo); assert.equal(codigoDe(l.config, acervo), cod); assert.equal(l.aviso, null); assert.equal(exportar(gerar(l.config, acervo)).length, exportar(gerar(c, acervo)).length); }
  assert.match(lerCodigo(codigoDe(config(), acervo).replace(/.{5}$/, 'ZZZZZ'), acervo).aviso!, /outra biblioteca/);
  for (const t of ['', 'oi', 'G1-A', 'G2-A-104x80-xmm-160-T-AAAAA', 'G1-A-104x80-qmm-160-T-AAAAA', 'G1-A-104x80-xmm-160-Z-AAAAA', 'G1-<b>-104x80-xmm-160-T-AAAAA']) assert.throws(() => lerCodigo(t, acervo), Error, t);
  assert.equal(limparSemente(' São João 2026! '), 'SAOJOAO2026'); assert.deepEqual(examinar(config(), acervo).erros, []);
});
