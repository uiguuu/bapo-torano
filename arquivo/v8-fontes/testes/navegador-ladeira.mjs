// Abre o Ladeira-v7.html final como arquivo local no Edge e confere o que a ladeira trouxe: abertura, jogadas, demonstrações, andares, fogo e telas.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lerCodigo } from '../src/jogo/codigo.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { DEMONSTRACOES } from '../src/jogo/demonstracoes.ts';
import { escreverEndereco } from '../src/jogo/endereco.ts';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/v7/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t);
const est = (p) => p.evaluate(() => { const g = window.boteco, m = g.mundo; return { t: m.t, tick: m.tick, sem: m.semente, ass: m.assinatura(), mapa: m.planta.nome, gente: m.pessoas.length, busca: g.partida.procurando, ensaio: m.ensaio }; });
const andar = (p, s) => p.evaluate((s) => { for (let i = Math.round(s * 60); i > 0; i--) window.boteco.partida.passo(); }, s);
const chegou = (p) => p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 60000 });
const semTela = (rodada, tick) => { const m = criarMundo(rodada); while (m.tick < tick) { m.passo(); m.drenar(); } return m.assinatura(); };
const INTENSO = '#mapa=ladeira&rodada=5&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1';

async function abertura() {
  const p = await pagina(1600, 900); let e = await est(p); assert.equal(e.mapa, 'ladeira'); assert.equal(e.gente, 120); assert.match(await p.title(), /Bapo Torano/); ok('abre na ladeira com 120 moradores');
  await p.screenshot({ path: pasta + 'abertura.png' });
  for (const mapa of ['quarteirao', 'boteco', 'ladeira']) { await p.click('#outro-lugar'); assert.equal((await est(p)).mapa, mapa); } ok('o botão discreto dá a volta por quarteirão, boteco e ladeira');
  await p.click('#iniciar'); for (const id of ['diag', 'painel', 'momentos', 'achar', 'rever', 'ficha', 'recado', 'jogadas', 'provocada']) assert.equal(await p.isVisible(`#${id}`), false, `${id} aberto sem pedir`); ok('começa limpo');
  await p.close();
}

async function jogadas() {
  const p = await pagina(1600, 900); await p.click('#iniciar'); await p.click('#ver-momentos'); assert.equal(await p.locator('#demonstracoes li').count(), 4);
  await p.locator('#demonstracoes button').first().click(); let e = await est(p); assert.equal(e.ensaio, 'janela'); assert.ok(await p.isVisible('#provocada')); assert.match(await p.evaluate(() => location.hash), /demonstracao=janela/); ok('a demonstração abre com um clique e fica escrita na tela e no endereço');
  await andar(p, 45); await p.keyboard.press('Space'); await p.click('#ver-jogadas'); await p.waitForTimeout(300); const n = await p.locator('#jogadas li').count(); assert.ok(n >= 1); await p.screenshot({ path: pasta + 'jogadas-lista.png' });
  const a = await est(p); await p.locator('#jogadas li button').first().click(); await chegou(p); e = await est(p); assert.ok(e.t < 14, `começou em ${e.t}`); assert.match(await p.textContent('#jogadas'), /Como começou.+Quem causou: .+Crédito de/s); assert.ok((await p.locator('#jogadas li.falta').count()) >= 3); ok('a jogada volta para antes do começo e diz quem começou e o que valeu');
  for (const [s, nome] of [[4, 'vidro'], [0.9, 'queda'], [1.9, 'capota'], [0.4, 'atropelo'], [4.3, 'explode']]) { await p.waitForTimeout(s * 1000); await p.screenshot({ path: `${pasta}jogada-${nome}.png` }); }
  await p.waitForFunction(() => !window.boteco.revisao.repetindo, null, { timeout: 60000 }); await chegou(p); e = await est(p); assert.equal(e.ass, a.ass); assert.equal(await p.evaluate(() => window.boteco.partida.pausada), true); ok('no fim da repetição volta para onde estava, no mesmo estado e pausado');
  assert.equal(await p.locator('#jogadas li.falta').count(), 0);
  await p.click('#nova'); assert.equal(await p.isVisible('#provocada'), false); assert.equal((await est(p)).ensaio, null); ok('outra rodada volta a ser de verdade'); await p.close();
}

