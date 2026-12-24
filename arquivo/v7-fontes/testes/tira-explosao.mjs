// Tira de uma explosão, quadro a quadro, nos dois estilos. Uso: node testes/tira-explosao.mjs <saida.png> <semente> <instante> <x,z> [metros=8] [passos em ms separados por vírgula]. HTML= escolhe o arquivo.
import { abrirBoteco } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';
const [saida, semente, em, onde, metros = '8', instantes = '0,33,67,117,200,300,450,700,1000,1500'] = process.argv.slice(2), { b, pagina, erros } = await abrirBoteco(), [x, z] = onde.split(',').map(Number), ts = instantes.split(',').map(Number);
async function filmar(estilo) {
  const p = await pagina(900, 760, ladeira(semente, (+em - 0.8).toFixed(2), process.env.EXTRA ?? '')); await p.click('#iniciar'); await p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 90000 });
  await p.evaluate(([x, z, metros, estilo]) => { const g = window.boteco, c = g.palco.camera; g.partida.pausada = true; const s = document.getElementById('estilo'); s.value = estilo; s.dispatchEvent(new Event('change')); c.enquadrar(); c.focar(x, z, metros); document.body.classList.add('limpo'); for (const e of document.querySelectorAll('nav,#aviso-pausa,#recado,#jogadas,#rever')) e.style.display = 'none'; }, [x, z, +metros, estilo]);
  await p.waitForTimeout(1200);
  const falta = await p.evaluate((em) => em - window.boteco.mundo.t, +em); await p.evaluate((s) => window.boteco.avancar(s), falta + 1 / 60);
  const fotos = []; let antes = 0;
  for (const t of ts) { await p.evaluate((d) => new Promise((ok) => { if (d > 0) window.boteco.avancar(d); requestAnimationFrame(() => requestAnimationFrame(ok)); }), (t - antes) / 1000); antes = t; fotos.push([t, (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')]); }
  await p.close(); return fotos;
}
const linhas = await Promise.all(['medio', 'original'].map(filmar)), col = Math.ceil(ts.length / 2), q = await b.newPage({ viewport: { width: col * 360, height: 4 * 304 } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${col},360px);font:bold 15px sans-serif;color:#fff">${linhas.flat().map(([t, f]) => `<div style="position:relative"><img width=360 height=304 src="data:image/jpeg;base64,${f}"><b style="position:absolute;left:6px;top:4px;text-shadow:0 0 4px #000">${t} ms</b></div>`).join('')}`);
await q.screenshot({ path: saida }); console.log(saida, erros.join(' | ') || 'sem erros'); await b.close();
