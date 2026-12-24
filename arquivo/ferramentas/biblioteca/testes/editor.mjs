// Importa os arquivos desta biblioteca no ../editor/Editor.html, sem mudar nada lá. Uso: npm run editor
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const aqui = (n) => fileURLToPath(new URL(`../${n}`, import.meta.url)), EDITOR = new URL('../../editor/Editor.html', import.meta.url);
if (!existsSync(EDITOR)) { console.log('Editor.html ainda não existe: nada a provar.'); process.exit(0); }
const MODULOS = JSON.parse(await readFile(aqui('Modulos.json'), 'utf8')).modulos, ELEMENTOS = JSON.parse(await readFile(aqui('Elementos.json'), 'utf8')).modulos;
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), erros = [], rede = [];
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => erros.push(String(e))); p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); p.on('request', (r) => /^(https?|wss?):/.test(r.url()) && rede.push(r.url()));
const foto = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: aqui(`capturas/${n}.png`) }); }, passo = (t) => console.log(`✔ ${t}`);
const mandar = (arquivos) => p.setInputFiles('#seletor-de-arquivo', arquivos), mapa = () => p.evaluate(() => window.editorDeMapas.loja.mapa), recados = () => p.textContent('#recados');
const recusou = async () => (await p.locator('dialog[open]').count()) ? p.locator('dialog[open]').innerText() : '';
try {
  await p.goto(EDITOR.href); await p.waitForFunction(() => window.editorDeMapas);
  await p.click('#novo'); const novo = p.locator('dialog[open]'); await novo.getByLabel('Largura').first().fill('74'); await novo.getByLabel('Profundidade').first().fill('46'); await p.click('#criar-vazio'); await p.waitForFunction(() => window.editorDeMapas.loja.mapa.itens.length === 0);

  // 1. um módulo exportado sozinho pelo catálogo, depois a biblioteca inteira, depois as peças avulsas
  await mkdir(aqui('resultados'), { recursive: true }); const cat = await b.newPage({ acceptDownloads: true }); await cat.goto(new URL('../Catalogo.html#padaria', import.meta.url).href); await cat.waitForFunction(() => window.catalogo?.atual); await cat.check('#minimo');
  const [d] = await Promise.all([cat.waitForEvent('download'), cat.click('#exportar-um')]); await d.saveAs(aqui('resultados/padaria.json')); await cat.close();
  await mandar(aqui('resultados/padaria.json')); await p.waitForFunction(() => window.editorDeMapas.loja.mapa.modulos.length === 1); assert.equal(await recusou(), ''); passo('padaria exportada sozinha, só com os campos obrigatórios, entrou');
  await mandar(aqui('Modulos.json')); await p.waitForFunction((n) => window.editorDeMapas.loja.mapa.modulos.length === n, MODULOS.length); assert.equal(await recusou(), ''); passo(`Modulos.json: ${MODULOS.length} de ${MODULOS.length} aceitos. Recado: ${(await recados()).trim()}`);
  await mandar(aqui('Elementos.json')); await p.waitForFunction((n) => window.editorDeMapas.loja.mapa.modulos.length === n, MODULOS.length + ELEMENTOS.length); assert.equal(await recusou(), ''); passo(`Elementos.json: ${ELEMENTOS.length} de ${ELEMENTOS.length} aceitos`);
  const campos = (m) => ({ id: m.id, nome: m.nome, largura: m.largura, profundidade: m.profundidade, pecas: m.pecas.map(({ tipo, x, y, z, largura, altura, profundidade, cor, solido }) => ({ tipo, x, y, z, largura, altura, profundidade, cor, solido })), portas: m.portas.map(({ x, z, largura }) => ({ x, z, largura })), pontos: m.pontos.map(({ x, z, uso }) => ({ x, z, uso })) });
  assert.deepEqual((await mapa()).modulos, [...MODULOS, ...ELEMENTOS].map(campos)); passo('o que ficou no editor é igual ao arquivo, campo por campo');

  // 2. cada lugar posto no mapa pela paleta e pelo mouse, em três fileiras com folga entre eles
  const por = async (id, x, z) => { await p.locator(`[data-modulo="${id}"]`).click(); const [u, v] = await p.evaluate(([a, c]) => { const r = document.getElementById('planta').getBoundingClientRect(), [s, t] = window.editorDeMapas.planta.naTela(a, c); return [r.left + s, r.top + t]; }, [x, z]); await p.mouse.move(u, v); await p.mouse.click(u, v); };
  const FILEIRAS = [[-15, ['padaria', 'supermercado', 'academia', 'farmacia']], [0, ['posto', 'bar-sinuca', 'oficina']], [14, ['barbearia', 'loterica', 'pizzaria']]], de = (id) => MODULOS.find((m) => m.id === id);
  for (const [z, ids] of FILEIRAS) { let x = -ids.reduce((s, id) => s + de(id).largura + 3, -3) / 2; for (const id of ids) { await por(id, x + de(id).largura / 2, z); x += de(id).largura + 3; } }
  await p.keyboard.press('Escape'); const itens = (await mapa()).itens; assert.deepEqual(itens.map((i) => i.modulo).sort(), MODULOS.map((m) => m.id).sort()); passo('os dez lugares foram postos no mapa pela paleta');

  // 3. o pedestre de teste do próprio editor sai da calçada e vai até pontos de rotina de cada lugar
  const resultados = []; for (const item of itens) {
    const m = de(item.modulo), porta = m.portas[0], alvos = [m.pontos[0], m.pontos.reduce((a, q) => (q.z < a.z ? q : a)), m.pontos.at(-1)], lado = Math.abs(Math.abs(porta.z) - m.profundidade / 2) < 0.01;
    const fora = lado ? [porta.x, porta.z + Math.sign(porta.z)] : [porta.x + Math.sign(porta.x), porta.z];
    await p.evaluate(([i, f, a]) => { const { loja } = window.editorDeMapas; loja.gravar('prova', { ...loja.mapa, trajetos: a.map((q, n) => ({ id: `t${i.modulo}${n}`, de: { x: i.x + f[0], z: i.z + f[1] }, para: { x: i.x + q.x, z: i.z + q.z } })) }); }, [item, fora, alvos]);
    await p.waitForFunction((k) => window.editorDeMapas.rotas.length === 3 && window.editorDeMapas.rotas[0].id === k, `t${item.modulo}0`); for (const r of await p.evaluate(() => window.editorDeMapas.rotas)) resultados.push({ m: item.modulo, chega: r.chega, metros: r.metros, motivo: r.motivo });
  }
  const falhas = resultados.filter((r) => !r.chega); assert.deepEqual(falhas, []); passo(`${resultados.length} trajetos no pedestre do editor, da rua até pontos de rotina: todos chegam`);
  await p.evaluate(() => { const { loja } = window.editorDeMapas; loja.gravar('prova', { ...loja.mapa, trajetos: [] }); }); await p.waitForTimeout(400);
  const avisos = await p.evaluate(() => window.editorDeMapas.avisos.map((a) => `${a.nivel} ${a.grupo}: ${a.texto}`)); assert.deepEqual(avisos, []); passo('nenhum aviso de sobreposição ou entrada bloqueada');

  const kb = await p.evaluate(() => Math.round(Object.values({ ...localStorage }).reduce((n, v) => n + v.length, 0) / 1000)); console.log(`  o rascunho com os ${MODULOS.length + ELEMENTOS.length} módulos ocupa ${kb} mil caracteres no navegador`);

  // 4. capturas nos três modos de parede do editor
  await foto('16-editor-planta-e-maquete'); await p.click('[data-ver="maquete"]'); for (const modo of ['abertas', 'cortadas', 'fechadas']) { await p.click(`[data-modo="${modo}"]`); await foto(`17-editor-3d-${modo}`); }
  assert.deepEqual(erros, []); assert.deepEqual(rede, []); passo('sem erro no console e sem acesso à rede');
  await writeFile(aqui('resultados/editor.json'), JSON.stringify({ resultados, avisos }, null, 1));
} catch (e) { console.log(`✖ ${String(e.message).slice(0, 1200)}`); await foto('../resultados/editor-falha'); console.log('erros', erros); process.exitCode = 1; } finally { await b.close(); }
