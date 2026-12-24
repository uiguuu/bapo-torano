import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lerBiblioteca } from '../src/editor-v1/modelo/modulos.ts';
import { montarAcervo } from '../src/nucleo/acervo.ts';
import { exportar, gerar } from '../src/nucleo/gerar.ts';
import { nota } from '../src/nucleo/conferir.ts';
import { lerTexto } from '../src/editor-v1/modelo/arquivo.ts';
import { acervo, biblioteca, config, ler } from './apoio.ts';

const fora = (p: string) => new URL(p, import.meta.url);
test('a cópia da régua do editor v1 continua igual ao original', { skip: !existsSync(fora('../../editor/src')) }, () => {
  for (const pasta of ['modelo', 'analise', 'cena', 'planta']) for (const f of readdirSync(fora(`../src/editor-v1/${pasta}/`))) assert.equal(readFileSync(fora(`../src/editor-v1/${pasta}/${f}`), 'utf8'), readFileSync(fora(`../../editor/src/${pasta}/${f}`), 'utf8'), `${pasta}/${f}`);
});
test('a biblioteca embutida é a v1 real, com os dez lugares', () => {
  if (existsSync(fora('../../biblioteca/Modulos.json'))) assert.deepEqual(biblioteca, ler('../../biblioteca/Modulos.json'));
  assert.deepEqual(lerBiblioteca(ler('../dados/embutida.json')).modulos, lerBiblioteca(biblioteca).modulos); assert.equal(acervo.modulos.length, 10); assert.deepEqual(acervo.recusados, []);
  assert.equal(montarAcervo([ler('../dados/embutida.json')], '').marca, acervo.marca);
});

const chao = { tipo: 'caixa', x: 0, y: 0.02, z: 0, largura: 8, altura: 0.04, profundidade: 6, cor: '#aabbcc', solido: false };
const mod = (id: string, o: object = {}) => ({ id, nome: id, largura: 8, profundidade: 6, categoria: 'Teste', pecas: [chao], portas: [{ x: 0, z: 3, largura: 1.6 }], pontos: [{ x: 0, z: 0, uso: 'cliente' }], ...o });
const parede = (x: number, z: number, largura: number, profundidade: number) => ({ tipo: 'caixa', x, y: 1.5, z, largura, altura: 3, profundidade, cor: '#ffeedd', solido: true });
const arquivo = (...modulos: object[]) => ({ formato: 'bapo-modulos-1', modulos });

