// Fotos do quarteirão no Edge. Uso: node testes/foto-bairro.mjs "<endereço>" <arquivo> <segundos> [x z altura] [largura altura]
import { fileURLToPath } from 'node:url';
import { abrirBoteco, cameraSozinha } from './navegador/abrir.mjs';
const [endereco = '', nome = 'bairro', s = '6', x, z, perto, w = '1920', h = '1080'] = process.argv.slice(2);
const { b, pagina, erros } = await abrirBoteco(), p = await pagina(+w, +h, endereco);
await p.click('#iniciar'); await cameraSozinha(p, false); await p.evaluate(() => { window.boteco.partida.pausada = true; });
await p.evaluate(({ s, x, z, perto }) => {
  const g = window.boteco; for (let i = 0; i < s * 60; i++) g.partida.passo();
  for (let i = 0; i < 40; i++) g.palco.atualizar(g.mundo, 1, 1 / 60);
  if (x !== undefined) { const c = g.palco.camera; c.seguir(+x, +z); c.zoomDes = c.altura / +perto; }
}, { s: +s, x, z, perto });
await p.waitForTimeout(900);
const caminho = fileURLToPath(new URL(`../resultados/${nome}.png`, import.meta.url)); await p.screenshot({ path: caminho });
console.log(caminho, await p.evaluate(() => ({ t: window.boteco.mundo.t, info: window.boteco.palco.render.info.render })), erros); await b.close();
