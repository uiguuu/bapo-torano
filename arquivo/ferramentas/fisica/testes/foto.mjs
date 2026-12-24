// Uso: node testes/foto.mjs cena passo1,passo2,... [ajuste=valor ...] [zoom=1.5] [pixel=1] [tela=1]. Junta as poses numa tira em saidas/.
import { mkdirSync } from 'node:fs';
import { abrir } from './abrir.mjs';
const [cena, passos, ...pares] = process.argv.slice(2), o = Object.fromEntries(pares.map((p) => { const [k, v] = p.split('='); return [k, Number(v)]; }));
const { b, p, erros } = await abrir({ hash: cena, largura: o.tela ? 1600 : 900, altura: o.tela ? 900 : 620 });
mkdirSync(new URL('../saidas/', import.meta.url), { recursive: true });
await p.evaluate(({ o, tela }) => { const l = window.lab; l.manual = true; for (const [k, v] of Object.entries(o)) if (l.valores.get(l.cena.id)[k] !== undefined) l.valores.get(l.cena.id)[k] = v; l.reabrir?.(); l.montar(); if (o.pixel) l.palco.emPixel = true; if (o.zoom) l.palco.camera.aproximar(o.zoom); if (!tela) { for (const s of ['#cenas', '#ajustes', '#barra']) document.querySelector(s).style.display = 'none'; l.palco.camera.margem = { e: 0, d: 0, b: 0 }; } }, { o, tela: !!o.tela });
const nome = o.n ? `${cena}${o.n}` : cena, quadros = []; let feito = 0;
for (const n of passos.split(',').map(Number)) {
  await p.evaluate(({ n, feito }) => { const l = window.lab; for (let i = feito; i < n; i++) { if (i === 30) l.disparar(); l.dar(1); l.palco.atualizar(l.sessao.mundo, 1, 1 / 60); } l.palco.desenhar(1); l.palco.desenhar(1); }, { n, feito }); feito = n;
  const f = `saidas/${nome}-${n}.png`; await p.screenshot({ path: f }); quadros.push(f);
}
if (quadros.length > 1) {
  const q = await b.newPage({ viewport: { width: 1500, height: 100 } }), { readFileSync } = await import('node:fs');
  await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${Math.min(3, quadros.length)},1fr);gap:4px;background:#111">${quadros.map((f) => `<img style="width:100%" src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);
  await q.waitForTimeout(150); await q.screenshot({ path: `saidas/${nome}.png`, fullPage: true });
}
console.log(erros.length ? erros.slice(0, 5) : 'sem erros'); await b.close();
