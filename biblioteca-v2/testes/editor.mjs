// Importa os arquivos desta biblioteca no ../arquivo/ferramentas/editor/Editor.html, sem mudar nada lá. Uso: npm run editor
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const aqui = (n) => fileURLToPath(new URL(`../${n}`, import.meta.url)), EDITOR = new URL(process.env.EDITOR_HTML ?? '../../arquivo/ferramentas/editor/Editor.html', import.meta.url), OUTRO = !!process.env.EDITOR_HTML;
if (!existsSync(EDITOR)) { console.log('Editor.html ainda não existe: nada a provar.'); process.exit(0); }
const LARGO = 132, FUNDO = 104;
const MODULOS = JSON.parse(await readFile(aqui('Modulos.json'), 'utf8')).modulos, ELEMENTOS = JSON.parse(await readFile(aqui('Elementos.json'), 'utf8')).modulos;
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), erros = [], rede = [];
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => erros.push(String(e))); p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); p.on('request', (r) => /^(https?|wss?):/.test(r.url()) && rede.push(r.url()));
const foto = async (n) => { if (OUTRO) return; await p.waitForTimeout(350); await p.screenshot({ path: aqui(`capturas/${n}.png`) }); }, passo = (t) => console.log(`✔ ${t}`);
const mandar = (arquivos) => p.setInputFiles('#seletor-de-arquivo', arquivos), mapa = () => p.evaluate(() => window.editorDeMapas.loja.mapa), recados = () => p.textContent('#recados');
const recusou = async () => (await p.locator('dialog[open]').count()) ? p.locator('dialog[open]').innerText() : '';
try {
  await p.goto(EDITOR.href); await p.waitForFunction(() => window.editorDeMapas);
  await p.click('#novo'); const novo = p.locator('dialog[open]'); await novo.getByLabel('Largura').first().fill(String(LARGO)); await novo.getByLabel('Profundidade').first().fill(String(FUNDO)); await p.click('#criar-vazio'); await p.waitForFunction(() => window.editorDeMapas.loja.mapa.itens.length === 0);

  // 1. um módulo exportado sozinho pelo catálogo, depois a biblioteca inteira, depois as peças avulsas
  await mkdir(aqui('resultados'), { recursive: true }); const cat = await b.newPage({ acceptDownloads: true }); await cat.goto(new URL('../Catalogo-v2.html#padaria', import.meta.url).href); await cat.waitForFunction(() => window.catalogo?.atual); await cat.check('#minimo');
  const [d] = await Promise.all([cat.waitForEvent('download'), cat.click('#exportar-um')]); await d.saveAs(aqui('resultados/padaria.json')); await cat.close();
  await mandar(aqui('resultados/padaria.json')); await p.waitForFunction(() => window.editorDeMapas.loja.mapa.modulos.length === 1); assert.equal(await recusou(), ''); passo('padaria exportada sozinha, só com os campos obrigatórios, entrou');
  await mandar(aqui('Modulos.json')); await p.waitForFunction((n) => window.editorDeMapas.loja.mapa.modulos.length === n, MODULOS.length); assert.equal(await recusou(), ''); passo(`Modulos.json: ${MODULOS.length} de ${MODULOS.length} aceitos. Recado: ${(await recados()).trim()}`);
  await mandar(aqui('Elementos.json')); await p.waitForFunction((n) => window.editorDeMapas.loja.mapa.modulos.length === n, MODULOS.length + ELEMENTOS.length); assert.equal(await recusou(), ''); passo(`Elementos.json: ${ELEMENTOS.length} de ${ELEMENTOS.length} aceitos`);
  const campos = (m) => ({ id: m.id, nome: m.nome, largura: m.largura, profundidade: m.profundidade, pecas: m.pecas.map(({ tipo, x, y, z, largura, altura, profundidade, cor, solido }) => ({ tipo, x, y, z, largura, altura, profundidade, cor, solido })), portas: m.portas.map(({ x, z, largura }) => ({ x, z, largura })), pontos: m.pontos.map(({ x, z, uso }) => ({ x, z, uso })) });
  assert.deepEqual((await mapa()).modulos, [...MODULOS, ...ELEMENTOS].map(campos)); passo('o que ficou no editor é igual ao arquivo, campo por campo');

  // 2. cada lugar posto no mapa pela paleta e pelo mouse, em fileiras com folga entre eles
  const por = async (id, x, z) => { await p.locator(`[data-modulo="${id}"]`).click(); const [u, v] = await p.evaluate(([a, c]) => { const r = document.getElementById('planta').getBoundingClientRect(), [s, t] = window.editorDeMapas.planta.naTela(a, c); return [r.left + s, r.top + t]; }, [x, z]); await p.mouse.move(u, v); await p.mouse.click(u, v); };
  const de = (id) => MODULOS.find((m) => m.id === id), FILEIRAS = []; let fila = []; for (const m of [...MODULOS].sort((x, y) => y.profundidade - x.profundidade || y.largura - x.largura)) { if (fila.reduce((n, q) => n + q.largura + 3, m.largura) > LARGO - 6) { FILEIRAS.push(fila); fila = []; } fila.push(m); } FILEIRAS.push(fila);
  let zf = -FUNDO / 2 + 4; for (const f of FILEIRAS) { const fundo = Math.max(...f.map((m) => m.profundidade)); let x = -f.reduce((n, m) => n + m.largura + 3, -3) / 2; for (const m of f) { await por(m.id, x + m.largura / 2, zf + fundo / 2); x += m.largura + 3; } zf += fundo + 3; } assert.ok(zf < FUNDO / 2 + 3, `faltou terreno: ${zf}`);
  await p.keyboard.press('Escape'); const itens = (await mapa()).itens; assert.deepEqual(itens.map((i) => i.modulo).sort(), MODULOS.map((m) => m.id).sort()); passo(`os ${itens.length} lugares foram postos no mapa pela paleta`);

  // 3. o pedestre de teste do próprio editor sai da calçada e vai até cada ponto de rotina de cada lugar
  const resultados = []; for (const item of itens) {
    const m = de(item.modulo), porta = m.portas[0], alvos = m.pontos, lado = Math.abs(Math.abs(porta.z) - m.profundidade / 2) < 0.01;
    const fora = lado ? [porta.x, porta.z + Math.sign(porta.z)] : [porta.x + Math.sign(porta.x), porta.z];
    await p.evaluate(([i, f, a]) => { const { loja } = window.editorDeMapas; loja.gravar('prova', { ...loja.mapa, trajetos: a.map((q, n) => ({ id: `t${i.modulo}${n}`, de: { x: i.x + f[0], z: i.z + f[1] }, para: { x: i.x + q.x, z: i.z + q.z } })) }); }, [item, fora, alvos]);
    await p.waitForFunction(([k, n]) => window.editorDeMapas.rotas.length === n && window.editorDeMapas.rotas[0].id === k, [`t${item.modulo}0`, alvos.length]); for (const [n, r] of (await p.evaluate(() => window.editorDeMapas.rotas)).entries()) resultados.push({ m: item.modulo, ponto: `${alvos[n].nome} (${alvos[n].x}, ${alvos[n].z})`, chega: r.chega, metros: r.metros, motivo: r.motivo });
  }
  const falhas = resultados.filter((r) => !r.chega); assert.deepEqual(falhas.map((r) => `${r.m}: ${r.ponto} · ${r.motivo}`), []); passo(`${resultados.length} trajetos no pedestre do editor, da rua até cada ponto de rotina: todos chegam`);
  await p.evaluate(() => { const { loja } = window.editorDeMapas; loja.gravar('prova', { ...loja.mapa, trajetos: [] }); }); await p.waitForTimeout(400);
  const avisos = await p.evaluate(() => window.editorDeMapas.avisos.map((a) => `${a.nivel} ${a.grupo}: ${a.texto}`)); assert.deepEqual(avisos, []); passo('nenhum aviso de sobreposição ou entrada bloqueada');

  const kb = await p.evaluate(() => Math.round(Object.values({ ...localStorage }).reduce((n, v) => n + v.length, 0) / 1000)); console.log(`  o rascunho com os ${MODULOS.length + ELEMENTOS.length} módulos ocupa ${kb} mil caracteres no navegador`);

  // ida e volta: o mapa exportado abre em outra janela e sai igual, letra por letra
  const exportar = async (q) => { const [x] = await Promise.all([q.waitForEvent('download'), q.click('#exportar')]); return readFile(await x.path(), 'utf8'); }, ida = await exportar(p), outra = await b.newContext({ acceptDownloads: true }), q = await outra.newPage(); await q.goto(EDITOR.href); await q.waitForFunction(() => window.editorDeMapas); await q.setInputFiles('#seletor-de-arquivo', { name: 'volta.mapa.json', mimeType: 'application/json', buffer: Buffer.from(ida) }); await q.waitForFunction((n) => window.editorDeMapas.loja.mapa.itens.length === n, itens.length);
  assert.deepEqual((await q.evaluate(() => window.editorDeMapas.loja.mapa)).itens, itens); assert.equal(await exportar(q), ida); await outra.close(); passo(`ida e volta: mapa com os ${itens.length} lugares (${(ida.length / 1e6).toFixed(1)} MB) sai, abre em outro navegador e sai igual`);

  // 4. capturas nos três modos de parede do editor
  await foto('36-editor-planta-e-maquete'); await p.click('[data-ver="maquete"]'); for (const modo of ['abertas', 'cortadas', 'fechadas']) { await p.click(`[data-modo="${modo}"]`); await foto(`37-editor-3d-${modo}`); }
  assert.deepEqual(erros, []); assert.deepEqual(rede, []); passo('sem erro no console e sem acesso à rede');
  if (!OUTRO) await writeFile(aqui('resultados/editor.json'), JSON.stringify({ resultados, avisos }, null, 1));
} catch (e) { console.log(`✖ ${String(e.message).slice(0, 4000)}`); await foto('../resultados/editor-falha'); console.log('erros', erros); process.exitCode = 1; } finally { await b.close(); }
