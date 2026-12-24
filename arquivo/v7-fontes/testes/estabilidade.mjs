// Troca de rodada e de lugar muitas vezes no HTML final e confere se a memória da placa e do JavaScript volta ao ponto de partida. Uso: node testes/estabilidade.mjs [voltas]
import assert from 'node:assert/strict';
import { abrirBoteco } from './navegador/abrir.mjs';

const voltas = Number(process.argv[2] ?? 12), { b, pagina, erros, rede } = await abrirBoteco(), p = await pagina(1280, 720, '#mapa=quarteirao&rodada=1&moradores=120&preparo=0.25&perigos=1&transito=1');
await p.click('#iniciar'); const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable');
const medir = async () => { await p.waitForTimeout(150); await cdp.send('HeapProfiler.collectGarbage'); const { usedSize } = await cdp.send('Runtime.getHeapUsage'), g = await p.evaluate(() => { const i = window.boteco.palco.render.info; return { geometrias: i.memory.geometries, texturas: i.memory.textures, programas: i.programs.length }; }); return { ...g, mb: usedSize / 2 ** 20 }; };
/** Uma volta: quarteirão com briga e revisão, boteco, pátio, troca de modelo e de estilo. */
const volta = (n) => p.evaluate(async (n) => {
  const g = window.boteco, quadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), abrir = async (h, s) => { g.abrirCodigo('BAPO-6.0' + h); g.avancar(s); await quadro(); };
  await abrir(`#mapa=quarteirao&rodada=${n}&moradores=120&letalidade=1.5&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=1.8&perigos=1&transito=1`, 50); g.revisao.irPara(20); while (g.partida.procurando) await quadro();
  await abrir(`#mapa=ladeira&rodada=${n}&moradores=120&letalidade=1.2&preparo=0.25&contagio=1.6&teimosia=1.6&fragilidade=1.3&perigos=1&transito=1&tiroteio=1&briga=1&espalha=1&demonstracao=${['incendio', 'janela', 'cadeira', 'escada'][n % 4]}`, 40); g.revisao.irPara(30); while (g.partida.procurando) await quadro();
  await abrir(`#mapa=boteco&rodada=${n}`, 30); await abrir(`#mapa=patio&rodada=${n}&moradores=100`, 5); g.palco.trocarModelo('macio', g.mundo); await quadro(); g.palco.trocarModelo('facetado', g.mundo); for (const e of ['medio', 'fino', null, 'grosso', null]) { g.palco.grossura = e; await quadro(); } await abrir(`#mapa=quarteirao&rodada=1&moradores=120`, 1);
}, n);
await volta(1); await volta(2); const antes = await medir(); console.log('depois de aquecer', antes);
for (let i = 0; i < voltas; i++) await volta(i + 3); const depois = await medir(); console.log(`depois de ${voltas} voltas, ${voltas * 6} trocas`, depois);
assert.ok(depois.geometrias <= antes.geometrias + 2 && depois.texturas <= antes.texturas + 1 && depois.programas <= antes.programas + 1, 'a placa acumulou recursos'); assert.ok(depois.mb < antes.mb + 12, `memória cresceu ${(depois.mb - antes.mb).toFixed(1)} MB`);
assert.deepEqual(erros, []); assert.deepEqual(rede, []); console.log('ok   nada acumulou'); await b.close();
