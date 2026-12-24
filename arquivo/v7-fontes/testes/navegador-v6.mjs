// Confere no Edge o que a versão 6 trouxe: padrões em primeira abertura e com preferências antigas, chaves da briga, A/B, lados antigos, jogadas e rodada completa. Uso: node testes/navegador-v6.mjs [partes]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { criarMundo } from '../src/jogo/partida.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/v7/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), chegou = (p) => p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 90000 });
const rodada = (p) => p.evaluate(() => window.boteco.partida.rodada), cod = (t) => { const c = ESCOLHIDAS.find((e) => e.titulo === t).codigo; return c.slice(c.indexOf('#')).replace(/&conf=\w+$/, ''); };

async function padroes() {
  const p = await pagina(1600, 900); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('boteco.visual', JSON.stringify({ sangue: false, facetado: true, poucos: false, estilo: 'original' })); localStorage.setItem('bapo.lados', JSON.stringify({ a: { nome: 'Lado velho', ajustes: { contagio: 2 } }, b: null })); localStorage.setItem('bapo.favoritos', '[{"codigo":"BAPO-5.0#mapa=ladeira&rodada=22&t=22","nota":"meu velho","quando":"2026-12-22T12:00:00.000Z"}]'); }); await p.reload(); await p.waitForFunction(() => window.boteco);
  const { ajustes: a } = await rodada(p); assert.deepEqual([a.contagio, a.letalidade, a.tiroteio, a.briga, a.espalha], [2.6, 2, 1, 1, 1]); assert.equal(await p.evaluate(() => window.boteco.palco.grossura), 'medio'); assert.equal(await p.evaluate(() => window.boteco.palco.sangue), false); ok('com preferências da versão 5, abre em caos intenso, com tiros, briga nova e pixel art; o resto da preferência vale');
  await p.click('#iniciar'); await p.click('#ajustes'); await p.waitForTimeout(300); await p.screenshot({ path: `${pasta}ajustes.png` }); for (const id of ['briga', 'espalha']) assert.ok(await p.isChecked(`#${id}`), id);
  await p.uncheck('#briga'); await chegou(p); assert.equal((await rodada(p)).ajustes.briga, 0); await p.selectOption('#perfil', 'medio'); await chegou(p); let r = (await rodada(p)).ajustes; assert.deepEqual([r.briga, r.espalha, r.tiroteio], [0, 1, 1]); await p.check('#briga'); await chegou(p); ok('briga, espalhamento e tiros desligam e ligam sozinhos, e trocar de perfil não mexe neles');
  await p.click('#lados-antigos'); await p.waitForTimeout(150); assert.equal(await p.inputValue('#lados .lado:nth-child(1) input'), 'Lado velho'); ok('os lados guardados na versão 5 voltam com um clique');
  await p.selectOption('#estilo', 'original'); await p.reload(); await p.waitForFunction(() => window.boteco); assert.equal(await p.evaluate(() => window.boteco.palco.grossura), null); const g = await p.evaluate(() => [localStorage.getItem('boteco.visual'), localStorage.getItem('bapo.lados')]); assert.match(g[0], /"estilo":"original"/); assert.match(g[1], /Lado velho/); ok('quem volta para o Original fica nele, e nada da versão 5 foi reescrito');
  await p.click('#iniciar'); await p.click('#ver-momentos'); assert.match(await p.textContent('#momentos'), /meu velho/); ok('favoritos da versão 5 aparecem'); await p.close();
}
async function lista() {
  const p = await pagina(1600, 900, cod('Capotou na porta do bar')); await p.click('#iniciar'); await chegou(p); await p.evaluate(() => { const g = window.boteco; while (g.mundo.t < 36) g.partida.passo(); g.partida.pausada = true; }); await p.keyboard.press('k'); await p.waitForTimeout(400); await p.screenshot({ path: `${pasta}jogadas-capotou.png` });
  const t = await p.textContent('#jogadas'); assert.match(t, /[Cc]apot/); await p.locator('#jogadas li button').first().click(); await chegou(p); await p.waitForTimeout(500); await p.screenshot({ path: `${pasta}jogada-aberta.png` }); console.log((await p.innerText('#jogadas')).slice(0, 900)); await p.close(); ok('a lista abre e a jogada conta origem e ligações');
}
/** Uma rodada inteira em tempo real de cena acelerado, com câmera automática e os dois jeitos de brigar, até o resultado, e reinício. */
async function inteira() {
  const p = await pagina(1280, 720, cod('Só porrada').replace(/&t=\d+/, '')); await p.click('#iniciar'); await p.keyboard.press('c');
  const fim = async () => { for (let f = false; !f;) f = await p.evaluate(async () => { const g = window.boteco; for (let i = 0; i < 40; i++) { for (let n = 0; n < 10 && g.mundo.fase !== 'fim'; n++) g.partida.passo(); await new Promise(requestAnimationFrame); } if (g.mundo.fase !== 'fim') return false; g.partida.passo(); return true; }); await p.waitForTimeout(300); return p.evaluate(() => [window.boteco.mundo.assinatura(), window.boteco.mundo.tick, window.boteco.mundo.mortes.length]); };
  const [a, tick, mortes] = await fim(), m = criarMundo(await rodada(p)); while (m.tick < tick) { m.passo(); m.drenar(); } assert.equal(a, m.assinatura()); assert.ok(await p.isVisible('#resumo')); await p.screenshot({ path: `${pasta}resultado.png` }); ok(`rodada completa com câmera automática termina igual à simulação sem tela (${mortes} eliminados)`);
  await p.click('#resumo .forte'); await chegou(p); const n = await p.evaluate(() => [window.boteco.mundo.t < 1, window.boteco.mundo.mortes.length, window.boteco.palco.marcasDeSangue, window.boteco.partida.rodada.ajustes.briga]); assert.deepEqual(n, [true, 0, 0, 1]); assert.equal(await p.isVisible('#resumo'), false); ok('a próxima rodada começa limpa e com a mesma briga'); await p.close();
}
const partes = { padroes, lista, inteira }, quais = process.argv.slice(2);
await Promise.all((quais.length ? quais : Object.keys(partes)).map((n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; })));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console'); await b.close();
