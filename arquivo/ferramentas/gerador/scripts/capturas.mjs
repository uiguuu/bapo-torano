// Refaz as imagens de capturas/ a partir do Gerador.html final e do Editor.html, que só é lido.
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { GERADOR, navegador, RAIZ } from '../testes/abrir.mjs';
const { b, pagina } = await navegador(), indice = JSON.parse(readFileSync(`${RAIZ}exemplos/indice.json`, 'utf8')), foto = (p, n) => p.screenshot({ path: `${RAIZ}capturas/${n}.png` });
const url = (k) => `${GERADOR}#${indice[k].codigo}`, tela = { w: 1600, h: 950 };
await Promise.all([
  ...indice.map(async (x, k) => { const p = await pagina(url(k), tela); await foto(p, `0${k + 1}-${x.arquivo.replace(/^\d-|\.mapa\.json$/g, '')}`); await p.close(); }),
]);
await Promise.all([
  (async () => { const p = await pagina(url(2), tela); await p.click('[data-vista=maquete]'); await p.waitForTimeout(1800); await foto(p, '10-3d-casas-abertas'); await p.click('[data-modo=fechadas]'); await p.waitForTimeout(900); await foto(p, '11-3d-casas-fechadas'); await p.close(); })(),
  (async () => { const p = await pagina(url(4), tela); await p.click('[data-vista=maquete]'); await p.waitForTimeout(1500); await p.evaluate(() => { const g = window.gerador, i = g.bairro.lotes.findIndex((l) => l.tipo === 'igreja'); g.maquete.irAte(g.bairro, i); }); await p.waitForTimeout(700); await foto(p, '12-3d-de-perto'); await p.click('[data-vista=planta]'); await p.click('[data-camada=pessoas]'); await p.click('[data-camada=caminhos]'); await p.waitForTimeout(500); await foto(p, '13-caminhos-de-exemplo'); await p.close(); })(),
  (async () => { const p = await pagina(url(1), tela); await p.locator('input[value=matriz]').check({ force: true }); await p.fill('#campo-largura', '60'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await foto(p, '14-pedido-que-nao-cabe'); await p.close(); })(),
  (async () => { const p = await pagina(url(1), { w: 390, h: 844, opcoes: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }); await foto(p, '15-celular'); await p.close(); })(),
  (async () => { const arq = `${RAIZ}../editor/Editor.html`; if (!existsSync(arq)) return; const e = await pagina(pathToFileURL(arq).href, { ...tela, pronto: 'editorDeMapas' }); await e.setInputFiles('#seletor-de-arquivo', `${RAIZ}exemplos/${indice[4].arquivo}`); await e.waitForTimeout(2000); await foto(e, '16-aberto-no-editor-v1'); await e.close(); })(),
]);
await b.close(); console.log('capturas prontas');
