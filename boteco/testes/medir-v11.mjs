// Custo de um quadro, com o processador e a placa separados, comparando dois ou mais HTML no mesmo instante da rodada. As páginas ficam abertas juntas e se revezam em blocos curtos,
// então um programa pesado ao lado atrapalha todas por igual. Só uma trabalha de cada vez.
// Uso: node testes/medir-v11.mjs nome=caminho.html [nome=caminho.html ...] [--cenas=ladeira,ladeira-perto,patio,patio-perto] [--lento=1,4] [--blocos=10] [--grava=arquivo] [--real]
// --lento atrasa o processador do navegador tantas vezes. --real mede os quadros exibidos com o jogo andando sozinho, e mostra em que nível o ajuste automático terminou.
// Dois jeitos de medir o mesmo arquivo de outra forma, pelo nome: "refeita=arquivo.html" refaz a sombra inteira a cada quadro; "nivel1=", "nivel2=" e "nivel3=" prendem o desenho naquele nível de alívio, e "nivel0=" no visual completo.
import { appendFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { NAVEGADOR } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';

const args = process.argv.slice(2), valor = (n, p) => args.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=') ?? p;
const htmls = args.filter((a) => !a.startsWith('--')).map((a) => { const [nome, ...c] = a.split('='); return { nome, url: pathToFileURL(resolve(c.join('='))).href }; });
const PATIO = '#mapa=patio&rodada=8&moradores=1000&t=30', VILA = '#mapa=vila&rodada=1&t=45';
const CENAS = { ladeira: [ladeira(124, 66), 0], 'ladeira-perto': [ladeira(124, 66), 9], patio: [PATIO, 0], 'patio-perto': [PATIO, 9], vila: [VILA, 0], 'vila-perto': [VILA, 9] };
const cenas = valor('cenas', 'ladeira,patio,patio-perto').split(','), lentos = valor('lento', '1').split(',').map(Number), blocos = +valor('blocos', 10), real = args.includes('--real');
const pasta = fileURLToPath(new URL('../medicoes/v11/dados/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const mediana = (v) => { const o = v.filter((x) => x !== null).sort((a, b) => a - b); return o.length ? o[Math.floor(o.length / 2)] : null; };

async function abrir(b, { nome, url }, cena, lento) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), [endereco, metros] = CENAS[cena];
  await p.addInitScript(() => { let s = 1; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; });
  await p.goto(url + endereco); await p.waitForFunction(() => window.boteco); await p.waitForTimeout(300); await p.click('#iniciar');
  await p.waitForFunction(() => window.boteco && !window.boteco.partida.procurando && window.boteco.mundo.t > 20 && (window.boteco.partida.pausada = true), null, { timeout: 180000, polling: 1 });
  await p.evaluate((metros) => {
    const g = window.boteco, m = g.mundo, c = g.palco.camera, a = document.getElementById('camera-auto'); if (a.getAttribute('aria-pressed') === 'true') a.click();
    const b = m.pessoas.filter((q) => ['perseguindo', 'preparando', 'golpeando', 'rondando', 'discutindo'].includes(q.estado)), n = b.length || 1;
    c.enquadrar(); if (metros) c.focar(b.reduce((s, q) => s + q.x, 0) / n, b.reduce((s, q) => s + q.z, 0) / n, metros);
  }, metros);
  await p.evaluate((nome) => {
    const { palco, folego } = window.boteco, nivel = /^nivel(\d)$/.exec(nome)?.[1]; if (nome === 'refeita') palco.sombra.guardar = false;
    if (nivel) { folego.quadro = () => false; folego.nivel = +nivel; palco.aliviar(+nivel); }
  }, nome);
  if (lento > 1) { const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento }); }
  if (!real) await p.evaluate(async () => { window.requestAnimationFrame = () => 0; await new Promise((ok) => setTimeout(ok, 120)); window.boteco.partida.pausada = false; const ate = Math.ceil(window.boteco.mundo.t) * 60 + 60; while (window.boteco.mundo.tick < ate) window.boteco.avancar(1 / 60); });
  else await p.evaluate(() => { window.boteco.partida.pausada = false; });
  return p;
}

