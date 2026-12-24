// Tira de quadros seguidos de uma briga, para conferir a leitura com 12 poses por segundo. Uso: node testes/tira-briga.mjs [html] [semente] [segundo] [quadros] [tipo do acontecimento] [endereço extra]
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { NAVEGADOR } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';
const [html = '../Ladeira-v11.html', semente = '124', inicio = '50', quantos = '20', tipo = 'golpe', extra = ''] = process.argv.slice(2), pasta = fileURLToPath(new URL('../resultados/v11/tiras/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const b = await chromium.launch(NAVEGADOR), p = await b.newPage({ viewport: { width: 960, height: 720 } });
await p.goto(pathToFileURL(resolve(html)).href + ladeira(semente, inicio, extra)); await p.waitForFunction(() => window.boteco); await p.waitForTimeout(500); await p.click('#iniciar'); await p.waitForFunction(() => window.boteco.mundo.t > 5 && !window.boteco.partida.procurando, null, { timeout: 60000 });
const url = await p.evaluate(async ([quantos, tipo]) => {
  window.requestAnimationFrame = () => 0; await new Promise((ok) => setTimeout(ok, 100));
  const g = window.boteco, a = document.getElementById('camera-auto'); if (a.getAttribute('aria-pressed') === 'true') a.click();
  const s = g.mundo.semente, base = g.mundo.tick; let onde = null; const receber = g.palco.receber.bind(g.palco); g.palco.receber = (e, m) => { if (e.tipo === tipo && !onde && m.tick > base + 40) onde = { x: e.x, z: e.z, tick: m.tick }; receber(e, m); };
  for (let i = 0; i < 2400 && !onde; i++) g.partida.passo(); if (!onde) return null; const c = g.palco.camera;
  g.partida.irPara(onde.tick - 24); while (g.partida.procurando) g.partida.procurar(); c.enquadrar(); c.focar(onde.x, onde.z, 4.6); c.quadro(30, { x: 0, y: 0 });
  const cv = document.createElement('canvas'), colunas = 8, W = 300, H = 240; cv.width = colunas * W; cv.height = Math.ceil(quantos / colunas) * H; const k = cv.getContext('2d'); k.fillStyle = '#fff'; k.font = '18px sans-serif';
  for (let i = 0; i < quantos; i++) { g.partida.passo(); g.palco.atualizar(g.mundo, 1, 1 / 60); g.partida.passo(); g.palco.atualizar(g.mundo, 1, 1 / 60); g.palco.desenhar(1 / 60); const x = (i % colunas) * W, y = Math.floor(i / colunas) * H; k.drawImage(g.palco.render.domElement, 180, 120, 600, 480, x, y, W - 2, H - 2); k.fillText(`${g.mundo.tick - onde.tick}`, x + 8, y + 20); }
  return cv.toDataURL();
}, [+quantos, tipo]);
if (url) { const f = `${pasta}${tipo}-${semente}.png`; writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f); } else console.log(`nenhum ${tipo} depois de ${inicio} s`); await b.close();
