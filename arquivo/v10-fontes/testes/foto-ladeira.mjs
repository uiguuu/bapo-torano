// Fotografa um instante do jogo. Uso: node testes/foto-ladeira.mjs <saida.png> <#endereço> <x,z> <metros de altura, 0 = vista geral> [original|fino|medio|grosso] [largura altura]
import { abrirBoteco, cameraSozinha, chegou, soCena, vestir } from './navegador/abrir.mjs';
const [saida, endereco, onde = '0,0', metros = '0', estilo = 'original', w = '1600', h = '900'] = process.argv.slice(2), { b, pagina, erros } = await abrirBoteco(), p = await pagina(+w, +h, endereco);
await p.click('#iniciar'); await chegou(p); await cameraSozinha(p, false); await vestir(p, estilo); await soCena(p); await p.evaluate(() => { window.boteco.partida.pausada = true; });
await p.evaluate(([onde, metros]) => { const g = window.boteco, c = g.palco.camera, [x, z] = onde.split(',').map(Number); c.enquadrar(); if (metros) c.focar(x, z, metros); }, [onde, +metros]);
await p.waitForTimeout(1800); await p.screenshot({ path: saida }); console.log(saida, erros.join(' | ') || 'sem erros'); await b.close();