/** Cada demonstração vai até o fim, com narração ligada: aviso no resultado e nada na soma. */
async function soma() {
  await Promise.all(Object.entries(DEMONSTRACOES).map(async ([nome, d]) => {
    const p = await pagina(1280, 720, escreverEndereco({ ...rodadaPadrao('ladeira', d.semente), ajustes: doPerfil(d.perfil), ensaio: nome })); await p.click('#iniciar'); await p.keyboard.press('l');
    for (let fim = false; !fim;) fim = await p.evaluate(() => { const g = window.boteco; for (let n = 0; n < 1200 && g.mundo.fase !== 'fim'; n++) g.partida.passo(); if (g.mundo.fase !== 'fim') return false; g.partida.passo(); return true; });
    await p.waitForTimeout(200); assert.ok(await p.isVisible('#resumo'), nome); assert.ok(await p.evaluate(() => document.getElementById('barra').offsetHeight < 60), 'a barra quebrou linha em 1280'); await p.screenshot({ path: `${pasta}resumo-${nome}.png` });
    assert.match(await p.evaluate(() => document.querySelector('#soma p')?.textContent ?? ''), /vão somando/); assert.match(await p.textContent('#resumo'), /provocada/i); await p.close();
  })); ok('as quatro demonstrações terminam, avisam que foram provocadas e não entram na soma');
}

async function revisao() {
  const p = await pagina(1600, 900, INTENSO), rodada = lerCodigo(INTENSO).pedido.rodada; await p.click('#iniciar'); await andar(p, 60); await p.keyboard.press('Space'); const a = await est(p); assert.equal(a.ass, semTela(rodada, a.tick)); await p.click('#revisar');
  await p.click('#volta-10'); await chegou(p); let e = await est(p); assert.equal(e.ass, semTela(rodada, e.tick)); await p.locator('#tempo').evaluate((i, t) => { i.value = String(t); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }, a.t); await chegou(p); assert.equal((await est(p)).ass, a.ass); ok('voltar e avançar na ladeira dá o mesmo estado da simulação sem tela'); await p.close();
}

/** Fogo aceso, bombeiros em cena, volta para antes deles com um bombeiro selecionado e seguido. */
async function fogo() {
  const p = await pagina(1600, 900, '#mapa=ladeira&rodada=2&moradores=120&letalidade=1.2&preparo=0.25&contagio=1.6&teimosia=1.6&fragilidade=1.3&perigos=1&transito=1&demonstracao=incendio'); await p.click('#iniciar'); await andar(p, 39); await p.keyboard.press('Space'); let e = await est(p); assert.equal(e.gente, 122);
  await p.click('#procurar'); await p.fill('#nome', 'esguicho'); await p.press('#nome', 'Enter'); assert.equal(await p.textContent('#ficha b'), 'Cabo Esguicho'); await p.waitForTimeout(700); await p.screenshot({ path: pasta + 'bombeiro.png' });
  await p.keyboard.press('ArrowLeft'); await chegou(p); await p.waitForTimeout(300); await p.keyboard.press('ArrowLeft'); await chegou(p); await p.waitForTimeout(300); assert.equal((await est(p)).gente, 120); await p.screenshot({ path: pasta + 'fogo-antes.png' }); await p.click('#nova'); await p.waitForTimeout(200); assert.equal((await est(p)).gente, 120); ok('voltar para antes dos bombeiros com um deles selecionado não quebra nada'); await p.close();
}