test('biblioteca de fora: porta em qualquer lado vira para a rua, e moradia vira casa', () => {
  const fechado = [chao, parede(0, -2.9, 8, 0.2), parede(-3.9, 0, 0.2, 6), parede(3.9, 0, 0.2, 6)];
  const a = montarAcervo([arquivo(
    mod('de-lado', { portas: [{ x: 4, z: 0, largura: 1.6 }] }), mod('de-costas', { portas: [{ x: 0, z: -3, largura: 1.6 }] }), mod('de-esquerda', { portas: [{ x: -4, z: 1, largura: 1.6 }] }),
    mod('duas-portas', { portas: [{ x: 0, z: 3, largura: 1.6 }, { x: 4, z: 0, largura: 1.2 }] }), mod('passante', { portas: [{ x: 0, z: 3, largura: 1.6 }, { x: 0, z: -3, largura: 1.6 }] }), mod('sobrado', { categoria: 'Moradia', pecas: fechado }), mod('com-toldo', { pecas: [chao, { ...parede(0, 3.6, 0.2, 1.2), x: 3 }] }),
  )], 'fora'); assert.deepEqual(a.recusados, []); assert.deepEqual(a.moradias.map((l) => l.id), ['sobrado']);
  const vistos = new Set<string>();
  for (let k = 0; k < 40; k++) { const b = gerar(config({ semente: `F${k}`, largura: 120, profundidade: 90, densidade: (['baixa', 'media', 'alta'] as const)[k % 3], tracado: (['xadrez', 'vila', 'desencontrado', 'avenida'] as const)[k % 4] }), a); assert.equal(nota(b.conferencia), 0, `${b.codigo}: ${b.conferencia.avisos.map((x) => x.texto)}`); b.lotes.forEach((l) => l.lugar && vistos.add(l.lugar.id)); assert.equal(lerTexto(exportar(b)).tipo, 'mapa'); }
  for (const l of [...a.modulos.map((m) => m.id)]) assert.ok(vistos.has(l), l);
});
test('biblioteca de fora: o que não serve fica de fora com motivo, e os bons entram', () => {
  const caixa = [chao, parede(0, 2.9, 8, 0.2), parede(0, -2.9, 8, 0.2), parede(-3.9, 0, 0.2, 6), parede(3.9, 0, 0.2, 6)];
  const a = montarAcervo([arquivo(mod('bom'), mod('sem-porta', { portas: [] }), mod('miudo', { largura: 1, portas: [{ x: 0, z: 3, largura: 1 }] }), mod('gigante', { largura: 90 }), mod('fresta', { portas: [{ x: 0, z: 3, largura: 0.5 }] }), mod('muro-na-porta', { pecas: [chao, parede(0, 3.4, 4, 0.4)] }), { id: 'torto' }, mod('bom'))], 'x');
  assert.deepEqual(a.modulos.map((m) => m.id), ['bom']); for (const t of [/sem-porta.*não tem porta/, /miudo.*pequeno/, /gigante.*grande/, /fresta.*estreita/, /muro-na-porta/, /defeito.*modulos\[6\]/, /já apareceu/]) assert.ok(a.recusados.some((r) => t.test(r)), String(t)); void caixa;
  assert.throws(() => montarAcervo([{ formato: 'bapo-modulos-9', modulos: [] }], ''), /bapo-modulos-1/); assert.throws(() => montarAcervo([null], ''));
  const vazio = montarAcervo([arquivo()], 'vazia'), b = gerar(config(), vazio); assert.equal(b.mapa.modulos.length, 0); assert.ok(b.lotes.length > 5);
});
test('ponto preso dentro do próprio módulo é dito, e não conta como defeito do bairro', () => {
  const preso = mod('preso', { pecas: [chao, parede(-2, -2, 2, 0.2), parede(-2, 0, 2, 0.2), parede(-3, -1, 0.2, 2), parede(-1, -1, 0.2, 2)], pontos: [{ x: 1, z: 1, uso: 'cliente' }, { x: -2, z: -1, uso: 'cofre' }] }), a = montarAcervo([arquivo(preso)], 'x');
  assert.deepEqual([...a.comercios.find((l) => l.id === 'preso')!.semAcesso], [1]);
  const b = gerar(config({ comercio: 'muito' }), a); assert.equal(nota(b.conferencia), 0); assert.equal(b.tentativa, 0); assert.ok(b.conferencia.deOrigem.length > 0 && b.avisos.some((t) => /“preso” já vem com 1 ponto/.test(t)));
});
test('igreja da biblioteca substitui a do gerador', () => {
  const b = gerar(config({ tracado: 'matriz', largura: 120, profundidade: 100 }), montarAcervo([arquivo(mod('igreja'))], 'x')); assert.equal(b.lotes.filter((l) => l.tipo === 'igreja').length, 0); assert.ok(b.lotes.some((l) => l.nome === 'Praça da Matriz'));
});
test('biblioteca enorme: o acervo para antes de o mapa passar do que o editor aceita', () => {
  const pesada = (k: number) => mod(`pesado-${k}`, { pecas: Array.from({ length: 2900 }, (_, i) => ({ ...chao, x: (i % 7) / 2 - 1.5, largura: 1 })) }), a = montarAcervo([arquivo(...Array.from({ length: 80 }, (_, k) => pesada(k)))], 'pesada');
  assert.ok(a.modulos.length > 5 && a.modulos.length < 80 && a.recusados.some((r) => /editor aceita/.test(r))); assert.ok(exportar(gerar(config({ largura: 200, profundidade: 200, comercio: 'muito' }), a)).length < 12e6);
});
test('biblioteca trocada: mesmo id usa a versão nova, e o código acusa', () => {
  const nova = structuredClone(biblioteca); nova.modulos[0].nome = 'Padaria Nova'; const a = montarAcervo([biblioteca, { formato: 'bapo-modulos-1', modulos: [nova.modulos[0]] }], ''); assert.equal(a.modulos.length, 10); assert.ok(a.modulos.some((m) => m.nome === 'Padaria Nova')); assert.notEqual(a.marca, acervo.marca);
});
