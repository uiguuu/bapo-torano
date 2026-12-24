// Onde o tempo de abertura é gasto, somando o que cada função chama. Uso: node testes/perfil-inicio.mjs arquivo.html (melhor sem minificar: npx vite build --minify false --outDir pasta)
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { NAVEGADOR } from './navegador/abrir.mjs';
const b = await chromium.launch(NAVEGADOR), url = pathToFileURL(resolve(process.argv[2])).href + '#semente=124'; let p;
for (const valendo of [false, true]) { // a primeira abertura só aquece o navegador
  p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const c = await p.context().newCDPSession(p);
  if (valendo) { await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start'); }
  await p.goto(url); await p.waitForFunction(() => window.boteco && window.boteco.pronto !== false); await p.waitForTimeout(700); if (!valendo) { await p.close(); continue; }
  const { profile } = await c.send('Profiler.stop'), nos = new Map(profile.nodes.map((n) => [n.id, n])), proprio = new Map(); profile.samples.forEach((s, i) => proprio.set(s, (proprio.get(s) ?? 0) + profile.timeDeltas[i] / 1000));
  const pai = new Map(); for (const n of profile.nodes) for (const f of n.children ?? []) pai.set(f, n.id);
  const nome = (n) => `${n.callFrame.functionName || '(anônima)'} ${n.callFrame.lineNumber}`, total = new Map(), so = new Map();
  for (const [id, t] of proprio) { const vistos = new Set(); so.set(nome(nos.get(id)), (so.get(nome(nos.get(id))) ?? 0) + t); for (let i = id; i; i = pai.get(i)) { const k = nome(nos.get(i)); if (!vistos.has(k)) { vistos.add(k); total.set(k, (total.get(k) ?? 0) + t); } } }
  const lista = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).forEach(([k, v]) => console.log(v.toFixed(0).padStart(7), 'ms', k));
  console.log('com o que chama:'); lista(total, 48); console.log('sozinha:'); lista(so, 16);
}
await b.close();
