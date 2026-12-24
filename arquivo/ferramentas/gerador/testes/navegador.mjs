// Prova o Gerador.html final no Edge e leva os mapas ao Editor.html de verdade. Uso: npm run navegador -- [partes]
// Nada é gravado na pasta do editor: ele é aberto por file:// num perfil descartável.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { FOTOS, GERADOR, navegador, RAIZ } from './abrir.mjs';

const { b, pagina, erros, rede } = await navegador(), ok = (t) => console.log('ok  ', t), espera = (p, ms = 300) => p.waitForTimeout(ms);
const EDITOR = `${RAIZ}../editor/Editor.html`, V2 = `${RAIZ}../editor-v2/Editor-v2.html`;
const texto = (p) => p.evaluate(() => window.gerador.exportar()), codigo = (p) => p.inputValue('#codigo');
const baixar = async (p, botao) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(botao)]); return { nome: d.suggestedFilename(), texto: readFileSync(await d.path(), 'utf8') }; };
const PEDIDOS = ['G1-TORRESMO-104x80-xmm-160-T-0', 'G1-CAJU-144x112-aal-420-T-0', 'G1-PAMONHA-64x48-dmc-60-T-0', 'G1-JILO-120x90-vbm-150-T-0', 'G1-MATRIZ-144x120-pmm-300-T-0', 'G1-ENORME-200x200-dal-1000-T-0'];

/** Baixa cada mapa pela tela do gerador, abre no editor, confere os avisos dele e exporta de volta. */
async function noEditor(nome, arq) {
  if (!existsSync(arq)) { console.log(`pulei o editor ${nome}: ${arq} não está aqui`); return; }
  const marca = statSync(arq).mtimeMs;
  for (let i = 0; i < PEDIDOS.length; i += 3) await Promise.all(PEDIDOS.slice(i, i + 3).map(async (cod, j) => {
    const k = i + j, g = await pagina(`${GERADOR}#${cod}`), m = await baixar(g, '#baixar'), meu = JSON.parse(m.texto); await g.close();
    const e = await pagina(pathToFileURL(arq).href, { w: 1600, h: 900, pronto: 'editorDeMapas' }); await e.setInputFiles('#seletor-de-arquivo', { name: m.nome, mimeType: 'application/json', buffer: Buffer.from(m.texto) }); await e.waitForFunction((n) => window.editorDeMapas.loja.mapa.nome === n, meu.nome); await espera(e, 1000);
    const r = await e.evaluate(() => ({ itens: window.editorDeMapas.loja.mapa.itens.length, avisos: window.editorDeMapas.avisos.map((a) => a.texto) })); assert.equal(r.itens, meu.itens.length); assert.deepEqual(r.avisos, [], cod);
    const volta = await baixar(e, '#exportar'); if (nome === 'v1') assert.equal(volta.texto, m.texto, 'o arquivo mudou na ida e volta'); else assert.equal(JSON.parse(volta.texto).itens.length, meu.itens.length);
    await e.screenshot({ path: `${FOTOS}editor-${nome}-${k + 1}.png` }); await e.close(); ok(`editor ${nome}: ${m.nome}, ${r.itens} peças, ${meu.modulos.length} módulos, 0 avisos, ${volta.texto === m.texto ? 'volta idêntico byte por byte' : 'volta com as mesmas peças'}`);
  }));
  if (nome === 'v1') assert.equal(statSync(arq).mtimeMs, marca);
}