async function andares() {
  const p = await pagina(1600, 900, INTENSO + '&t=20'); await p.click('#iniciar'); await chegou(p); await p.evaluate(() => { window.boteco.partida.pausada = true; }); await p.waitForTimeout(700);
  const alvos = await p.evaluate(() => { const g = window.boteco, cam = g.palco.camera, r = []; for (const o of g.mundo.pessoas) { const v = cam.alvo.clone().set(o.x, o.y + 0.8, o.z).project(cam.cam), x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2; r.push({ id: o.id, nome: o.nome, x, y, alto: o.y > 2.5 }); } const so = r.filter((a) => r.every((c) => c === a || Math.hypot(a.x - c.x, a.y - c.y) > 24) && a.y < 780); return [...so.filter((a) => a.alto).slice(0, 5), ...so.filter((a) => !a.alto).slice(0, 5)]; });
  assert.ok(alvos.some((a) => a.alto) && alvos.some((a) => !a.alto)); for (const a of alvos) { await p.keyboard.press('Escape'); await p.mouse.click(a.x, a.y); assert.equal(await p.textContent('#ficha b'), a.nome); } ok(`o clique acerta a pessoa certa em cima e embaixo (${alvos.length} testadas)`);
  await p.close();
}

async function telas() {
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [1024, 768]]) {
    const p = await pagina(w, h, INTENSO); await p.click('#iniciar'); await andar(p, 45); await p.keyboard.press('Space'); await p.click('#revisar');
    for (const [bot, jan] of [['ver-momentos', 'momentos'], ['ajustes', 'painel'], ['ver-jogadas', 'jogadas'], ['diagnostico', 'diag']]) { await p.click(`#${bot}`); await p.waitForTimeout(150); const r = await p.evaluate((j) => { const c = (i) => document.getElementById(i).getBoundingClientRect(), r = c(j), b = c('barra'), v = c('rever'); return { dentro: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= b.top + 1, rever: v.left >= 0 && v.right <= innerWidth && v.bottom <= b.top + 1 }; }, jan); assert.ok(r.dentro && r.rever, `${jan} em ${w}×${h}: ${JSON.stringify(r)}`); }
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#barra button, #barra input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight); }).length), 0, `botão da barra fora da tela em ${w}`); await p.screenshot({ path: `${pasta}tela-${w}.png` }); await p.close();
  }
  ok('janelas e barras cabem em 1920, 1366, 1280 e 1024');
}

/** Conta quantas vezes a cena muda em cada quadro pedido, sem depender da velocidade da máquina. */
async function poucos() {
  const p = await pagina(1280, 720, INTENSO + '&t=40'); await p.click('#iniciar'); await chegou(p); await p.click('#ajustes'); assert.equal(await p.inputValue('#estilo'), 'medio', 'a versão 6 abre em pixel art'); await p.selectOption('#estilo', 'original');
  const mudancas = () => p.evaluate(() => { const g = window.boteco, m = g.mundo; g.partida.pausada = true; const antes = m.assinatura(), palco = g.palco, original = palco.gente.atualizar; let n = 0; palco.gente.atualizar = function (...a) { n++; return original.apply(this, a); }; for (let i = 0; i < 60; i++) palco.atualizar(m, 1, 1 / 60); palco.gente.atualizar = original; return { n, igual: antes === m.assinatura() }; });
  assert.deepEqual(await mudancas(), { n: 60, igual: true }); await p.check('#visual-poucos'); assert.equal((await mudancas()).n, 60); await p.selectOption('#estilo', 'medio'); assert.deepEqual(await mudancas(), { n: 12, igual: true }); await p.uncheck('#visual-poucos'); assert.equal((await mudancas()).n, 60); ok('poucos quadros só valem no pixel art: 12 por segundo na cena, rodada intacta'); await p.close();
}

async function escolhidas() {
  const p = await pagina(1600, 900); await p.click('#iniciar'); await p.click('#ver-momentos'); assert.equal(await p.locator('#escolhidas li').count(), ESCOLHIDAS.length);
  for (let i = 0; i < ESCOLHIDAS.length; i++) { await p.locator('#escolhidas button').nth(i).click(); await chegou(p); await p.waitForTimeout(60); assert.equal(await p.isVisible('#recado'), false, `${ESCOLHIDAS[i].titulo}: ${await p.textContent('#recado')}`); } ok(`as ${ESCOLHIDAS.length} rodadas da galeria abrem no instante certo e conferem`); await p.close();
}

const partes = { abertura, jogadas, soma, revisao, fogo, andares, telas, poucos, escolhidas }, quais = process.argv.slice(2);
await Promise.all((quais.length ? quais : Object.keys(partes)).map((n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; })));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console');
await b.close();
