// Mede quanto do espaço do navegador a biblioteca ocupa no ../arquivo/ferramentas/editor/Editor.html e se "Guardar" ainda cabe. Uso: node testes/espaco.mjs
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const ler = async (n) => JSON.parse(await readFile(new URL(`../${n}.json`, import.meta.url), 'utf8')).modulos, L = await ler('Modulos'), E = await ler('Elementos'), b = await chromium.launch({ channel: 'msedge', headless: true });
await Promise.all([['tudo', [...L, ...E]], ['só os 30 lugares', L], ['só os avulsos', E], ['Comida', L.filter((m) => m.categoria === 'Comida')]].map(async ([nome, modulos]) => {
  const p = await (await b.newContext()).newPage(); await p.goto(new URL('../../arquivo/ferramentas/editor/Editor.html', import.meta.url).href); await p.waitForFunction(() => window.editorDeMapas); await p.setInputFiles('#seletor-de-arquivo', { name: 'm.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ formato: 'bapo-modulos-1', modulos })) }); await p.waitForFunction((n) => window.editorDeMapas.loja.mapa.modulos.length >= n, modulos.length); await p.waitForTimeout(1500);
  const uso = () => p.evaluate(() => Math.round(Object.values({ ...localStorage }).reduce((n, v) => n + v.length, 0) / 1000)), antes = await uso(); await p.getByRole('button', { name: 'Guardar', exact: true }).click(); await p.waitForTimeout(600); const dialogo = (await p.locator('dialog[open]').count()) ? (await p.locator('dialog[open]').innerText()).replace(/\s+/g, ' ').slice(0, 160) : '';
  console.log(`${nome}: rascunho ${antes} mil · depois de Guardar ${await uso()} mil · recado: ${(await p.textContent('#recados')).trim().slice(0, 200)} ${dialogo}`);
})); await b.close();
