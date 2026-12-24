// Desenha os mesmos instantes em dois HTML, com o relógio e o acaso controlados, e conta os pixels diferentes. Guarda antes, depois e a diferença em resultados/v11/iguais/.
// Uso: node testes/iguais.mjs antes.html depois.html [só=nome,nome]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { fazer, LENTO, NAVEGADOR, recadoDoProcessador } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';
const pasta = fileURLToPath(new URL('../resultados/v11/iguais/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const [antes, depois, so] = process.argv.slice(2), quais = so?.split('=')[1]?.split(',');
/** nome: endereço, centro x e z, metros de altura (0 é o mapa inteiro) e quantos passos andar antes da foto. */
const VILA = '#mapa=vila&rodada=1&t=45', CENAS = {
  'briga-perto': [ladeira(124, 66), -2, 6, 9, 30], 'briga-geral': [ladeira(124, 66), 0, 0, 0, 30], incendio: [ladeira(3, 38, '&demonstracao=incendio'), 0, 8, 14, 60], escada: [ladeira(5, 44, '&demonstracao=escada'), 0, 8, 12, 20],
  quarteirao: ['#mapa=quarteirao&rodada=1&moradores=120&preparo=0.25&perigos=1&transito=1&t=50', 0, 0, 0, 30], boteco: ['#mapa=boteco&rodada=8&t=40', 0, 0, 0, 30], patio: ['#mapa=patio&rodada=8&moradores=1000&t=30', 0, 0, 0, 30], 'patio-perto': ['#mapa=patio&rodada=8&moradores=1000&t=30', 0, 0, 9, 30],
  'briga-media': [ladeira(124, 66), -2, 6, 18, 30], 'vila-geral': [VILA, 0, 0, 0, 30], 'vila-media': [VILA, 3, 12, 24, 30], 'vila-perto': [VILA, 3, 12, 9, 30],
};
const b = await chromium.launch(NAVEGADOR), erros = [];
async function fotografar(html, [endereco, x, z, metros, passos]) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.setDefaultTimeout(30000 * LENTO); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !recadoDoProcessador(m.text()) && erros.push(m.text())); p.on('pageerror', (e) => erros.push(e.message));
  await p.addInitScript(() => {
    let s = 1, t = 1000; const fila = []; window.semear = () => { s = 12345; }; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    window.requestAnimationFrame = (f) => fila.push(f); window.quadro = () => { window.semear(); t += 1000 / 60; for (const f of fila.splice(0)) f(t); };
  });
  await p.goto(pathToFileURL(resolve(html)).href + endereco); await p.waitForFunction(() => { window.quadro(); return window.boteco; }, null, { polling: 30 }); await p.evaluate(async () => { for (let i = 0; i < 60 && window.boteco.pronto === false; i++) { window.quadro(); await new Promise((ok) => setTimeout(ok, 20)); } }); await p.click('#iniciar');
  await p.waitForFunction(() => { window.quadro(); return window.boteco.mundo.t > 5 && !window.boteco.partida.procurando; }, null, { polling: 5, timeout: 120000 * LENTO });
  const r = await p.evaluate(([x, z, metros, passos]) => {
    const g = window.boteco, c = g.palco.camera, a = document.getElementById('camera-auto'); if (a.getAttribute('aria-pressed') === 'true') a.click();
    c.enquadrar(); if (metros) c.focar(x, z, metros); c.quadro(30, { x: 0, y: 0 }); g.palco.poucosQuadros = false; const ate = Math.round(g.mundo.t * 60 - 1e-6) + passos; window.semear();
    while (g.mundo.tick < ate) { g.partida.passo(); g.palco.atualizar(g.mundo, 1, 1 / 60); }
    g.palco.desenhar(1 / 60); return { url: g.palco.render.domElement.toDataURL(), tick: g.mundo.tick, ass: g.mundo.assinatura() };
  }, [x, z, metros, passos]);
  await p.close(); return r;
}
const comparador = await b.newPage();
const comparar = (a, d) => comparador.evaluate(async ([a, d]) => {
  const ler = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const k = c.getContext('2d'); k.drawImage(i, 0, 0); return k.getImageData(0, 0, c.width, c.height); };
  const A = await ler(a), D = await ler(d), c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const k = c.getContext('2d'), o = k.createImageData(A.width, A.height); let mudou = 0, muito = 0;
  for (let i = 0; i < A.data.length; i += 4) { const x = Math.max(Math.abs(A.data[i] - D.data[i]), Math.abs(A.data[i + 1] - D.data[i + 1]), Math.abs(A.data[i + 2] - D.data[i + 2])); if (x) mudou++; if (x > 40) muito++; o.data.set(x ? [255, x > 40 ? 0 : 160, 0, 255] : [D.data[i] >> 2, D.data[i + 1] >> 2, D.data[i + 2] >> 2, 255], i); }
  k.putImageData(o, 0, 0); return { mudou: (mudou / (A.data.length / 4)) * 100, muito: (muito / (A.data.length / 4)) * 100, url: c.toDataURL() };
}, [a, d]);
const gravar = (n, u) => writeFileSync(`${pasta}${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
await fazer(Object.entries(CENAS).filter(([n]) => !quais || quais.includes(n)), async ([n, c]) => {
  const [a, d] = [await fotografar(antes, c), await fotografar(depois, c)], r = await comparar(a.url, d.url); gravar(`${n}-antes`, a.url); gravar(`${n}-depois`, d.url); gravar(`${n}-diferenca`, r.url);
  console.log(n.padEnd(14), `${r.mudou.toFixed(3)}% dos pixels mudaram, ${r.muito.toFixed(3)}% mudaram bastante`, a.ass === d.ass ? '' : 'RODADA DIFERENTE');
});
await b.close(); if (erros.length) { console.log([...new Set(erros)]); process.exitCode = 1; }
