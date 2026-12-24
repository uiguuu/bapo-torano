// Fotografa o catálogo final. Uso: node testes/capturas.mjs [ids...]; sem ids, tira todas.
import { abrir, quadro } from './abrir.mjs';
const ids = process.argv.slice(2), { b, p, erros } = await abrir(), pasta = new URL('../capturas/', import.meta.url), foto = (n) => p.screenshot({ path: decodeURIComponent(new URL(`${n}.png`, pasta).pathname.slice(1)) });
const lugares = await p.evaluate(() => window.catalogo.LUGARES.map((m) => m.id));
const camada = (id, sim) => p.setChecked(`#camada-${id}`, sim);
for (const id of ids.length ? ids : lugares) { await p.evaluate((id) => window.catalogo.escolher(window.catalogo.LUGARES.find((m) => m.id === id)), id); await quadro(p); await foto(`${String(lugares.indexOf(id) + 1).padStart(2, '0')}-${id}`); }
if (process.env.SO) { console.log(erros.length ? erros : 'sem erros'); await b.close(); process.exit(0); }
if (!ids.length) {
  await p.evaluate(() => window.catalogo.escolher(window.catalogo.LUGARES[4])); await camada('moradores', false); await camada('colisores', true); await quadro(p); await foto('31-colisores'); await camada('colisores', false);
  await camada('pontos', true); await camada('livre', true); await quadro(p); await foto('32-rotina-e-area-livre'); await camada('pontos', false); await camada('livre', false); await camada('moradores', true);
  await p.click('#girar-d'); await p.click('#girar-d'); await p.waitForTimeout(1200); await foto('33-visto-por-tras'); await p.click('#jogo'); await p.waitForTimeout(1200);
  await p.click('#aba-pecas'); await p.evaluate(() => window.catalogo.escolher(window.catalogo.PECAS.find((m) => m.id === 'peca-taxi'))); await quadro(p); await foto('34-pecas-avulsas');
  await p.click('#aba-lugares'); await p.setViewportSize({ width: 390, height: 844 }); await p.reload(); await p.waitForFunction(() => window.catalogo?.atual); await p.waitForTimeout(400); await quadro(p); await foto('35-celular');
}
console.log(erros.length ? erros : 'sem erros no console'); await b.close();
