// Onde o processador gasta o tempo de um quadro. Uso: node testes/perfil.mjs caminho.html [endereço] [metros] [quadros]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { NAVEGADOR } from './navegador/abrir.mjs';
const [html, endereco = '#mapa=patio&rodada=8&moradores=1000&t=30', metros = '0', quadros = '200'] = process.argv.slice(2), b = await chromium.launch(NAVEGADOR), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(resolve(html)).href + endereco); await p.waitForFunction(() => window.boteco); await p.waitForTimeout(300); await p.click('#iniciar'); await p.waitForFunction(() => window.boteco.mundo.t > 20 && !window.boteco.partida.procurando, null, { timeout: 90000 });
await p.evaluate(async () => { window.requestAnimationFrame = () => 0; await new Promise((ok) => setTimeout(ok, 100)); });
const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start');
await p.evaluate(async ([n, metros]) => { const g = window.boteco; g.palco.camera.enquadrar(); if (metros) g.palco.camera.focar(0, 0, metros); for (let i = 0; i < n; i++) { g.partida.passo(); g.palco.atualizar(g.mundo, 1, 1 / 60); g.palco.desenhar(1 / 60); if (i % 20 === 0) await new Promise((ok) => setTimeout(ok)); } }, [+quadros, +metros]);
const { profile } = await c.send('Profiler.stop'); await b.close();
const conta = new Map(profile.nodes.map((n) => [n.id, 0])); profile.samples.forEach((s, i) => conta.set(s, conta.get(s) + (profile.timeDeltas[i] ?? 0)));
const soma = new Map(); for (const n of profile.nodes) { const f = n.callFrame, k = `${f.functionName || '(anônima)'} ${f.lineNumber}:${f.columnNumber}`; soma.set(k, (soma.get(k) ?? 0) + conta.get(n.id)); }
for (const [k, v] of [...soma].sort((a, b) => b[1] - a[1]).slice(0, 28)) console.log((v / 1000 / +quadros).toFixed(3).padStart(8), 'ms', k);
