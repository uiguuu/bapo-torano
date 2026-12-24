import { chromium } from 'playwright-core';
/** Abre o Laboratorio.html final como arquivo local, com a rede desligada, num Edge temporário. Anota erros e qualquer pedido para fora. */
export async function abrir({ largura = 1600, altura = 900, hash = '', url = new URL('../Laboratorio.html', import.meta.url).href, offline = true, toque = false } = {}) {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: largura, height: altura }, hasTouch: toque }), erros = [], rede = [];
  if (offline) await c.setOffline(true);
  const p = await c.newPage(); p.setDefaultTimeout(6000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text())); p.on('pageerror', (e) => erros.push(String(e.stack ?? e)));
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) rede.push(r.url()); });
  await p.goto(url + (hash ? `#${hash}` : ''), { timeout: 30000 }); await p.waitForFunction(() => window.lab?.sessao, null, { timeout: 20000 });
  return { b, p, erros, rede };
}
