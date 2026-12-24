// Abre o Editor.html final no Edge, por file:// como num duplo clique, e anota erros e qualquer tentativa de usar a rede.
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

export const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
export const FOTOS = `${RAIZ}resultados/`;
export const ARQUIVO = pathToFileURL(`${RAIZ}Editor.html`).href;
export async function abrirEditor() {
  if (!existsSync(`${RAIZ}Editor.html`)) throw new Error('Rode npm run build antes.');
  mkdirSync(FOTOS, { recursive: true });
  const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), erros = [], rede = [];
  const pagina = async (w = 1440, h = 900, { url = ARQUIVO, opcoes = {}, antes, esperado } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, ...opcoes }); if (antes) await c.addInitScript(antes);
    const p = await c.newPage(); vigiar(p, esperado); await p.goto(url); await p.waitForFunction(() => window.editorDeMapas); await p.waitForTimeout(350); return p;
  };
  /** esperado: erro que o próprio teste provoca, como tentar rodar um script barrado. */
  const vigiar = (p, esperado) => { const nota = (t) => { if (!esperado?.test(t)) erros.push(t); }; p.on('pageerror', (e) => nota(String(e))); p.on('console', (m) => { if (m.type() === 'error') nota(m.text()); }); p.on('request', (r) => { if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith('http://127.0.0.1')) rede.push(r.url()); }); };
  return { b, pagina, erros, rede };
}
/** Ponto do mapa em coordenadas da janela, para o mouse. */
export const naTela = (p, x, z) => p.evaluate(([a, b]) => { const r = document.getElementById('planta').getBoundingClientRect(), [u, v] = window.editorDeMapas.planta.naTela(a, b); return [r.left + u, r.top + v]; }, [x, z]);
export async function clicar(p, x, z, o = {}) { const [a, b] = await naTela(p, x, z); await p.mouse.move(a, b); await p.mouse.click(a, b, o); }
export async function arrastar(p, x0, z0, x1, z1) { const [a, b] = await naTela(p, x0, z0), [c, d] = await naTela(p, x1, z1); await p.mouse.move(a, b); await p.mouse.down(); await p.mouse.move((a + c) / 2, (b + d) / 2, { steps: 4 }); await p.mouse.move(c, d, { steps: 4 }); await p.mouse.up(); }
export const mapa = (p) => p.evaluate(() => window.editorDeMapas.loja.mapa);
