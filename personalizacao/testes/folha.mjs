// Fotografa folhas de prova. Uso: node testes/folha.mjs nome "ver=chapeu&foco=cabeca" [nome2 "..."]
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { NAVEGADOR } from './navegador/abrir.mjs';
const pasta = fileURLToPath(new URL('../resultados/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await vite.listen();
const b = await chromium.launch(NAVEGADOR), pedidos = process.argv.slice(2);
for (let i = 0; i < pedidos.length; i += 2) {
  const p = await b.newPage({ viewport: { width: 1900, height: 1000 } }); p.on('pageerror', (e) => { console.log('[erro]', e.message); process.exit(1); }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[console]', m.text().slice(0, 600)));
  await p.goto(`http://127.0.0.1:${vite.httpServer.address().port}/folha.html#${pedidos[i + 1]}`); await p.waitForFunction(() => document.title === 'pronto', null, { timeout: 20000 }); await p.locator('#folha').screenshot({ path: `${pasta}${pedidos[i]}.png` }); await p.close();
}
await b.close(); await vite.close();
