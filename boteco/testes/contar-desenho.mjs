// O que um quadro manda para a placa, separado em sombra e cena: chamadas, triângulos e quantas vezes a sombra é refeita. Não mede tempo, então vale também sem placa de vídeo.
// Uso: node testes/contar-desenho.mjs nome=arquivo.html ... [--cenas=vila,vila-perto]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { LENTO, NAVEGADOR } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';

const args = process.argv.slice(2), so = args.find((a) => a.startsWith('--cenas='))?.split('=')[1].split(','), htmls = args.filter((a) => !a.startsWith('--')).map((a) => a.split('='));
const VILA = '#mapa=vila&rodada=1&t=45', LADEIRA = ladeira(124, 66), QUADROS = 60;
/** endereço, centro x e z, e quantos metros aparecem na vertical; 0 é o mapa inteiro. */
const CENAS = {
  ladeira: [LADEIRA, 0, 0, 0], 'ladeira-media': [LADEIRA, -2, 6, 14], 'ladeira-perto': [LADEIRA, -2, 6, 7],
  vila: [VILA, 0, 0, 0], 'vila-media': [VILA, 3, 12, 20], 'vila-perto': [VILA, 3, 12, 8], patio: ['#mapa=patio&rodada=8&moradores=1000&t=30', 0, 0, 0],
};
const b = await chromium.launch(NAVEGADOR);
for (const [cena, [endereco, x, z, metros]] of Object.entries(CENAS)) if (!so || so.includes(cena)) for (const [nome, html] of htmls) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.setDefaultTimeout(60000 * LENTO); await p.goto(pathToFileURL(resolve(html)).href + endereco); await p.waitForFunction(() => window.boteco);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.click('#iniciar');
  const r = await p.evaluate(([x, z, metros, quadros]) => {
    const g = window.boteco, { partida, palco } = g, c = palco.camera, i = palco.render.info, s = palco.render.shadowMap, a = document.getElementById('camera-auto'), soma = { sombra: [0, 0], tudo: [0, 0], pior: 0 };
    while (partida.procurando) partida.procurar(); if (a.getAttribute('aria-pressed') === 'true') a.click(); c.enquadrar(); if (metros) c.focar(x, z, metros); c.quadro(30, { x: 0, y: 0 });
    const quadro = () => { partida.passo(); palco.atualizar(partida.mundo, 1, 1 / 60); palco.desenhar(1 / 60); };
    for (let k = 0; k < 90; k++) { partida.passo(); palco.atualizar(partida.mundo, 1, 1 / 60); } for (let k = 0; k < 4; k++) quadro();
    i.autoReset = false; const antes = s.render, conta = palco.sombra?.refeitas ?? 0; s.render = (...v) => { const [t, n] = [i.render.triangles, i.render.calls]; antes.apply(s, v); const d = i.render.triangles - t; soma.sombra[0] += d; soma.sombra[1] += i.render.calls - n; soma.pior = Math.max(soma.pior, d); };
    for (let k = 0; k < quadros; k++) { i.reset(); quadro(); soma.tudo[0] += i.render.triangles; soma.tudo[1] += i.render.calls; }
    const m = (v) => Math.round(v / quadros); return { triangulos: m(soma.tudo[0]), chamadas: m(soma.tudo[1]), 'triângulos da sombra': m(soma.sombra[0]), 'chamadas da sombra': m(soma.sombra[1]), 'pior sombra': soma.pior, ...(palco.sombra && { 'sombra parada refeita': palco.sombra.refeitas - conta }), rodada: partida.mundo.assinatura() };
  }, [x, z, metros, QUADROS]);
  console.log(cena.padEnd(14), nome.padEnd(8), JSON.stringify(r)); await p.close();
}
await b.close();
