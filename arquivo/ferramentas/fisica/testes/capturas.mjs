// Gera capturas/: para cada cena, uma tira com a sequência de poses e a tela inteira no auge. Uso: node testes/capturas.mjs
// O relógio é manual, então as imagens saem iguais em qualquer máquina.
import { mkdirSync } from 'node:fs';
import { abrir } from './abrir.mjs';
// passos contados do disparo; auge é o passo da imagem de tela inteira
const TIRAS = [
  ['escadaria', [2, 18, 36, 58, 85, 170], 58], ['pilhas', [2, 20, 32, 45, 70, 180], 36], ['prateleiras', [2, 32, 55, 85, 120, 240], 85], ['vidraca', [2, 16, 26, 40, 60, 200], 24],
  ['parede', [2, 26, 45, 80, 140, 320], 60], ['batida', [2, 26, 40, 55, 80, 240], 40], ['incendio', [40, 300, 560, 700, 900, 1300], 620],
];
const pasta = new URL('../capturas/', import.meta.url), em = (n) => new URL(n, pasta).pathname.slice(1).replaceAll('%20', ' '); mkdirSync(pasta, { recursive: true });
const andar = (p, ate) => p.evaluate((ate) => { const l = window.lab; for (; l.sessao.mundo.passo < ate + 10; ) { if (l.sessao.mundo.passo === 10) l.disparar(); l.dar(1); l.palco.atualizar(l.sessao.mundo, 1, 1 / 60); } l.palco.desenhar(1); l.palco.desenhar(1); }, ate);
const tudo = [];
async function cena([id, passos, auge]) {
  const { b, p, erros } = await abrir({ hash: id, largura: 900, altura: 620 }); await p.evaluate(() => { const l = window.lab; l.manual = true; l.reiniciar(); for (const s of ['#cenas', '#ajustes', '#barra']) document.querySelector(s).style.display = 'none'; l.palco.camera.margem = { e: 0, d: 0, b: 0 }; });
  const fotos = []; for (const n of passos) { await andar(p, n); fotos.push([n, (await p.screenshot()).toString('base64')]); }
  const q = await b.newPage(); await q.setViewportSize({ width: 1650, height: 100 });
  await q.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#0d3a43}div{position:relative}img{width:100%;display:block}span{position:absolute;left:8px;bottom:8px;font:700 20px 'Segoe UI';color:#2a1712;background:#ffd45e;border-radius:6px;padding:2px 9px}</style>${fotos.map(([n, f]) => `<div><img src="data:image/png;base64,${f}"><span>${(n / 60).toFixed(2).replace('.', ',')} s</span></div>`).join('')}`);
  await q.waitForTimeout(150); await q.screenshot({ path: em(`${id}-poses.png`), fullPage: true }); tudo.push(...erros); await b.close();
  const t = await abrir({ hash: id }); await t.p.evaluate(() => { window.lab.manual = true; window.lab.reiniciar(); }); await andar(t.p, auge); await t.p.screenshot({ path: em(`${id}.png`) });
  if (id === 'batida' || id === 'parede') { await t.p.evaluate(() => { window.lab.palco.emPixel = true; window.lab.palco.desenhar(1); }); await t.p.screenshot({ path: em(`${id}-pixel.png`) }); }
  tudo.push(...t.erros); await t.b.close();
}
for (let i = 0; i < TIRAS.length; i += 4) await Promise.all(TIRAS.slice(i, i + 4).map(cena));
console.log(tudo.length ? tudo : 'capturas prontas, sem erros');
