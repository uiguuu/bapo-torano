// Abre a Vila São Jorge no HTML final e confere: mil moradores, nomes do chat, mesma rodada que sem tela, volta no tempo e troca de mapa sem acumular. Uso: node testes/navegador-vila.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/v11/testes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), foto = (p, n) => p.screenshot({ path: `${pasta}${n}.png` });
const est = (p) => p.evaluate(() => { const g = window.boteco, m = g.mundo; return { tick: m.tick, ass: m.assinatura(), mapa: m.planta.nome, gente: m.pessoas.length, brigou: m.contagem.golpes }; });
/** Vai a um segundo da rodada e fica parado ali. Procura de uma vez, sem desenhar no meio: com mil pessoas e sem placa de vídeo, cada quadro da busca demora. */
const ir = async (p, t) => { await p.evaluate((t) => { const g = window.boteco; g.partida.pausada = true; g.irPara(t); while (g.partida.procurando) g.partida.procurar(); }, t); return est(p); };
const semTela = (rodada, tick) => { const m = criarMundo(rodada); while (m.tick < tick) { m.passo(); m.drenar(); } return m.assinatura(); };

const p = await pagina(1600, 900, '#mapa=vila&rodada=1'), inicio = await est(p); assert.equal(inicio.mapa, 'vila'); assert.equal(inicio.gente, 1000); await p.waitForTimeout(500); await foto(p, 'vila-abertura');
await p.fill('#nomes', Array.from({ length: 1200 }, (_, i) => `Pessoa${i}`).join('\n')); await p.waitForTimeout(300); assert.equal(await p.textContent('#nomes-aviso'), '1.200 nomes, 1000 por rodada.');
await p.click('#iniciar'); const nomes = await p.evaluate(() => window.boteco.mundo.pessoas.map((x) => x.nome)); assert.equal(new Set(nomes).size, 1000); assert.ok(nomes.every((n) => /^Pessoa\d+$/.test(n)));
assert.deepEqual(await p.evaluate(() => window.boteco.partida.rodada), rodadaPadrao('vila', 1)); ok('o endereço abre a vila com mil moradores, e mil nomes do chat entram');

const longe = await ir(p, 45); assert.equal(longe.tick, 45 * 60); assert.ok(longe.brigou > 0); assert.equal(longe.ass, semTela(rodadaPadrao('vila', 1), longe.tick)); await foto(p, 'vila-briga'); ok('aos 45 segundos a rodada é a mesma da simulação sem tela');
await ir(p, 20); assert.equal((await ir(p, 45)).ass, longe.ass); ok('voltar no tempo e seguir dá no mesmo');

const conta = () => p.evaluate(async () => { const g = window.boteco, quadro = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); g.abrir('#mapa=ladeira&rodada=1&moradores=120'); await quadro(); g.abrir('#mapa=vila&rodada=1'); g.avancar(1); await quadro(); const { geometries, textures } = g.palco.render.info.memory; return [geometries, textures]; });
await conta(); const antes = await conta(); for (let i = 0; i < 3; i++) await conta(); assert.deepEqual(await conta(), antes); ok('trocar de mapa várias vezes não acumula nada na placa');
assert.deepEqual(erros, []); assert.deepEqual(rede, []); await b.close();
