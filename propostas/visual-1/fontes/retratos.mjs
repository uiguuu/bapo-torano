// Tira os retratos do Bapinho a partir do modelo em boteco/src. Uso: node retratos.mjs [lista em JSON]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const raiz = new URL('../../../', import.meta.url), req = createRequire(new URL('boteco/package.json', raiz)), { chromium } = req('playwright-core'), { createServer } = await import(pathToFileURL(req.resolve('vite')).href);
const aqui = fileURLToPath(new URL('.', import.meta.url)), pasta = `${aqui}retratos/`; mkdirSync(pasta, { recursive: true });
const PADRAO = [
  { nome: 'vencedor', pose: 'comemorando', giro: 0.12, alto: 1.2, w: 236, h: 150, ppm: 166, y: 1.16 },
  { nome: 'bebendo', pose: 'bebendo', giro: 0.35, alto: 2.2, w: 150, h: 200, ppm: 112, y: 0.8 },
  { nome: 'p2', pose: 'garrafa', giro: 0, alto: 1.2, w: 76, h: 66, ppm: 74, y: 0.98 },
  { nome: 'p3', pose: 'socando', giro: 0.25, alto: 1.2, w: 76, h: 66, ppm: 74, y: 0.98 },
  { nome: 'p4', pose: 'escudo', giro: 0.45, alto: 1.2, w: 76, h: 66, ppm: 74, y: 0.98 },
  { nome: 'p5', pose: 'parado', giro: -0.45, alto: 1.2, w: 76, h: 66, ppm: 74, y: 0.98 },
];
const lista = process.argv[2] ? JSON.parse(process.argv[2]) : PADRAO;
const vite = await createServer({ configFile: false, root: aqui, cacheDir: fileURLToPath(new URL('boteco/node_modules/.vite-propostas', raiz)), resolve: { alias: [{ find: /^three$/, replacement: fileURLToPath(new URL('boteco/node_modules/three/build/three.module.js', raiz)) }] }, server: { port: 0, host: '127.0.0.1', fs: { allow: [fileURLToPath(raiz)] } }, logLevel: 'error' }); await vite.listen();
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('pageerror', (e) => console.log('[erro]', e.message)); await p.goto(`http://127.0.0.1:${vite.httpServer.address().port}/retrato.html`); await p.waitForFunction(() => document.title === 'pronto');
for (const r of lista) { const u = await p.evaluate((x) => window.retratar(x), r); writeFileSync(`${pasta}${r.nome}.png`, Buffer.from(u.split(',')[1], 'base64')); }
console.log(lista.map((r) => r.nome).join(' ')); await b.close(); await vite.close();
