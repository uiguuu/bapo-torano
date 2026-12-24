// Fotografa várias saídas de cada receita. Uso: node testes/mostruario.mjs <pasta> [primeira semente] [quantas] [tipos separados por vírgula]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { NAVEGADOR } from './navegador/abrir.mjs';
const [pasta, de = '1', n = '12', tipos = 'bar,padaria,mercado,farmacia,barbearia,restaurante,igreja,cinema,samba,academia,oficina,saude'] = process.argv.slice(2);
const vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await vite.listen();
const b = await chromium.launch(NAVEGADOR);
for (const tipo of tipos.split(',')) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => console.log('[erro]', tipo, e.message));
  await p.goto(`http://127.0.0.1:${vite.httpServer.address().port}/testes/navegador/mostruario.html#tipo=${tipo}&de=${de}&n=${n}`); await p.waitForFunction(() => document.title === 'pronto', null, { timeout: 60000 }).catch(() => console.log('não abriu', tipo)); await p.screenshot({ path: `${pasta}/receita-${tipo}.png` }); await p.close();
}
await b.close(); await vite.close();
