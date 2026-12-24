// Fotografa a página em alguns estados: node testes/navegador/olhar.mjs nome LxA "código opcional com g = window.guardaRoupa" [...]
import { chromium } from 'playwright-core';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NAVEGADOR } from './abrir.mjs';
const raiz = fileURLToPath(new URL('../../', import.meta.url)), a = process.argv.slice(2), b = await chromium.launch(NAVEGADOR); const pedidos = []; for (let i = 0; i < a.length; i += 3) pedidos.push(a.slice(i, i + 3));
await Promise.all(pedidos.map(async ([nome, tam, js]) => {
  const [width, height] = tam.split('x').map(Number), p = await b.newPage({ viewport: { width, height } }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(nome, m.type(), m.text())); p.on('pageerror', (e) => console.log(nome, 'ERRO', e.stack));
  await p.goto(pathToFileURL(raiz + 'Guarda-roupa.html').href); await p.waitForTimeout(700); if (js) await p.evaluate(`{const g=window.guardaRoupa, clica=(t)=>[...document.querySelectorAll('button')].find((b)=>b.textContent.trim()===t||b.getAttribute('aria-label')===t).click();${js}}`); await p.waitForTimeout(1500); await p.screenshot({ path: `${raiz}resultados/${nome}.png` }); 
}));
await b.close();
