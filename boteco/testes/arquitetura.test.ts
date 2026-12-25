// Guarda as fronteiras do código: quem pode importar quem. Se falhar, a dependência nova está no lugar errado.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const nome = (f: string) => relative(SRC, f).replaceAll('\\', '/');
interface Arquivo { nome: string; texto: string; importa: { alvo: string; soTipo: boolean }[] }
const arquivos: Arquivo[] = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => {
  const caminho = join(SRC, f), texto = readFileSync(caminho, 'utf8');
  const importa = [...texto.matchAll(/^import\s+(type\s+)?(?:([^'"]*?)\s+from\s+)?['"]([^'"]+)['"]/gm)].map(([, tipo, nomes, de]) => ({
    alvo: de.startsWith('.') ? nome(join(dirname(caminho), de)) : de,
    soTipo: !!tipo || (!!nomes && /^\{.*\}$/s.test(nomes) && nomes.slice(1, -1).split(',').filter((n) => n.trim()).every((n) => n.trim().startsWith('type '))),
  }));
  return { nome: nome(caminho), texto, importa };
});

/** Pasta → pastas que ela pode usar em tempo de execução. O que não está aqui é proibido. */
const PODE: Record<string, string[]> = {
  sim: ['sim'], cena: ['cena', 'sim'], controles: ['controles'], ui: ['ui', 'sim', 'jogo/endereco.ts'],
  medicao: ['medicao', 'sim', 'cena', 'jogo/partida.ts'],
};

test('cada pasta só usa as camadas que lhe cabem', () => {
  for (const a of arquivos) {
    const pode = PODE[a.nome.split('/')[0]];
    if (!pode) continue;
    for (const i of a.importa) if (!i.soTipo && i.alvo.endsWith('.ts')) assert.ok(pode.some((p) => i.alvo === p || i.alvo.startsWith(`${p}/`)), `${a.nome} não deveria importar ${i.alvo}`);
  }
});

test('a simulação não conhece tela, relógio nem sorteio do sistema', () => {
  for (const a of arquivos.filter((x) => x.nome.startsWith('sim/'))) {
    assert.ok(a.importa.every((i) => i.alvo.startsWith('sim/')), `${a.nome} importa algo de fora da simulação`);
    assert.doesNotMatch(a.texto, /\b(document|window|navigator|performance|Date|Math\.random|requestAnimationFrame)\b/, a.nome);
    if (a.nome !== 'sim/contas.ts') assert.doesNotMatch(a.texto, /Math\.(sin|cos|tan|atan2?|asin|acos|exp|log|pow|hypot)\b|[\w)] \*\* /, `${a.nome}: use sim/contas.ts, que dá o mesmo resultado em todo navegador`);
  }
});

test('não há importação circular em tempo de execução', () => {
  const de = new Map(arquivos.map((a) => [a.nome, a.importa.filter((i) => !i.soTipo && i.alvo.endsWith('.ts')).map((i) => i.alvo)]));
  const pronto = new Set<string>();
  const visitar = (f: string, trilha: string[]): void => {
    assert.ok(!trilha.includes(f), `ciclo: ${[...trilha, f].join(' → ')}`);
    if (pronto.has(f)) return;
    for (const g of de.get(f) ?? []) visitar(g, [...trilha, f]);
    pronto.add(f);
  };
  for (const f of de.keys()) visitar(f, []);
});

test('a tela inicial não espera a simulação nem a cena carregarem', () => {
  const de = new Map(arquivos.map((a) => [a.nome, a.importa.filter((i) => !i.soTipo).map((i) => i.alvo)])), visto = new Set<string>(), fila = ['main.ts'];
  while (fila.length) { const f = fila.pop()!; if (!visto.has(f)) { visto.add(f); fila.push(...(de.get(f) ?? [])); } }
  assert.ok(visto.has('ui/telas/abertura.ts')); for (const f of visto) assert.ok(!/^(sim|cena)\/|^three/.test(f), `main.ts carrega ${f} antes de a tela inicial aparecer`);
});

test('nenhum arquivo virou monólito', () => {
  for (const a of arquivos) assert.ok(a.texto.split('\n').length <= 220, `${a.nome} passou de 220 linhas: divida por responsabilidade`);
});

test('as regras cabem na tela: nenhuma linha passa de 160 colunas', () => {
  for (const a of arquivos.filter((a) => /^sim\/(regras|porrada|objetos)\//.test(a.nome)))
    a.texto.split('\n').forEach((l, i) => assert.ok(l.length <= 160, `${a.nome}:${i + 1} tem ${l.length} colunas`));
});
