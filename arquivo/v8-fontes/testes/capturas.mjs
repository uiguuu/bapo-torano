// Tira as fotos do HTML final em resultados/capturas. Cada par mostra o mesmo instante e o mesmo enquadramento nos dois estilos. As de demonstração levam "provocada" no nome.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEMONSTRACOES } from '../src/jogo/demonstracoes.ts';
import { escreverEndereco } from '../src/jogo/endereco.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { CENAS } from './apoio/cenas.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/capturas/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros } = await abrirBoteco(), chegou = (p) => p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 90000 });
const daGaleria = (titulo) => { const e = ESCOLHIDAS.find((x) => x.titulo === titulo); if (!e) throw new Error(`Sem rodada: ${titulo}`); return e.codigo.slice(e.codigo.indexOf('#')).replace(/&t=.*$/, ''); };
const provocada = (e) => escreverEndereco({ ...rodadaPadrao('ladeira', DEMONSTRACOES[e].semente), ajustes: doPerfil(DEMONSTRACOES[e].perfil), ensaio: e });
const estilo = (p, e) => p.evaluate((e) => { const s = document.getElementById('estilo'); s.value = e; s.dispatchEvent(new Event('change')); }, e);
const estado = (p) => p.evaluate(() => { const g = window.boteco, c = g.palco.camera; return [g.mundo.assinatura(), c.alvo.x.toFixed(3), c.alvo.z.toFixed(3), c.zoom.toFixed(3)].join(); });

/** Abre a cena um pouco antes, deixa correr em velocidade normal para poeira e fogo existirem, e pausa no instante. */
async function par({ nome, titulo, ensaio, t, onde, metros }) {
  const p = await pagina(1920, 1080, `${ensaio ? provocada(ensaio) : daGaleria(titulo)}&t=${Math.max(0, t - 1.5).toFixed(2)}`); await p.click('#iniciar'); await chegou(p);
  await p.evaluate(({ onde, metros }) => { const c = window.boteco.palco.camera; if (metros) c.focar(onde[0], onde[1], metros); else c.enquadrar(); }, { onde, metros });
  await p.evaluate((t) => new Promise((ok) => { const g = window.boteco, ver = () => { if (g.mundo.t >= t) { g.partida.pausada = true; ok(); } else requestAnimationFrame(ver); }; ver(); }), t);
  await p.locator('#tela').focus(); await p.keyboard.press('h'); await p.waitForTimeout(7000);
  await estilo(p, 'original'); await p.waitForTimeout(200); const a = await estado(p); await p.screenshot({ path: `${pasta}${nome}-original.png` });
  await estilo(p, 'medio'); await p.waitForTimeout(200); assert.equal(await estado(p), a, 'o par precisa ser do mesmo instante e enquadramento'); await p.screenshot({ path: `${pasta}${nome}-pixel-art.png` }); await p.close();
}
async function paineis() {
  const p = await pagina(1920, 1080, `${daGaleria('Capotou, e quem dirigia voou')}&t=30`); await p.click('#iniciar'); await chegou(p); await p.evaluate(() => { window.boteco.partida.pausada = true; });
  await p.click('#ver-jogadas'); await p.waitForTimeout(500); await p.screenshot({ path: `${pasta}8-jogadas.png` }); await p.click('#ver-momentos'); await p.waitForTimeout(500); await p.screenshot({ path: `${pasta}9-momentos.png` }); await p.close();
}
const quais = process.argv.slice(2), lista = CENAS.filter((c) => !quais.length || quais.some((q) => c.nome.startsWith(q)));
for (let i = 0; i < lista.length; i += 3) await Promise.all(lista.slice(i, i + 3).map(par)); if (!quais.length || quais.includes('paineis')) await paineis();
assert.deepEqual(erros, []); await b.close(); console.log(`${lista.length} pares prontos em resultados/capturas`);
