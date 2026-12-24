// Monta as imagens e guarda em propostas/visual-1. Uso: node montar.mjs [inicio] [resultado]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(new URL('../../../boteco/package.json', import.meta.url))('playwright-core'), aqui = new URL('.', import.meta.url), TIPO = { js: 'text/javascript', html: 'text/html', png: 'image/png', woff2: 'font/woff2' };
const s = createServer(async (q, r) => { try { const u = q.url.split('?')[0].slice(1), f = await readFile(new URL(u, aqui)); r.writeHead(200, { 'content-type': TIPO[u.split('.').pop()] ?? 'text/plain' }); r.end(f); } catch { r.writeHead(404); r.end(); } }).listen(0, '127.0.0.1'); await new Promise((ok) => s.once('listening', ok));
const b = await chromium.launch({ channel: 'msedge', headless: true });
await Promise.all((process.argv.length > 2 ? process.argv.slice(2) : ['inicio', 'resultado']).map(async (n) => {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => { console.log('[erro]', e.message); process.exit(1); }); p.on('console', (m) => console.log(m.text()));
  await p.goto(`http://127.0.0.1:${s.address().port}/${n}.html`); await p.waitForFunction(() => document.title === 'pronto', null, { timeout: 9000 }); const png = fileURLToPath(new URL(`../${n}.png`, aqui)); await p.screenshot({ path: png }); console.log(png);
  if (process.env.MINI) { await p.evaluate(() => { document.body.innerHTML = `<img src="${document.getElementById('tela').toDataURL()}" style="width:640px;display:block">`; }); await p.setViewportSize({ width: 640, height: 360 }); await p.waitForTimeout(200); await p.screenshot({ path: `${process.env.MINI}/${n}-640.png` }); }
}));
await b.close(); s.close();
