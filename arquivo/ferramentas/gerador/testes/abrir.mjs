// Abre um HTML final no Edge, como num duplo clique, e anota erros e qualquer tentativa de usar a rede.
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

export const RAIZ = fileURLToPath(new URL('../', import.meta.url)), FOTOS = `${RAIZ}resultados/`;
export const GERADOR = pathToFileURL(`${RAIZ}Gerador.html`).href;
export async function navegador() {
  mkdirSync(FOTOS, { recursive: true });
  const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), erros = [], rede = [];
  const pagina = async (url = GERADOR, { w = 1440, h = 900, opcoes = {}, antes, pronto = 'gerador' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, offline: url.startsWith('file:'), ...opcoes }); if (antes) await c.addInitScript(antes);
    const p = await c.newPage(); p.on('pageerror', (e) => erros.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); }); p.on('request', (r) => { if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith('http://127.0.0.1')) rede.push(r.url()); });
    await p.goto(url); await p.waitForFunction((n) => window[n], pronto); await p.waitForTimeout(400); return p;
  };
  return { b, pagina, erros, rede };
}
