import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CATALOGO } from '../src/modelo/catalogo.ts';
import { temDesenho } from '../src/cena/moveis.ts';

const SRC = fileURLToPath(new URL('../src', import.meta.url)), nome = (f: string) => relative(SRC, f).replaceAll('\\', '/');
const arquivos = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => { const c = join(SRC, f), texto = readFileSync(c, 'utf8'); return { nome: nome(c), texto, usa: [...texto.matchAll(/^import\s+(type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)].filter((m) => !m[1]).map((m) => (m[2].startsWith('.') ? nome(join(dirname(c), m[2])) : m[2])) }; });
/** Pasta → o que ela pode usar. modelo e analise não conhecem tela: são a parte que o jogo pode aproveitar depois. */
const PODE: Record<string, string[]> = { modelo: ['modelo'], analise: ['analise', 'modelo'], cena: ['cena', 'analise', 'modelo', 'three'], gestos: ['gestos', 'analise', 'modelo'], planta: ['planta', 'gestos', 'cena', 'analise', 'modelo'] };
test('cada pasta só usa as camadas que lhe cabem, e nada de fora do editor', () => { for (const a of arquivos) for (const u of a.usa) { assert.ok(!u.startsWith('..'), `${a.nome} sai da pasta do editor`); const p = PODE[a.nome.split('/')[0]]; if (p) assert.ok(p.some((x) => u === x || u.startsWith(`${x}/`)), `${a.nome} não deveria usar ${u}`); } });
test('nenhum texto vira HTML nem código', () => { for (const a of arquivos) assert.doesNotMatch(a.texto, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|DOMParser|createContextualFragment|setTimeout\(['"`]/, a.nome); });
test('modelo e análise não usam sorteio, relógio nem tela', () => { for (const a of arquivos) if (/^(modelo|analise)\//.test(a.nome)) assert.doesNotMatch(a.texto, /\b(document|window|localStorage|Math\.random|Date)\b/, a.nome); });
test('nenhum arquivo virou monólito', () => { for (const a of arquivos) assert.ok(a.texto.split('\n').length <= 260, a.nome); });
test('todo item do catálogo tem desenho próprio', () => { for (const c of CATALOGO) assert.ok(temDesenho(c.id), c.id); assert.equal(new Set(CATALOGO.map((c) => c.id)).size, CATALOGO.length); });
