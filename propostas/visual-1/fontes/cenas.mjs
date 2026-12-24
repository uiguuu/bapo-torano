// Fotografa o jogo de verdade em 640×360, que é a grade de pixels dele (cada pixel vira 3×3 em 1080p). Uso: node cenas.mjs [inicio|fim] ; guarda em cenas/
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const raiz = new URL('../../../', import.meta.url), { chromium } = createRequire(new URL('boteco/package.json', raiz))('playwright-core');
const html = ['Ladeira-v8.html', 'arquivo/versoes-antigas/Ladeira-v8.html'].map((f) => new URL(f, raiz)).find((u) => existsSync(u));
const pasta = fileURLToPath(new URL('cenas/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const RODADA = (n) => `#mapa=ladeira&rodada=${n}&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&briga=1&espalha=1&motoristas=1`;
async function abrir(n) { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.goto(html.href + RODADA(n)); await p.waitForFunction(() => window.boteco); await p.addStyleTag({ content: 'body > *:not(canvas) { opacity: 0 !important }' }); return p; }
/** [nome, x, z, metros na altura, y] */
async function fotos(p, lista) {
  for (const [nome, x, z, altura, y] of lista) {
    await p.evaluate(([x, z, a, y]) => { const g = window.boteco, c = g.palco.camera, auto = document.getElementById('camera-auto'); if (auto.getAttribute('aria-pressed') === 'true') auto.click(); g.partida.pausada = true; c.suave = false; c.ritmo = 400; if (a) { c.alvoDes.copy(c.noPlano(x, z, y ?? undefined)); c.zoomDes = c.altura / a; } else c.enquadrar(); }, [x, z, altura, y]);
    await p.waitForTimeout(400); await p.screenshot({ path: `${pasta}${nome}.png` }); console.log(nome);
  }
}
const quais = JSON.parse(process.argv[3] ?? 'null');
if (process.argv[2] !== 'fim') { const p = await abrir(17); await p.waitForTimeout(6000); await fotos(p, quais ?? [['inicio', 4.2, -5, 15.5]]); }
if (process.argv[2] !== 'inicio') {
  const p = await abrir(136); await p.click('#iniciar', { force: true });
  await p.evaluate(async () => { const g = window.boteco; while (g.mundo.fase !== 'fim') { for (let i = 0; i < 20; i++) g.avancar(1 / 60); await new Promise(requestAnimationFrame); } }); await p.waitForTimeout(500);
  writeFileSync(`${pasta}rodada-136.txt`, await p.innerText('#resumo')); await fotos(p, quais ?? [['fim', -3, 8, 15]]);
}
await b.close();
