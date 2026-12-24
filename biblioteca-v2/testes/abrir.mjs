import { chromium } from 'playwright-core';
/** Abre o Catalogo-v2.html final como arquivo local, no Edge, e anota erros do console e qualquer acesso à rede. */
export async function abrir({ largura = 1600, altura = 900, endereco = '', arquivo = '../Catalogo-v2.html', toque = false } = {}) {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const erros = [], rede = [], p = await b.newPage({ viewport: { width: largura, height: altura }, hasTouch: toque, acceptDownloads: true });
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text())); p.on('pageerror', (e) => erros.push(e.message));
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) rede.push(r.url()); });
  await p.goto(/^https?:/.test(arquivo) ? arquivo + endereco : new URL(arquivo, import.meta.url).href + endereco); await p.waitForFunction(() => window.catalogo?.atual);
  return { b, p, erros, rede };
}
export const quadro = (p) => p.evaluate(() => new Promise((r) => { window.catalogo.visor.desenhar(); requestAnimationFrame(() => requestAnimationFrame(r)); }));
