// Custo de desenhar, leitura das peças em miniatura e reconhecimento de vários moradores. Grava medicoes/navegador.json. Uso: node testes/medir.mjs [custo|legibilidade|identidade]
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { NAVEGADOR } from './navegador/abrir.mjs';
const quais = process.argv[2] ? [process.argv[2]] : ['custo', 'legibilidade', 'identidade'], vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await vite.listen();
const b = await chromium.launch(NAVEGADOR), saida = {}, url = `http://127.0.0.1:${vite.httpServer.address().port}/medida.html`;
try {
  const abre = async () => { const p = await b.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => console.log('[erro]', e.stack)); p.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text().slice(0, 400))); await p.goto(url); await p.waitForFunction(() => document.title === 'pronto'); return p; };
  // O custo é medido sozinho, para as outras páginas não disputarem a placa.
  for (const q of quais) { const p = await abre(); if (!saida.placa) saida.placa = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; }); const t = Date.now(); saida[q] = await p.evaluate((n) => window.medir[n](), q); console.log(q, `${Date.now() - t} ms`); await p.close(); }
} finally { await b.close(); await vite.close(); }
if (quais.length === 3) { const pasta = new URL('../medicoes/', import.meta.url); mkdirSync(pasta, { recursive: true }); writeFileSync(new URL('navegador.json', pasta), JSON.stringify(saida, null, 1)); }
const { legibilidade: l, ...resto } = saida; console.log(JSON.stringify(resto, null, 1)); if (l) console.log('pixels do corpo', l.pixelsDoCorpo, '\n', Object.entries(l.pecas).sort((a, b2) => Math.max(...a[1]) - Math.max(...b2[1])).map(([k, v]) => `${k} ${v.join('/')}`).join(', '));
