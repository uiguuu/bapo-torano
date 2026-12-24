// Fotografa um instante do Ladeira-v7.html final. Uso: node testes/foto-ladeira.mjs <saida.png> <#endereço> <x,z> <metros de altura, 0 = vista geral> [original|fino|medio|grosso] [largura altura]
import { abrirBoteco } from './navegador/abrir.mjs';
const [saida, endereco, onde = '0,0', metros = '0', estilo = 'original', w = '1600', h = '900'] = process.argv.slice(2), { b, pagina, erros } = await abrirBoteco(), p = await pagina(+w, +h, endereco);
await p.click('#iniciar'); await p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 90000 }); await p.evaluate(() => { window.boteco.partida.pausada = true; });
await p.keyboard.press('h'); await p.evaluate(([onde, metros, estilo]) => { const g = window.boteco, c = g.palco.camera, [x, z] = onde.split(',').map(Number); c.enquadrar(); if (metros) c.focar(x, z, metros); const s = document.getElementById('estilo'); s.value = estilo; s.dispatchEvent(new Event('change')); }, [onde, +metros, estilo]);
await p.waitForTimeout(1800); await p.screenshot({ path: saida }); console.log(saida, erros.join(' | ') || 'sem erros'); await b.close();
