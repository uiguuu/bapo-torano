import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { extensoes } from '../src/modelo/versoes.ts';
import { analisar } from '../src/analise/avisos.ts';
import { Malha } from '../src/analise/malha.ts';
import { ArquivoRecusado, escreverMapa, lerMapa, lerTexto } from '../src/modelo/arquivo.ts';
import { mapaDeExemplo } from '../src/modelo/exemplo.ts';
import { juntarModulos, lerBiblioteca, moduloNoArquivo } from '../src/modelo/modulos.ts';
import { FIXTURE, mapaCom, modulosDeTeste, movel } from './apoio.ts';

const recusa = (texto: string, r: RegExp) => assert.throws(() => lerTexto(texto), (e: unknown) => e instanceof ArquivoRecusado && r.test([e.message, ...e.problemas].join('\n')) || assert.fail(String((e as ArquivoRecusado).problemas ?? e)));
const cru = () => JSON.parse(escreverMapa(mapaDeExemplo()));
const comErro = (muda: (m: any) => void, r: RegExp) => { const m = cru(); muda(m); recusa(JSON.stringify(m), r); };

test('exportar, abrir e exportar de novo dá o mesmo mapa e o mesmo texto', () => {
  const m = mapaDeExemplo(), t = escreverMapa(m), c = lerTexto(t);
  assert.equal(c.tipo, 'mapa'); if (c.tipo !== 'mapa') return;
  assert.deepEqual(c.mapa, m); assert.equal(escreverMapa(c.mapa), t);
  assert.equal(JSON.parse(t).formato, 'bapo-mapa-1');
});
test('módulos usados vão no arquivo; os outros só no rascunho', () => {
  const modulos = modulosDeTeste(), m = { ...mapaCom({ id: 'p1', tipo: 'modulo', modulo: 'padaria-de-teste', x: 1, z: 2, giro: 3 }), modulos };
  const c = lerMapa(JSON.parse(escreverMapa(m))); assert.deepEqual(c.modulos, [modulos[0]]); assert.deepEqual(c.itens, m.itens);
  assert.deepEqual(lerMapa(JSON.parse(escreverMapa(m, true))), m);
});
test('o contrato bapo-modulos-1 é lido como combinado e guarda os campos extras para devolver', () => {
  const texto = '{"formato":"bapo-modulos-1","extra":1,"modulos":[{"id":"padaria","nome":"Padaria","largura":12,"profundidade":8,"extra":{},"pecas":[{"tipo":"caixa","x":0,"y":0.5,"z":0,"largura":2,"altura":1,"profundidade":1,"cor":"#aa1122","solido":true,"textura":"x"}],"portas":[{"x":0,"z":4,"largura":2}],"pontos":[{"x":1,"z":1,"uso":"cliente"}]}]}', r = lerTexto(texto);
  assert.deepEqual(r, { tipo: 'modulos', recusados: [], deFora: [], modulos: [{ id: 'padaria', nome: 'Padaria', largura: 12, profundidade: 8, pecas: [{ tipo: 'caixa', x: 0, y: 0.5, z: 0, largura: 2, altura: 1, profundidade: 1, cor: '#aa1122', solido: true, extras: { textura: 'x' } }], portas: [{ x: 0, z: 4, largura: 2 }], pontos: [{ x: 1, z: 1, uso: 'cliente' }], extras: { extra: {} } }] });
  assert.ok(r.tipo === 'modulos'); assert.deepEqual(moduloNoArquivo(r.modulos[0]), JSON.parse(texto).modulos[0]);
});
test('módulo com defeito fica de fora com o motivo e não derruba os bons', () => {
  const b = JSON.parse(readFileSync(FIXTURE, 'utf8')), bom = b.modulos[0];
  b.modulos.push({ ...bom, id: 'a', pecas: [{ ...bom.pecas[0], cor: 'red' }] }, { ...bom, id: 'b', pecas: [{ ...bom.pecas[0], largura: '2' }] }, { ...bom }, { ...bom, id: 'c', pecas: [{ ...bom.pecas[0], tipo: 'cilindro' }] }, { ...bom, id: 'd', portas: undefined }, null, { ...bom, id: 'e', pecas: [{ ...bom.pecas[0], solido: 1 }] });
  const r = lerBiblioteca(b); assert.equal(r.modulos.length, 2); assert.equal(r.recusados.length, 7);
  for (const [i, x] of [/modulos\[2\]\.pecas\[0\]\.cor.*#RRGGBB/, /largura: deveria ser um número/, /já apareceu/, /tipo: deveria ser.*caixa/, /portas: está faltando/, /deveria ser um objeto/, /solido: deveria ser true ou false/].entries()) assert.match(r.recusados[i], x);
});
test('biblioteca trazida de novo só troca o que mudou', () => {
  const a = modulosDeTeste(), r = juntarModulos(a, modulosDeTeste()); assert.deepEqual([r.novos, r.trocados], [0, []]); assert.equal(r.modulos[0], a[0]);
  const s = juntarModulos(a, [{ ...a[1], largura: 2 }]); assert.deepEqual([s.novos, s.trocados, s.modulos[0] === a[0], s.modulos[1].largura], [0, ['carrinho-de-pipoca'], true, 2]);
});
test('arquivo que não é do editor é recusado com um motivo claro', () => {
  recusa('oi', /não é um JSON válido/); recusa('', /JSON válido/); recusa('[]', /não é um mapa nem uma biblioteca/); recusa('null', /não é um mapa/); recusa('{"formato":"bapo-mapa-9"}', /só abre “bapo-mapa-1”/); recusa('{"formato":"bapo-modulos-2","modulos":[]}', /bapo-mapa-1/); recusa('{"formato":"bapo-modulos-1"}', /modulos: está faltando/);
  recusa(' '.repeat(12_000_001), /limite de 12 MB/); recusa('['.repeat(200_000), /JSON válido/);
});
test('dado errado aponta o lugar e nada é aberto', () => {
  comErro((m) => { m.itens[3].x = '1'; }, /itens\[3\]\.x: deveria ser um número/); comErro((m) => { m.itens[3].x = null; }, /itens\[3\]\.x/); comErro((m) => { m.itens[0].largura = 1e9; }, /fora do permitido/); comErro((m) => { m.itens[0].largura = -4; }, /fora do permitido/);
  comErro((m) => { m.itens[1].id = m.itens[0].id; }, /repetido/); comErro((m) => { m.itens[0].tipo = 'foguete'; }, /tipo: deveria ser/); comErro((m) => { m.itens = {}; }, /itens: deveria ser uma lista/); comErro((m) => { delete m.terreno; }, /terreno/); comErro((m) => { m.terreno.largura = 5000; }, /terreno\.largura/);
  comErro((m) => { m.itens.find((i: any) => i.tipo === 'movel').movel = 'dragao'; }, /“dragao” não existe/); comErro((m) => { m.itens.find((i: any) => i.tipo === 'movel').giro = 1.5; }, /giro: deveria ser 0, 1, 2 ou 3/); comErro((m) => { m.itens.find((i: any) => i.tipo === 'edificio').portas[0].posicao = 40; }, /não cabe na parede/);
  comErro((m) => { m.itens.push({ id: 'z', tipo: 'modulo', modulo: 'sumiu', x: 0, z: 0 }); }, /“sumiu”, que não veio/); comErro((m) => { m.trajetos[0].de = 3; }, /trajetos\[0\]\.de/); comErro((m) => { m.itens = Array(3001).fill(m.itens[0]); }, /limite é 3000/);
  assert.throws(() => lerTexto(escreverMapa(mapaDeExemplo()).replace('"x": ', '').replace('"x":-6', '"x":1e999')), /./);
});
test('nome com HTML é só texto, e campo estranho não entra no mapa', () => {
  const t = `{"formato":"bapo-mapa-1","nome":"<img src=x onerror=alert(1)>\\u202e","__proto__":{"admin":true},"terreno":{"largura":20,"profundidade":20},"itens":[{"id":"__proto__","tipo":"movel","movel":"mesa","x":0,"z":0,"onclick":"alert(1)","constructor":1}]}`, c = lerTexto(t);
  assert.ok(c.tipo === 'mapa'); assert.equal(c.mapa.nome, '<img src=x onerror=alert(1)>'); assert.deepEqual(Object.keys(c.mapa.itens[0]).sort(), ['giro', 'id', 'movel', 'tipo', 'x', 'z']); assert.equal(({} as any).admin, undefined); assert.equal((c.mapa as any).admin, undefined);
  comErro((m) => { m.itens.find((i: any) => i.tipo === 'movel').movel = '__proto__'; }, /não existe/); comErro((m) => { m.itens.find((i: any) => i.tipo === 'movel').movel = 'constructor'; }, /não existe/);
});
test('mapa grande de verdade continua abrindo', () => {
  const m = mapaCom(...Array.from({ length: 3000 }, (_, i) => movel('cadeira', (i % 60) * 0.6 - 18, Math.floor(i / 60) * 0.5 - 12))), t = escreverMapa(m); const c = lerTexto(t); assert.ok(c.tipo === 'mapa' && c.mapa.itens.length === 3000);
});

for (const nome of ['Modulos.json', 'Elementos.json']) test(`biblioteca/${nome}, quando existe, entra inteira`, { skip: !existsSync(new URL(`../../biblioteca/${nome}`, import.meta.url)) && 'o arquivo ainda não existe' }, () => {
  const REAL = new URL(`../../biblioteca/${nome}`, import.meta.url);
  const c = lerTexto(readFileSync(REAL, 'utf8')); assert.ok(c.tipo === 'modulos'); if (c.tipo !== 'modulos') return; assert.deepEqual(c.recusados, []); assert.ok(c.modulos.length > 0);
});
test('os exemplos do FORMATO.md abrem como estão escritos', () => {
  const blocos = [...readFileSync(new URL('../FORMATO.md', import.meta.url), 'utf8').matchAll(/```json\r?\n([\s\S]*?)```/g)].map((b) => lerTexto(b[1]));
  assert.deepEqual(blocos.map((c) => c.tipo), ['mapa', 'mapa', 'modulos']); const [m, n, b] = blocos;
  if (n.tipo === 'mapa') { assert.deepEqual(n.deFora, []); assert.equal(extensoes(n.mapa).length, 10); assert.deepEqual(analisar(n.mapa, new Malha(n.mapa)).map((a) => a.texto), []); }
  if (m.tipo === 'mapa') { assert.equal(m.mapa.itens.length, 5); assert.deepEqual(analisar(m.mapa, new Malha(m.mapa)), []); } if (b.tipo === 'modulos') assert.deepEqual(b.recusados, []);
});
