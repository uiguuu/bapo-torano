// Confere no Edge o que a versão 6 trouxe: padrões em primeira abertura e com preferências antigas, chaves da briga e rodada completa. Uso: node testes/navegador-v6.mjs [partes]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESCOLHIDAS } from './apoio/escolhidas.ts';
import { criarMundo } from '../src/jogo/partida.ts';
import { abrirBoteco, cameraSozinha, chegou } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/v11/testes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t);
const rodada = (p) => p.evaluate(() => window.boteco.partida.rodada), cod = (t) => { const c = ESCOLHIDAS.find((e) => e.titulo === t).codigo; return c.slice(c.indexOf('#')).replace(/&conf=\w+$/, ''); };

async function padroes() {
  const p = await pagina(1600, 900), velho = JSON.stringify({ sangue: false, facetado: true, poucos: false, estilo: 'original' }); await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('boteco.visual', v); }, velho); await p.reload(); await p.waitForFunction(() => window.boteco);
  const { ajustes: a } = await rodada(p); assert.deepEqual([a.contagio, a.letalidade, a.tiroteio, a.briga, a.espalha], [2.6, 2, 1, 1, 1]); assert.equal(await p.evaluate(() => window.boteco.palco.grossura), 'medio'); assert.equal(await p.evaluate(() => window.boteco.palco.sangue), false); ok('com preferências da versão 5, abre em caos intenso, com tiros, briga nova e pixel art; a escolha do sangue vale');
  await p.click('#iniciar'); const mudar = (r) => p.evaluate((r) => { const g = window.boteco; g.mudar({ ajustes: { ...g.partida.rodada.ajustes, ...r } }); }, r), inicio = await p.evaluate(() => window.boteco.partida.rodada.semente);
  for (const k of ['briga', 'espalha', 'tiroteio']) { await mudar({ [k]: 0 }); const r = await rodada(p); assert.equal(r.ajustes[k], 0); assert.equal(r.semente, inicio); await p.evaluate(() => window.boteco.avancar(5)); await mudar({ [k]: 1 }); } assert.deepEqual((await rodada(p)).ajustes, a); ok('briga, espalhamento e tiros desligam e ligam sozinhos na mesma rodada');
  assert.equal(await p.evaluate(() => localStorage.getItem('boteco.visual')), velho); ok('nada da versão 5 foi reescrito'); await p.close();
}
/** Uma rodada inteira em tempo real de cena acelerado, com câmera automática e os dois jeitos de brigar, até o resultado, e reinício. */
async function inteira() {
  const p = await pagina(1280, 720, cod('Só porrada').replace(/&t=\d+/, '')); await p.click('#iniciar'); await cameraSozinha(p, true);
  const fim = async () => { for (let f = false; !f;) f = await p.evaluate(async () => { const g = window.boteco; for (let i = 0; i < 40; i++) { for (let n = 0; n < 10 && g.mundo.fase !== 'fim'; n++) g.partida.passo(); await new Promise(requestAnimationFrame); } if (g.mundo.fase !== 'fim') return false; g.partida.passo(); return true; }); await p.waitForTimeout(300); return p.evaluate(() => [window.boteco.mundo.assinatura(), window.boteco.mundo.tick, window.boteco.mundo.mortes.length]); };
  const [a, tick, mortes] = await fim(), m = criarMundo(await rodada(p)); while (m.tick < tick) { m.passo(); m.drenar(); } assert.equal(a, m.assinatura()); assert.ok(await p.isVisible('#resumo')); await p.screenshot({ path: `${pasta}resultado.png` }); ok(`rodada completa com câmera automática termina igual à simulação sem tela (${mortes} eliminados)`);
  await p.click('#mais-uma'); await chegou(p); const n = await p.evaluate(() => [window.boteco.mundo.t < 1, window.boteco.mundo.mortes.length, window.boteco.palco.marcasDeSangue, window.boteco.partida.rodada.ajustes.briga]); assert.deepEqual(n, [true, 0, 0, 1]); assert.equal(await p.isVisible('#resumo'), false); ok('a próxima rodada começa limpa e com a mesma briga'); await p.close();
}
const partes = { padroes, inteira }, quais = process.argv.slice(2);
await Promise.all((quais.length ? quais : Object.keys(partes)).map((n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; })));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console'); await b.close();
