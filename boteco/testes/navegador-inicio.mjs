// A abertura no HTML final: a tela inicial aparece antes de o bairro existir, e quem aperta Começar cedo é atendido, na mesma rodada de sempre. Uso: node testes/navegador-inicio.mjs
import assert from 'node:assert/strict';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { lerEndereco } from '../src/jogo/endereco.ts';
import { abrirBoteco, chegou, LENTO } from './navegador/abrir.mjs';

const { b, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), url = new URL('../../Ladeira-v11.html', import.meta.url).href;
/** Anota a ordem dos acontecimentos do lado da página e chama cedo assim que a tela inicial é pintada. */
async function abrir(endereco, cedo = () => {}, antes = () => {}) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(30000 * LENTO); const ruins = [];
  p.on('console', (m) => m.type() === 'error' && ruins.push(m.text())); p.on('pageerror', (e) => ruins.push(e.message));
  await p.addInitScript(`(${antes})()`);
  await p.addInitScript(`window.ordem = []; window.quadros = 0; {
    const anotar = (n) => { if (!ordem.includes(n)) ordem.push(n); }, por = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...r) { if (t === 'webgl2') anotar('cena'); return por.call(this, t, ...r); };
    const ver = () => {
      const botao = document.getElementById('iniciar');
      if (botao?.querySelector('canvas') && !ordem.includes('tela inicial')) { anotar('tela inicial'); (${cedo})(); }
      if (window.boteco) { anotar('pronto'); if (boteco.partida.valendo) return anotar('rodada'); } else if (ordem.length) quadros++;
      setTimeout(ver, 1);
    }; ver();
  }`);
  await p.goto(url + endereco); return { p, ruins };
}
const pronto = (p) => p.waitForFunction(() => window.ordem?.includes('pronto')), valendo = (p) => p.waitForFunction(() => window.boteco?.partida.valendo && window.ordem.includes('rodada'), null, { polling: 50 }), ordem = (p) => p.evaluate(() => window.ordem);
/** Anda até um passo da rodada, parado, e confere com a simulação sem tela. */
async function conferir(p, rodada, t) {
  const r = await p.evaluate((t) => { const g = window.boteco; g.partida.pausada = true; g.irPara(t); while (g.partida.procurando) g.partida.procurar(); return { ass: g.mundo.assinatura(), rodada: g.partida.rodada }; }, t);
  assert.deepEqual(r.rodada, rodada); const m = criarMundo(rodada); while (m.tick < t * 60) { m.passo(); m.drenar(); } assert.equal(r.ass, m.assinatura());
}

{ const { p, ruins } = await abrir('#mapa=ladeira&rodada=17'); await pronto(p); assert.deepEqual(await ordem(p), ['tela inicial', 'cena', 'pronto']); const vezes = await p.evaluate(() => window.quadros);
/** O aquecimento mostra a cena aos pedaços. Se uma lâmpada sumir junto com um deles, a placa compila sombreadores que o jogo nunca usa e a abertura demora à toa. */
{ const { p } = await abrir('#mapa=ladeira&rodada=17'); await pronto(p); const n = await p.evaluate(() => window.boteco.palco.render.info.programs.length); assert.ok(n <= 38, `${n} programas; o normal são 35`); ok(`só prepara os sombreadores que o jogo usa (${n})`); await p.close(); }
  assert.ok(vezes >= 5, `a página só respondeu ${vezes} vezes durante a montagem`); ok(`a tela inicial vem antes da cena, e a página responde ${vezes} vezes enquanto monta o bairro`);
  await p.click('#iniciar'); assert.equal(await p.isVisible('#abertura'), false); await conferir(p, lerEndereco('#mapa=ladeira&rodada=17').rodada, 20); ok('Começar depois de tudo pronto vale na hora'); assert.deepEqual(ruins, []); await p.close(); }

for (const mapa of ['ladeira', 'vila']) {
  const { p, ruins } = await abrir(`#mapa=${mapa}&rodada=17`, () => { const n = document.getElementById('nomes'); n.value = 'Fulano\nBeltrana\nSicrano'; document.getElementById('iniciar').click(); window.apertado = document.getElementById('iniciar').classList.contains('apertado'); });
  await valendo(p); assert.deepEqual(await ordem(p), ['tela inicial', 'cena', 'pronto', 'rodada']); assert.equal(await p.evaluate(() => window.apertado), true, 'o botão mostra que foi apertado'); assert.equal(await p.isVisible('#abertura'), false);
  const nomes = await p.evaluate(() => window.boteco.mundo.pessoas.map((x) => x.nome)); for (const n of ['Fulano', 'Beltrana', 'Sicrano']) assert.ok(nomes.includes(n), n);
  await conferir(p, lerEndereco(`#mapa=${mapa}&rodada=17`).rodada, 20); assert.deepEqual(ruins, []); ok(`${mapa}: o clique e os nomes de antes da hora valem, e a rodada é a mesma`); await p.close();
}
{ const { p, ruins } = await abrir('#mapa=ladeira&rodada=5&t=30&olhar=0,8,12', () => document.getElementById('iniciar').click()); await valendo(p); await chegou(p); assert.ok(await p.evaluate(() => window.boteco.mundo.tick) >= 1800);
  await conferir(p, lerEndereco('#mapa=ladeira&rodada=5').rodada, 40); assert.deepEqual(ruins, []); ok('um endereço com instante também atende o clique de antes da hora'); await p.close(); }
{ const { p, ruins } = await abrir('#mapa=ladeira&rodada=5', () => { document.getElementById('iniciar').click(); location.hash = '#mapa=boteco&rodada=8'; }); await valendo(p); assert.deepEqual(await p.evaluate(() => window.boteco.partida.rodada), rodadaPadrao('boteco', 8)); assert.deepEqual(ruins, []); ok('trocar o endereço durante a montagem abre a rodada nova'); await p.close(); }
{ const { p, ruins } = await abrir('', () => dispatchEvent(new Event('resize'))); await p.setViewportSize({ width: 420, height: 900 }); await pronto(p); await p.waitForTimeout(300);
  const l = await p.evaluate(() => [document.getElementById('tela').clientWidth, document.querySelector('#abertura > canvas').clientWidth]); assert.ok(l[0] === 420 && l[1] >= 420 && l[1] < 430, `${l}`); assert.deepEqual(ruins, []); ok('mudar o tamanho da janela durante a montagem não atrapalha'); await p.close(); }
{ const { p, ruins } = await abrir('#mapa=ladeira&rodada=5', () => document.getElementById('iniciar').click(), () => { window.requestAnimationFrame = () => 0; }); await valendo(p); assert.deepEqual(ruins, []); ok('numa aba escondida, que não desenha, tudo fica pronto do mesmo jeito'); await p.close(); }
{ const { p } = await abrir('', () => {}, () => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return t.startsWith('webgl') ? null : f.call(this, t, ...r); }; });
  await p.waitForSelector('#buscando:not([hidden])'); assert.match(await p.textContent('#buscando'), /cena 3D/); assert.equal(await p.isVisible('#abertura'), false); await p.setViewportSize({ width: 700, height: 500 }); ok('sem WebGL, o aviso de sempre aparece'); await p.close(); }
assert.deepEqual(erros, []); assert.deepEqual(rede, []); await b.close();