const partes = {
  async uso() {
    const p = await pagina(), a = await texto(p); assert.equal(await codigo(p), await p.evaluate(() => window.gerador.bairro.codigo)); assert.equal(JSON.parse(a).formato, 'bapo-mapa-1'); assert.equal(await p.locator('.conferido .falta').count(), 0);
    await p.click('#outra'); await espera(p); const c = await texto(p); assert.notEqual(a, c); const cod = await codigo(p); await p.click('#voltar'); await espera(p); assert.equal(await texto(p), a); ok('gerar outra muda o bairro, e voltar traz o anterior idêntico');
    await p.fill('#codigo', cod); await p.keyboard.press('Enter'); await espera(p); assert.equal(await texto(p), c); const q = await pagina(`${GERADOR}#${cod}`); assert.equal(await texto(q), c); ok('código colado, ou no endereço, refaz o mesmo arquivo em outra janela');
    for (const x of JSON.parse(readFileSync(`${RAIZ}exemplos/indice.json`, 'utf8'))) { await q.goto('about:blank'); await q.goto(`${GERADOR}#${x.codigo}`); await q.waitForFunction(() => window.gerador?.bairro); assert.equal(await texto(q), readFileSync(`${RAIZ}exemplos/${x.arquivo}`, 'utf8'), x.arquivo); } await q.close(); ok('cada exemplo sai idêntico do navegador pelo seu código');
    const d = await baixar(p, '#baixar'); assert.match(d.nome, /^[a-z0-9-]+\.mapa\.json$/); assert.equal(d.texto, c); const e = await baixar(p, '#baixar-populacao'), g = JSON.parse(e.texto); assert.equal(g.formato, 'bapo-populacao-estimada-1'); assert.equal(g.pessoas.length, g.total); ok('mapa e estimativa baixam com o conteúdo da tela');
    for (const [seletor, ler, vale] of [['input[value=avenida]', 'tracado', 'avenida'], ['input[value=alta]', 'densidade', 'alta'], ['input[value=muito]', 'comercio', 'muito']]) { await p.locator(seletor).check({ force: true }); await espera(p); assert.equal(await p.evaluate((k) => window.gerador.config[k], ler), vale); }
    await p.fill('#campo-populacao', '333'); await p.keyboard.press('Enter'); await espera(p); assert.equal(await p.evaluate(() => window.gerador.bairro.populacao.pessoas.length), 333); await p.click('[data-foco=nenhum]'); await espera(p); assert.equal(JSON.parse(await texto(p)).modulos.length, 0); await p.locator('[data-foco=tipo-padaria]').check(); await espera(p); assert.deepEqual(JSON.parse(await texto(p)).modulos.map((m) => m.id), ['padaria']); await p.click('[data-foco=todos]'); await espera(p); ok('traçado, ocupação, mistura, população e tipos de comércio respondem');
    const antes = await texto(p); await p.fill('#campo-largura', '10'); await p.keyboard.press('Enter'); await espera(p); assert.ok(await p.locator('#impossivel').isVisible()); assert.ok(await p.locator('#baixar').isDisabled()); await p.screenshot({ path: `${FOTOS}impossivel.png` }); await p.click('#ajustar'); await espera(p); assert.equal(await p.locator('#impossivel').isVisible(), false); assert.equal(await p.evaluate(() => window.gerador.config.largura), 48); assert.notEqual(await texto(p), antes); ok('pedido impossível explica, trava o download e oferece o ajuste');
    await p.fill('#codigo', 'G1-quebrado'); await p.keyboard.press('Enter'); await espera(p); assert.match(await p.textContent('#recados'), /não está completo/); ok('código errado é explicado e não muda o bairro');
    await p.locator('.linha').first().click(); await espera(p); assert.match(await p.textContent('#onde'), /pessoa/); await p.close();
  },
  async maquete() {
    const p = await pagina(); await p.click('[data-vista=maquete]'); await espera(p, 1200); const n = await p.evaluate(() => window.gerador.maquete.palco.contas); assert.ok(n.triangulos > 50_000, JSON.stringify(n)); await p.click('[data-modo=fechadas]'); await espera(p, 600); await p.click('[data-camada=caminhos]'); await espera(p, 500); assert.ok(await p.locator('#maquete').isVisible()); await p.click('#outra'); await espera(p, 800); await p.click('[data-vista=planta]'); await espera(p); assert.ok(await p.locator('#planta').isVisible()); await p.close(); ok(`3D abre, fecha as casas e troca de bairro (${n.triangulos} triângulos)`);
    const q = await pagina(GERADOR, { antes: () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : o.call(this, t, ...r); }; } }); await q.click('[data-vista=maquete]'); await espera(q); assert.ok(await q.locator('#sem-3d').isVisible()); await q.click('[data-vista=planta]'); assert.ok((await texto(q)).length > 1000); await q.close(); while (erros.some((e) => /WebGL/i.test(e))) erros.splice(erros.findIndex((e) => /WebGL/i.test(e)), 1); ok('sem WebGL, a planta e o arquivo continuam');
  },
  editor: () => noEditor('v1', EDITOR), editorV2: () => noEditor('V2', V2),
  async biblioteca() {
    const p = await pagina(), antes = await texto(p), por = async (nome, o) => { await p.setInputFiles('#seletor', { name: nome, mimeType: 'application/json', buffer: Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)) }); await espera(p, 500); }, recado = () => p.textContent('#recados');
    const caixa = { tipo: 'caixa', x: 0, y: 0.02, z: 0, largura: 8, altura: 0.04, profundidade: 6, cor: '#aabbcc', solido: false }, escola = { id: 'escola', nome: '<img src=x onerror=alert(1)>', categoria: 'Educação', largura: 8, profundidade: 6, pecas: [caixa], portas: [{ x: 4, z: 0, largura: 1.6 }], pontos: [{ x: 0, z: 0, uso: 'estudar' }] };
    await por('escola.json', { formato: 'bapo-modulos-1', modulos: [escola, { ...escola, id: 'sem-porta', nome: 'Sem porta', portas: [] }] }); assert.match(await recado(), /1 módulo novo.*1 de fora/); assert.equal(await p.locator('[data-foco=tipo-escola]').count(), 1); assert.equal(await p.locator('img').count(), 0);
    await p.click('[data-foco=nenhum]'); await espera(p); await p.locator('[data-foco=tipo-escola]').check(); await espera(p); assert.deepEqual(JSON.parse(await texto(p)).modulos.map((m) => m.id), ['escola']); ok('biblioteca de fora entra, aparece nos tipos e vai no mapa; nome com HTML é só texto');
    await por('mapa.json', antes); assert.match(await recado(), /mapa pronto/); await por('x.json', '{oi'); assert.match(await recado(), /JSON válido/); await por('y.json', { formato: 'bapo-modulos-9', modulos: [] }); assert.ok(await recado()); await p.click('#biblioteca-original'); await espera(p); assert.equal(await p.evaluate(() => window.gerador.acervo.modulos.length), 10); ok('arquivo errado é recusado com motivo, e dá para voltar à v1');
    const v2 = `${RAIZ}../../../biblioteca-v2/Modulos.json`; if (existsSync(v2)) { const j = JSON.parse(readFileSync(v2, 'utf8')); await por('Modulos-v2.json', j); console.log(`      biblioteca-v2 de agora (${j.modulos.length} módulos): ${(await recado()).trim()}`); assert.equal(await p.locator('.conferido .falta').count(), 0); }
    await p.close();
  },
  async hospedagem() {
    const pedidos = [], s = createServer((q, r) => { pedidos.push(q.url); if (q.url.split('?')[0] === '/bapo/ferramentas/Gerador.html') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(readFileSync(`${RAIZ}Gerador.html`)); } else { r.statusCode = 404; r.end(); } }); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const p = await pagina(`http://127.0.0.1:${s.address().port}/bapo/ferramentas/Gerador.html#${PEDIDOS[1]}`), q = await pagina(`${GERADOR}#${PEDIDOS[1]}`); assert.equal(await texto(p), await texto(q)); assert.deepEqual(pedidos.filter((u) => !/favicon/.test(u)), ['/bapo/ferramentas/Gerador.html']); await p.close(); await q.close(); s.close(); ok('numa subpasta por HTTP pede só ele mesmo e gera o mesmo mapa do duplo clique');
  },
  async acesso() {
    const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
    for (const [nome, w, h, opcoes] of [['computador', 1440, 900, {}], ['celular', 390, 844, { hasTouch: true, isMobile: true }], ['estreito', 1024, 700, {}]]) {
      const p = await pagina(GERADOR, { w, h, opcoes: { bypassCSP: true, ...opcoes } }); await p.addScriptTag({ path: axe }); const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })); assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`), [], nome); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nome} rola de lado`); await p.screenshot({ path: `${FOTOS}tela-${nome}.png` }); await p.close(); ok(`${nome}: sem falha no axe e sem rolagem lateral`);
    }
    const p = await pagina(); await p.focus('input[value=xadrez]'); await p.keyboard.press('ArrowRight'); await espera(p); assert.equal(await p.evaluate(() => [window.gerador.config.tracado, document.activeElement.value].join()), 'avenida,avenida'); await p.close(); ok('teclado troca o traçado sem perder o foco');
  },
  async tempo() {
    const p = await pagina(`${GERADOR}#${PEDIDOS[5]}`); const t = await p.evaluate(async () => { const s = []; for (let k = 0; k < 5; k++) { const a = performance.now(); document.getElementById('outra').click(); s.push(performance.now() - a); await new Promise((r) => setTimeout(r, 200)); } return s.map(Math.round); }); await p.click('[data-vista=maquete]'); await espera(p, 1500); const c = await p.evaluate(() => window.gerador.maquete.palco.contas); await p.screenshot({ path: `${FOTOS}enorme-3d.png` }); await p.close(); assert.ok(Math.max(...t) < 5000); ok(`maior terreno com 1.000 pessoas: gera em ${t.join(', ')} ms; 3D com ${c.triangulos} triângulos`);
  },
};
const pede = process.argv.slice(2), quais = pede.length ? pede : Object.keys(partes); let falhou = 0;
await Promise.all(quais.map(async (n) => { try { await partes[n](); } catch (e) { falhou++; console.log(`FALHOU ${n}:`, e.stack?.split('\n').slice(0, 7).join('\n')); } }));
await b.close(); if (erros.length || rede.length) { falhou++; console.log('erros:', erros, 'rede:', rede); } else ok('nenhum erro no console e nenhum pedido à rede');
process.exitCode = falhou ? 1 : 0;