/** Um bloco de quadros, um passo por quadro. O tempo da placa é só o do desenho: a consulta abre e fecha em volta dele. */
const medir = (p, porBloco = 24) => p.evaluate(async (porBloco) => {
  const { partida, palco } = window.boteco, gl = palco.render.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), px = new Uint8Array(4), DT = 1 / 60, espera = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let i = 0; i < 4; i++) { partida.passo(); palco.atualizar(partida.mundo, 1, DT); palco.desenhar(DT); } espera();
  let sim = 0, atualizar = 0, desenhar = 0, pior = 0; const qs = [], t0 = performance.now();
  for (let i = 0; i < porBloco; i++) {
    const a = performance.now(); partida.passo(); const c = performance.now(); palco.atualizar(partida.mundo, 1, DT); const d = performance.now(), q = ext && gl.createQuery(); if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    palco.desenhar(DT); if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); qs.push(q); } gl.flush(); const e = performance.now(); sim += c - a; atualizar += d - c; desenhar += e - d; pior = Math.max(pior, e - c);
  }
  espera(); const completo = performance.now() - t0; await new Promise((ok) => setTimeout(ok, 10));
  const disjunta = ext && gl.getParameter(ext.GPU_DISJOINT_EXT), v = qs.map((q) => { const n = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); return n; }).sort((a, b) => a - b);
  return { sim: sim / porBloco, atualizar: atualizar / porBloco, desenhar: desenhar / porBloco, pior, placa: v.length && !disjunta ? v[v.length >> 1] : null, completo: completo / porBloco, ass: partida.mundo.assinatura() };
}, porBloco);

const quadros = (p, s = 8) => p.evaluate(async (s) => {
  const v = [], g = window.boteco, d = g.palco.desenhar.bind(g.palco); let antes = 0; const t0 = performance.now();
  g.palco.desenhar = (dt) => { d(dt); const t = performance.now(); if (antes) v.push(t - antes); antes = t; };
  await new Promise((ok) => setTimeout(ok, s * 1000)); const total = performance.now() - t0, o = [...v].sort((a, b) => a - b), n = (k) => +o[Math.min(o.length - 1, Math.floor(o.length * k))].toFixed(1);
  return { fps: +((v.length + 1) / total * 1000).toFixed(1), mediana: n(0.5), p95: n(0.95), p99: n(0.99), pior: n(1), nivel: g.folego?.nivel ?? 0 };
}, s);

const b = await chromium.launch(NAVEGADOR), hora = () => new Date().toTimeString().slice(0, 5), arquivo = valor('grava', 'medidas');
for (const lento of lentos) for (const cena of cenas) {
  const paginas = await Promise.all(htmls.map((h) => abrir(b, h, cena, lento))), soma = htmls.map(() => []), ordem = htmls.map((_, i) => i);
  for (let v = 0; v < (real ? 2 : blocos + 1); v++) for (const i of v % 2 ? ordem.toReversed() : ordem) { const r = await (real ? quadros(paginas[i], +valor('segundos', 6)) : medir(paginas[i])); if (real || v) soma[i].push(r); }
  for (const p of paginas) await p.close();
  htmls.forEach((h, i) => {
    const m = (k) => mediana(soma[i].map((x) => x[k])), menor = (k) => Math.min(...soma[i].map((x) => x[k] ?? Infinity)); let linha;
    if (real) { linha = { hora: hora(), cena, lento, html: h.nome, fps: m('fps'), mediana: m('mediana'), p95: m('p95'), p99: m('p99'), pior: m('pior'), voltas: soma[i].map((x) => x.fps), nivel: soma[i].at(-1).nivel }; console.log(cena.padEnd(14), `lento ${lento}`, h.nome.padEnd(12), JSON.stringify(linha)); }
    else {
      linha = { hora: hora(), cena, lento, html: h.nome, ...Object.fromEntries(['sim', 'atualizar', 'desenhar', 'pior', 'placa', 'completo'].map((k) => [k, { mediana: m(k), menor: menor(k) }])), mesmaRodada: soma[i].at(-1).ass === soma[0].at(-1).ass };
      const f = (k) => `${linha[k].mediana?.toFixed(2).padStart(6) ?? '-'} (${linha[k].menor.toFixed(2)})`; console.log(cena.padEnd(14), `x${lento}`, h.nome.padEnd(10), `sim ${f('sim')}  arrumar ${f('atualizar')}  enviar ${f('desenhar')}  placa ${f('placa')}  completo ${f('completo')}  pior ${f('pior')}${linha.mesmaRodada ? '' : '  RODADA DIFERENTE'}`);
    }
    appendFileSync(`${pasta}${arquivo}.jsonl`, JSON.stringify(linha) + '\n');
  });
}
await b.close();
