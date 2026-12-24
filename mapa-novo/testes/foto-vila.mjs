// Fotografa a vila. Uso: node testes/foto-vila.mjs <pasta> <semente> <instante> <nome:x,z,altura>... (altura 0 = mapa inteiro). ESTILO=original|fino|medio|grosso
import { abrirBoteco, cameraSozinha, chegou, soCena, vestir } from './navegador/abrir.mjs';
process.env.HTML ??= 'mapa-novo/Mapa-novo.html';
const [pasta, semente, t, ...fotos] = process.argv.slice(2), { b, pagina, erros } = await abrirBoteco(), p = await pagina(1920, 1080, `#mapa=vila&rodada=${semente}${+t ? `&t=${t}` : ''}`);
await p.click('#iniciar'); await chegou(p); await cameraSozinha(p, false); await vestir(p, process.env.ESTILO ?? 'original'); await soCena(p); await p.evaluate(() => { window.boteco.partida.pausada = true; });
for (const f of fotos) { const [nome, onde] = f.split(':'), [x, z, h] = onde.split(',').map(Number); await p.evaluate(([x, z, h]) => { const c = window.boteco.palco.camera; c.enquadrar(); if (h) c.focar(x, z, h); }, [x, z, h]); await p.waitForTimeout(1500); await p.screenshot({ path: `${pasta}/${nome}.png` }); }
console.log(erros.slice(0, 5).join(' | ') || 'sem erros', await p.evaluate(() => { const i = window.boteco.palco.renderer?.info?.render; return i ? `${i.calls} desenhos ${i.triangles} triângulos` : ''; })); await b.close();
