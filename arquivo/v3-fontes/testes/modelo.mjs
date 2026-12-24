// Fotografa a folha de modelo do Bapinho. Uso: node testes/modelo.mjs [poses separadas por vírgula] [lado do quadro] [nome do arquivo] [pasta] [facetado | macio]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NAVEGADOR } from './navegador/abrir.mjs';
const [poses = '', quadro = '300', nome = 'modelo', onde = 'resultados', modelo = ''] = process.argv.slice(2);
const pasta = fileURLToPath(new URL(`../${onde}/`, import.meta.url)); mkdirSync(pasta, { recursive: true });
const vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await vite.listen();
const b = await chromium.launch(NAVEGADOR), p = await b.newPage({ viewport: { width: 4 * Number(quadro), height: 900 } });
p.on('pageerror', (e) => console.log('[erro]', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text()));
await p.goto(`http://127.0.0.1:${vite.httpServer.address().port}/modelo.html#quadro=${quadro}${poses ? `&poses=${poses}` : ''}${modelo ? `&modelo=${modelo}` : ''}`);
await p.waitForFunction(() => document.title === 'pronto');
await p.locator('#folha').screenshot({ path: `${pasta}${nome}.png` });
await b.close(); await vite.close(); console.log(`${pasta}${nome}.png`);
