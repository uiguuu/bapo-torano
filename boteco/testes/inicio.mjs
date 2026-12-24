// Quanto tempo até a tela inicial aparecer e até o jogo responder ao Começar. Uso: node testes/inicio.mjs nome=arquivo.html ... [--lento=1,4] [--vezes=5] [--perfil]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { NAVEGADOR } from './navegador/abrir.mjs';
const args = process.argv.slice(2), op = (n, d) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d, htmls = args.filter((a) => !a.startsWith('--')).map((a) => a.split('='));
const meio = (l) => l.sort((a, b) => a - b)[l.length >> 1], vezes = +op('vezes', '5'), b = await chromium.launch(NAVEGADOR);
// Conta do lado da página, desde a navegação: a primeira pintura com a placa pronta, a maior travada depois dela e o instante em que o jogo ficou inteiro.
const olheiro = () => {
  const r = (window.__inicio = { placa: 0, pronto: 0, travada: 0, cena: 0 }); let antes = 0;
  const ver = () => { const a = performance.now(), e = document.getElementById('iniciar'); if (r.placa && antes) r.travada = Math.max(r.travada, a - antes); antes = a;
    if (!r.placa && e && e.style.backgroundImage + e.style.width + e.querySelectorAll('canvas').length !== '0' ) requestAnimationFrame(() => { r.placa ||= performance.now(); });
    if (!r.pronto && window.boteco && window.boteco.pronto !== false) r.pronto = a; if (a < 60000) requestAnimationFrame(ver); }; requestAnimationFrame(ver); };
async function uma(html, lento) {
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 } }), p = await c.newPage(); await p.addInitScript(olheiro);
  if (lento > 1) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: lento });
  await p.goto(pathToFileURL(resolve(html)).href + '#semente=124', { waitUntil: 'commit' }); await p.waitForFunction(() => window.__inicio?.pronto && window.__inicio.placa, null, { timeout: 60000 }); await p.waitForTimeout(400);
  const r = await p.evaluate(() => window.__inicio); await c.close(); return r;
}
await uma(htmls[0][1], 1); // a primeira abertura aquece o navegador e não conta
for (const lento of op('lento', '1,4').split(',').map(Number)) {
  const t = Object.fromEntries(htmls.map(([n]) => [n, []])); for (let i = 0; i < vezes; i++) for (const [n, h] of htmls) t[n].push(await uma(h, lento));
  for (const [n] of htmls) console.log(`${lento}x ${n.padEnd(10)}`, ...['placa', 'pronto', 'travada'].map((k) => `${k} ${meio(t[n].map((r) => r[k])).toFixed(0)} ms`));
}
await b.close();
