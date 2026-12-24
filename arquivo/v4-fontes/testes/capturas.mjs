// Tira as fotos de ../Capturas do Quarteirao.html final. Cada par mostra o mesmo instante e o mesmo enquadramento nos dois estilos.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../../Capturas/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros } = await abrirBoteco(), codigo = ESCOLHIDAS.find((e) => e.titulo === 'Caos intenso, mais da metade morre').codigo;
const p = await pagina(1920, 1080, codigo.slice(codigo.indexOf('#'))); await p.click('#iniciar'); await p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 60000 }); await p.keyboard.press('Space'); await p.keyboard.press('h'); await p.waitForTimeout(7000);
const foto = (nome) => p.screenshot({ path: `${pasta}${nome}.png` }), estilo = (e) => p.evaluate((e) => { const s = document.getElementById('estilo'); s.value = e; s.dispatchEvent(new Event('change')); }, e);
/** Centraliza no ponto com mais gente em volta e mostra tantos metros de altura. 0 é a vista geral. */
const mirar = (metros) => p.evaluate((metros) => { const g = window.boteco, c = g.palco.camera, m = g.mundo; c.enquadrar(); if (metros) { const perto = (o) => m.pessoas.filter((q) => q.estado !== 'morto' && q.alvo >= 0 && Math.hypot(q.x - o.x, q.z - o.z) < 3).length, alvo = [...m.pessoas].sort((a, b) => perto(b) - perto(a))[0]; c.seguir(alvo.x, alvo.z); c.zoomDes = c.altura / metros; } }, metros);
const estado = () => p.evaluate(() => { const g = window.boteco, c = g.palco.camera; return [g.mundo.assinatura(), c.alvo.x.toFixed(3), c.alvo.z.toFixed(3), c.zoom.toFixed(3)].join(); });
for (const [i, nome, metros] of [[1, 'quarteirao', 0], [2, 'confusao', 17], [3, 'close', 6.5]]) {
  await mirar(metros); await p.waitForTimeout(2500); await estilo('original'); await p.waitForTimeout(200); const a = await estado(); await foto(`${i}-${nome}-original`);
  await estilo('medio'); await p.waitForTimeout(200); assert.equal(await estado(), a, 'o par precisa ser do mesmo instante e enquadramento'); await foto(`${i}-${nome}-pixel-art`);
}
await mirar(17); for (const [e, n] of [['fino', 'mais-detalhe'], ['grosso', 'pixels-grandes']]) { await estilo(e); await p.waitForTimeout(1500); await foto(`2-confusao-pixel-art-${n}`); }
await estilo('original'); await p.keyboard.press('h'); await p.click('#ajustes'); await p.waitForTimeout(400); await p.evaluate(() => { const q = document.getElementById('painel'); q.scrollTop = q.scrollHeight; }); await foto('4-ajustes-e-revisao'); await p.click('#ver-momentos'); await p.waitForTimeout(400); await foto('5-momentos');
assert.deepEqual(erros, []); await b.close(); console.log('Capturas prontas');
