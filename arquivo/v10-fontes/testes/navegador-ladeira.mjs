// Abre o Ladeira-v10.html final como arquivo local no Edge e confere a ladeira: abertura, demonstrações, volta no tempo, fogo, andares e as rodadas escolhidas.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { digital, lerCodigo } from './apoio/codigo.ts';
import { ESCOLHIDAS } from './apoio/escolhidas.ts';
import { DEMONSTRACOES } from './apoio/demonstracoes.ts';
import { escreverEndereco } from '../src/jogo/endereco.ts';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { abrirBoteco, cameraSozinha, chegou, naBarra } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/v10/testes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t);
const est = (p) => p.evaluate(() => { const g = window.boteco, m = g.mundo; return { t: m.t, tick: m.tick, sem: m.semente, ass: m.assinatura(), mapa: m.planta.nome, gente: m.pessoas.length, busca: g.partida.procurando, ensaio: m.ensaio }; });
const andar = (p, s) => p.evaluate((s) => { for (let i = Math.round(s * 60); i > 0; i--) window.boteco.partida.passo(); }, s);
const semTela = (rodada, tick) => { const m = criarMundo(rodada); while (m.tick < tick) { m.passo(); m.drenar(); } return m.assinatura(); };
const INTENSO = '#mapa=ladeira&rodada=5&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1';

async function abertura() {
  const p = await pagina(1600, 900); let e = await est(p); assert.equal(e.mapa, 'ladeira'); assert.equal(e.gente, 120); assert.match(await p.title(), /Bapo Torano/); ok('abre na ladeira com 120 moradores');
  await p.screenshot({ path: pasta + 'abertura.png' });
  await p.click('#iniciar'); for (const id of ['opcoes', 'achar', 'ficha', 'resumo']) assert.equal(await p.isVisible(`#${id}`), false, `${id} aberto sem pedir`); ok('começa limpo');
  await p.close();
}

/** Cada demonstração vai até o fim, pelo endereço: aviso no resultado e nada na soma. */
async function soma() {
  await Promise.all(Object.entries(DEMONSTRACOES).map(async ([nome, d]) => {
    const p = await pagina(1280, 720, escreverEndereco({ ...rodadaPadrao('ladeira', d.semente), ajustes: doPerfil(d.perfil), ensaio: nome })); await p.click('#iniciar');
    for (let fim = false; !fim;) fim = await p.evaluate(() => { const g = window.boteco; for (let n = 0; n < 1200 && g.mundo.fase !== 'fim'; n++) g.partida.passo(); if (g.mundo.fase !== 'fim') return false; g.partida.passo(); return true; });
    await p.waitForTimeout(200); assert.ok(await p.isVisible('#resumo'), nome); assert.ok(await p.evaluate(() => document.getElementById('barra').offsetHeight < 60), 'a barra quebrou linha em 1280'); await p.screenshot({ path: `${pasta}resumo-${nome}.png` });
    assert.match(await p.evaluate(() => document.querySelector('#soma p')?.textContent ?? ''), /vão somando/); assert.match(await p.textContent('#resumo'), /provocada/i); await p.close();
  })); ok('as quatro demonstrações terminam, avisam que foram provocadas e não entram na soma');
}

async function revisao() {
  const p = await pagina(1600, 900, INTENSO), rodada = lerCodigo(INTENSO).pedido.rodada, ir = async (t) => { await p.evaluate((t) => window.boteco.partida.irPara(t), t); await chegou(p); }; await p.click('#iniciar'); await andar(p, 60); await p.keyboard.press('Space'); const a = await est(p); assert.equal(a.ass, semTela(rodada, a.tick));
  await ir(a.tick - 600); const e = await est(p); assert.equal(e.tick, a.tick - 600); assert.equal(e.ass, semTela(rodada, e.tick)); await ir(a.tick); assert.equal((await est(p)).ass, a.ass); ok('voltar e avançar na ladeira dá o mesmo estado da simulação sem tela'); await p.close();
}

/** Fogo aceso, bombeiros em cena, volta para antes deles com um bombeiro selecionado e seguido. */
async function fogo() {
  const p = await pagina(1600, 900, '#mapa=ladeira&rodada=2&moradores=120&letalidade=1.2&preparo=0.25&contagio=1.6&teimosia=1.6&fragilidade=1.3&perigos=1&transito=1&demonstracao=incendio'); await p.click('#iniciar'); await andar(p, 39); await p.keyboard.press('Space'); let e = await est(p); assert.equal(e.gente, 122);
  await naBarra(p, '#procurar'); await p.fill('#nome', 'esguicho'); await p.press('#nome', 'Enter'); assert.equal(await p.textContent('#ficha b'), 'Cabo Esguicho'); await p.waitForTimeout(700); await p.screenshot({ path: pasta + 'bombeiro.png' });
  for (let i = 0; i < 2; i++) { await p.evaluate(() => { const { partida: q } = window.boteco; q.irPara(q.mundo.tick - 600); }); await chegou(p); await p.waitForTimeout(300); } await p.waitForTimeout(300); e = await est(p); assert.equal(e.gente, 120, `${e.gente} pessoas em ${e.t}`); await p.screenshot({ path: pasta + 'fogo-antes.png' }); await naBarra(p, '#nova'); await p.waitForTimeout(200); assert.equal((await est(p)).gente, 120); ok('voltar para antes dos bombeiros com um deles selecionado não quebra nada'); await p.close();
}

async function andares() {
  const p = await pagina(1600, 900, INTENSO + '&t=20'); await p.click('#iniciar'); await chegou(p); await cameraSozinha(p, false); await p.evaluate(() => { window.boteco.partida.pausada = true; window.boteco.palco.camera.enquadrar(); }); await p.waitForTimeout(1200);
  const alvos = await p.evaluate(() => { const g = window.boteco, cam = g.palco.camera, r = []; for (const o of g.mundo.pessoas) { const v = cam.alvo.clone().set(o.x, o.y + 0.8, o.z).project(cam.cam), x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2; r.push({ id: o.id, nome: o.nome, x, y, alto: o.y > 2.5 }); } const so = r.filter((a) => r.every((c) => c === a || Math.hypot(a.x - c.x, a.y - c.y) > 24) && a.y < 780); return [...so.filter((a) => a.alto).slice(0, 5), ...so.filter((a) => !a.alto).slice(0, 5)]; });
  assert.ok(alvos.some((a) => a.alto) && alvos.some((a) => !a.alto)); for (const a of alvos) { await p.keyboard.press('Escape'); await p.mouse.click(a.x, a.y); assert.equal(await p.textContent('#ficha b'), a.nome); } ok(`o clique acerta a pessoa certa em cima e embaixo (${alvos.length} testadas)`);
  await p.close();
}

async function escolhidas() {
  const p = await pagina(1600, 900); await p.click('#iniciar');
  for (const { titulo, codigo } of ESCOLHIDAS) { const c = lerCodigo(codigo), passos = Math.round(c.pedido.t * 60); await p.evaluate((h) => { window.boteco.abrir(h); window.boteco.partida.pausada = true; }, codigo.slice(codigo.indexOf('#'))); await chegou(p); const e = await est(p); assert.equal(e.tick, passos, titulo); assert.equal(digital({ assinatura: () => e.ass }), c.conf, titulo); } ok(`as ${ESCOLHIDAS.length} rodadas escolhidas abrem no instante certo e conferem`); await p.close();
}

const partes = { abertura, soma, revisao, fogo, andares, escolhidas }, quais = process.argv.slice(2);
await Promise.all((quais.length ? quais : Object.keys(partes)).map((n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; })));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console');
await b.close();
