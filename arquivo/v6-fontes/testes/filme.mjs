// Sequência de quadros do jogo de verdade, com a câmera automática, como quem assiste. Uso: node testes/filme.mjs <saida.png> <#endereço> <início s> <intervalo s> <quadros> [x,z,metros] [estilo] [colunas]
import { abrirBoteco } from './navegador/abrir.mjs';
const [saida, endereco, ini, passo, quantos, onde = '', estilo = 'medio', colunas = '4'] = process.argv.slice(2), { b, pagina, erros } = await abrirBoteco(), p = await pagina(1280, 720, endereco);
await p.click('#iniciar');
await p.evaluate(({ ini, onde, estilo }) => {
  const g = window.boteco, c = g.palco.camera; g.partida.pausada = true; const s = document.getElementById('estilo'); s.value = estilo; s.dispatchEvent(new Event('change'));
  if (onde) { const [x, z, m] = onde.split(',').map(Number); c.focar(x, z, m); } else if (document.getElementById('camera-auto').getAttribute('aria-pressed') !== 'true') document.getElementById('camera-auto').click();
  g.partida.irPara(Math.max(0, ini - 6) * 60);
}, { ini: +ini, onde, estilo });
await p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 90000 }); await p.keyboard.press('h');
/** Anda o tempo de cena pedido em quadros de verdade, para a câmera e os efeitos acompanharem. */
const andar = (ate) => p.evaluate((ate) => new Promise((ok) => { const g = window.boteco; g.partida.pausada = false; const ver = () => { if (g.mundo.t >= ate) { g.partida.pausada = true; requestAnimationFrame(() => requestAnimationFrame(ok)); } else requestAnimationFrame(ver); }; ver(); }), ate);
const fotos = [];
for (let i = 0; i < +quantos; i++) { await andar(+ini + i * passo); fotos.push([(await p.screenshot({ type: 'jpeg', quality: 86 })).toString('base64'), await p.evaluate(() => window.boteco.mundo.t.toFixed(2))]); }
const n = +colunas, w = Math.round(1920 / n), h = Math.round((w * 9) / 16), q = await b.newPage({ viewport: { width: w * n, height: h * Math.ceil(fotos.length / n) } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${n},${w}px);font:bold 15px sans-serif;color:#fff">${fotos.map(([f, t]) => `<div style="position:relative;height:${h}px"><img width=${w} height=${h} style="image-rendering:pixelated" src="data:image/jpeg;base64,${f}"><span style="position:absolute;left:4px;top:2px;background:#000a;padding:1px 5px">${t}</span></div>`).join('')}`);
await q.screenshot({ path: saida }); console.log(saida, erros.join(' | ') || 'sem erros'); await b.close();
