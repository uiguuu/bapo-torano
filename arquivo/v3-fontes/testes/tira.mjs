// Monta uma tira de 12 quadros para conferir a animação. Uso: node testes/tira.mjs semente inicio passo x z zoom
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';
const [sem, ini, passo, x, z, zoom] = process.argv.slice(2).map(Number);
const { b, pagina } = await abrirBoteco(), p = await pagina(1200, 900, `#rodada=${sem}`);
await p.click('#iniciar');
await p.evaluate(([t, x, z, f]) => {
  const g = window.boteco, c = g.palco.camera; g.partida.pausada = true;
  while (g.mundo.t < t) g.avancar(1 / 60);
  c.enquadrar(); c.seguir(x, z); c.aproximar(f / 2);
  document.querySelectorAll('nav').forEach((e) => (e.style.display = 'none'));
}, [ini, x, z, zoom]);
await p.waitForTimeout(900);
const fotos = [];
for (let i = 0; i < 12; i++) {
  fotos.push((await p.screenshot({ clip: { x: 350, y: 225, width: 500, height: 450 }, type: 'jpeg', quality: 88 })).toString('base64'));
  await p.evaluate((d) => new Promise((ok) => { window.boteco.avancar(d); requestAnimationFrame(() => requestAnimationFrame(ok)); }), passo);
}
const q = await b.newPage({ viewport: { width: 1600, height: 1080 } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,400px)">${fotos.map((f) => `<img width=400 height=360 src="data:image/jpeg;base64,${f}">`).join('')}`);
await q.screenshot({ path: fileURLToPath(new URL(`../resultados/tira-${sem}-${ini}.png`, import.meta.url)) });
await b.close();
