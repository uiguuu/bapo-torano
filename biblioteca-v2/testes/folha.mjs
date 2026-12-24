// Folhas de contato para conferir muita coisa de uma vez: avulsos novos e os 30 lugares vistos por trás. Uso: node testes/folha.mjs
import { fileURLToPath } from 'node:url';
import { abrir, quadro } from './abrir.mjs';
const { b, p, erros } = await abrir(), foto = (n) => fileURLToPath(new URL(`../capturas/${n}.png`, import.meta.url));
const montar = async (imgs, colunas, w, nome) => { const q = await b.newPage({ viewport: { width: colunas * (w + 8) + 8, height: 600 } }); await q.setContent(`<body style="margin:4px;background:#17595f;display:grid;grid-template-columns:repeat(${colunas},${w}px);gap:8px;font:14px sans-serif;color:#fff">${imgs.map(([n, s]) => `<figure style="margin:0;text-align:center"><img src="${s}" style="width:100%;display:block">${n}</figure>`).join('')}`); await q.waitForFunction(() => [...document.images].every((i) => i.complete)); await q.screenshot({ path: foto(nome), fullPage: true }); await q.close(); };
await p.click('#aba-pecas'); await montar(await p.locator('#cartoes button').evaluateAll((l) => l.slice(56).map((x) => [x.textContent, x.querySelector('img').src])), 14, 130, '38-avulsos-novos');
await p.click('#aba-lugares'); await p.click('#girar-d'); await p.click('#girar-d'); await p.waitForTimeout(1000); const costas = [];
for (const id of await p.evaluate(() => window.catalogo.LUGARES.slice(10).map((m) => m.id))) { await p.evaluate((id) => window.catalogo.escolher(window.catalogo.LUGARES.find((m) => m.id === id)), id); await quadro(p); costas.push([id, await p.evaluate(() => { window.catalogo.visor.desenhar(); return document.getElementById('tela').toDataURL('image/jpeg', 0.85); })]); }
await montar(costas, 4, 480, '39-vistos-por-tras'); console.log(erros.length ? erros : 'sem erros'); await b.close();
