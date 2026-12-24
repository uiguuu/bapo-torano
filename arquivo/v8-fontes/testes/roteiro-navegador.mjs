// Confere no Edge o caminho de quem segue o roteiro: links abrem o caso certo na mesma aba e as respostas saem copiadas.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { lerCodigo } from '../src/jogo/codigo.ts';
import { NAVEGADOR } from './navegador/abrir.mjs';

const b = await chromium.launch(NAVEGADOR), c = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), erros = [], ok = (t) => console.log('ok  ', t);
c.on('page', (q) => q.on('pageerror', (e) => erros.push(e.message))); p.on('pageerror', (e) => erros.push(e.message));
await p.goto(new URL('../../arquivo/versoes-antigas/Roteiro-v7.html', import.meta.url).href); await p.screenshot({ path: fileURLToPath(new URL('../resultados/v7/roteiro.png', import.meta.url)), fullPage: true });
const links = await p.locator('main a[href*="#"]').all(); assert.ok(links.length >= 6); let jogo = null;
for (const l of links) {
  const pedido = lerCodigo(await l.getAttribute('href')).pedido;
  if (!jogo) { [jogo] = await Promise.all([c.waitForEvent('page'), l.click()]); await jogo.waitForFunction(() => window.boteco); await jogo.click('#iniciar'); } else { await l.click(); await jogo.waitForFunction((s) => window.boteco.partida.rodada.semente === s, pedido.rodada.semente); }
  await jogo.waitForFunction((t) => !window.boteco.partida.procurando && window.boteco.mundo.t >= t - 0.05, pedido.t, { timeout: 90000 });
  const e = await jogo.evaluate(() => ({ t: window.boteco.mundo.t, r: window.boteco.partida.rodada, aviso: !document.getElementById('recado').hidden && document.getElementById('recado').textContent }));
  assert.deepEqual(e.r, pedido.rodada); assert.ok(e.t < pedido.t + 5, `${e.t} ${pedido.t}`); assert.equal(e.aviso, false);
}
await p.locator('main a:not([href*="#"])').click(); await jogo.waitForFunction(() => window.boteco && !window.boteco.partida.valendo); const livre = await jogo.evaluate(() => window.boteco.partida.rodada.ajustes); assert.equal(livre.briga, 1); assert.equal(livre.tiroteio, 1);
assert.equal(c.pages().length, 2); ok(`${links.length} links abrem a rodada e o instante certos, sempre na mesma aba e sem aviso`);
await p.click('#copiar'); assert.match(await p.textContent('#aviso'), /Nenhuma/); await p.locator('fieldset label').first().click(); await p.locator('textarea').first().fill('teste'); await p.click('#copiar'); const t = await p.evaluate(() => navigator.clipboard.readText()); assert.match(t, /^Respostas do roteiro/); assert.equal(t.trim().split(/\r?\n/).length, 3);
await p.reload(); assert.equal(await p.locator('textarea').first().inputValue(), 'teste'); assert.ok(!/Users/.test(await p.content())); ok('respostas copiam e continuam ao reabrir'); assert.deepEqual(erros, []); await b.close();
