// Mede o laboratório rodando em tempo real no Edge, com e sem a CPU freada 4 vezes. Rode sozinho. Leva perto de um minuto.
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { abrir } from './abrir.mjs';
const CENAS = [['escadaria', 0], ['pilhas', 0], ['prateleiras', 0], ['vidraca', 0], ['parede', 0], ['batida', 0], ['incendio', 440]], n = (x) => x.toFixed(1).replace('.', ',');
const uso = () => { const s = cpus().map((c) => c.times), t = s.reduce((a, x) => a + x.user + x.nice + x.sys + x.idle + x.irq, 0), i = s.reduce((a, x) => a + x.idle, 0); return { t, i }; };
const a0 = uso(); await new Promise((r) => setTimeout(r, 1500)); const a1 = uso(), carga = Math.round(100 * (1 - (a1.i - a0.i) / (a1.t - a0.t)));
const t0 = Date.now(), { b, p, erros } = await abrir({ hash: 'pilhas', largura: 1600, altura: 900 }), abertura = Date.now() - t0;
const placa = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); }), cdp = await p.context().newCDPSession(p), linhas = [];
const rodar = (id, pular, pixel = false) => p.evaluate(async ({ id, pular, pixel }) => {
  const l = window.lab; l.palco.emPixel = pixel; l.abrir(id); await new Promise((r) => setTimeout(r, 250)); l.disparar(); if (pular) { l.manual = true; for (let i = 0; i < pular; i++) l.sessao.avancar(); l.manual = false; }
  const passos = [], quadros = [], desenho = [], de = l.sessao.mundo.passo, d = l.dar.bind(l), pt = l.pintar.bind(l); let corpos = 0;
  l.dar = (k) => { for (let i = 0; i < k; i++) { const t = performance.now(); d(1); passos.push(performance.now() - t); } corpos = Math.max(corpos, l.sessao.mundo.soltos); }; l.pintar = (x, y) => { const t = performance.now(); pt(x, y); desenho.push(performance.now() - t); };
  const ini = performance.now(); await new Promise((fim) => { let antes = 0; const q = (t) => { if (antes) quadros.push(t - antes); antes = t; if (performance.now() - ini < 3200) requestAnimationFrame(q); else fim(); }; requestAnimationFrame(q); }); const seg = (performance.now() - ini) / 1000; delete l.dar; delete l.pintar;
  const r = (v) => { const o = [...v].sort((a, b) => a - b); return { medio: v.reduce((a, b) => a + b, 0) / v.length, p95: o[Math.floor(o.length * 0.95)], pior: o[o.length - 1] }; };
  return { id: id + (pixel ? ' (pixel art)' : ''), corpos, fps: quadros.length / seg, tempoReal: (l.sessao.mundo.passo - de) / (seg * 60), passo: r(passos), desenho: r(desenho), quadro: r(quadros), chamadas: l.palco.render.info.render.calls };
}, { id, pular, pixel });
for (const freio of [1, 4]) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: freio });
  for (const [id, pular] of CENAS) linhas.push({ freio, ...(await rodar(id, pular)) });
  linhas.push({ freio, ...(await rodar('parede', 0, true)) });
}
const memoria = await p.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)); await b.close();
const maquina = `${cpus()[0].model.trim()}; ${placa}; Edge sem janela, 1600×900`, texto = [maquina, `Outros programas usavam ${carga}% da CPU antes de começar. Abrir o arquivo até a primeira cena: ${abertura} ms, já com o navegador. Memória do JavaScript: ${memoria} MB.`, ''];
for (const f of [1, 4]) { texto.push(f === 1 ? 'CPU normal' : 'CPU freada 4 vezes'); for (const x of linhas.filter((y) => y.freio === f)) texto.push(`${x.id.padEnd(20)} ${n(x.fps).padStart(5)} fps  tempo real ${String(Math.round(x.tempoReal * 100)).padStart(3)}%  passo ${n(x.passo.medio)} / ${n(x.passo.p95)} / ${n(x.passo.pior)} ms  desenho ${n(x.desenho.medio)} / ${n(x.desenho.p95)} / ${n(x.desenho.pior)} ms  corpos ${x.corpos}  chamadas ${x.chamadas}`); texto.push(''); }
if (erros.length) texto.push(`Avisos do console: ${[...new Set(erros)].slice(0, 3).join(' | ')}`);
mkdirSync(new URL('../medicoes/', import.meta.url), { recursive: true }); writeFileSync(new URL('../medicoes/navegador.json', import.meta.url), JSON.stringify({ maquina, carga, abertura, memoria, linhas }, null, 1)); writeFileSync(new URL('../medicoes/navegador.txt', import.meta.url), texto.join('\n')); console.log(texto.join('\n'));
