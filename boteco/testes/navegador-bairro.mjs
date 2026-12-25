// Abre o Ladeira-v11.html final como arquivo local no Edge e confere o bairro: abertura, volta no tempo, busca, câmera, nomes, pixel art e telas.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { criarMundo } from '../src/jogo/partida.ts';
import { lerCodigo } from './apoio/codigo.ts';
import { abrirBoteco, cameraSozinha, chegou, fazer, naBarra, vestir } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t);
const est = (p) => p.evaluate(() => { const g = window.boteco, m = g.mundo; return { t: m.t, tick: m.tick, sem: m.semente, ass: m.assinatura(), mapa: m.planta.nome, gente: m.pessoas.length, preparo: m.ajustes.preparo, busca: g.partida.procurando, eventos: g.partida.cronica.eventos.length, marcas: g.palco.marcasDeSangue }; });
const andar = (p, s) => p.evaluate((s) => { for (let i = Math.round(s * 60); i > 0; i--) window.boteco.partida.passo(); }, s);
/** Vai para um passo exato da rodada, parada. */
const irAoPasso = async (p, tick) => { await p.evaluate((t) => { window.boteco.partida.pausada = true; window.boteco.partida.irPara(t); }, tick); await chegou(p); };
const semTela = (rodada, tick) => { const m = criarMundo(rodada); while (m.tick < tick) { m.passo(); m.drenar(); } return m.assinatura(); };
const INTENSO = '#mapa=ladeira&rodada=5&moradores=120&letalidade=1.5&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=1.8&perigos=1';

async function abertura() {
  const p = await pagina(1600, 900, '#mapa=ladeira&rodada=8&moradores=120&preparo=0.25&perigos=1&transito=1');
  let e = await est(p); assert.equal(e.mapa, 'ladeira'); assert.equal(e.gente, 120); assert.equal(e.preparo, 0.25); assert.match(await p.textContent('#abertura-t'), /Tudo tranquilo/); ok('o endereço abre a ladeira, com 120 moradores e golpe rápido');
  await p.click('#iniciar'); assert.equal((await est(p)).mapa, 'ladeira'); for (const id of ['opcoes', 'achar', 'ficha', 'resumo']) assert.equal(await p.isVisible(`#${id}`), false, `${id} aberto sem pedir`); ok('começa limpo');
  await p.evaluate(() => { const g = window.boteco; g.mudar({ moradores: 40, ajustes: { ...g.partida.rodada.ajustes, preparo: 1 } }); }); e = await est(p); assert.equal(e.sem, 8); assert.equal(e.preparo, 1); assert.equal(e.gente, 40); assert.match(await p.evaluate(() => location.hash), /mapa=ladeira&rodada=8&moradores=40&perigos=1&transito=1$/); ok('ajustes e moradores repetem a mesma rodada com a troca feita');
  await p.close();
}

async function revisao() {
  const p = await pagina(1600, 900, INTENSO), rodada = lerCodigo(INTENSO).pedido.rodada;
  await p.click('#iniciar'); await andar(p, 62); await p.keyboard.press('Space');
  const a = await est(p), sangue = a.marcas; assert.equal(semTela(rodada, a.tick), a.ass);
  await irAoPasso(p, a.tick - 600); let e = await est(p); assert.equal(e.tick, a.tick - 600); assert.equal(e.eventos, a.eventos); assert.equal(e.ass, semTela(rodada, e.tick)); ok('voltar 10 s chega ao mesmo estado da rodada direta');
  await irAoPasso(p, e.tick + 1); assert.equal((await est(p)).tick, e.tick + 1); await irAoPasso(p, e.tick); assert.equal((await est(p)).ass, e.ass); ok('um passo para a frente e um para trás dão no mesmo');
  await irAoPasso(p, a.tick); e = await est(p); assert.equal(e.ass, a.ass); assert.equal(e.marcas, sangue); ok('voltar ao ponto de partida devolve o estado e as marcas do chão');
  await p.close();
}

/** O endereço com instante, que alguém pode ter guardado de uma versão anterior. */
async function instante() {
  const q = await pagina(1280, 720, `${INTENSO}&t=52.5&conf=1`); await q.click('#iniciar'); const t = await (await q.waitForFunction(() => !window.boteco.partida.procurando && window.boteco.mundo.t, null, { timeout: 90000 })).jsonValue(); assert.ok(t >= 52.48 && t < 54, `${t}`); ok('o endereço com instante abre direto no momento'); await q.close();
}

async function busca() {
  const p = await pagina(1600, 900, '#mapa=ladeira&rodada=8&moradores=120&preparo=0.25'); await p.click('#iniciar'); await andar(p, 30);
  const nome = await p.evaluate(() => window.boteco.mundo.pessoas[70].nome); await naBarra(p, '#procurar'); await p.fill('#nome', nome.toUpperCase()); assert.equal(await p.textContent('#achados li b'), nome); await p.screenshot({ path: pasta + 'achar.png' });
  await p.press('#nome', 'Enter'); await p.waitForTimeout(900); assert.equal(await p.textContent('#ficha b'), nome); assert.equal(await p.isVisible('#achar'), false);
  const longe = () => p.evaluate(() => { const g = window.boteco, q = g.mundo.pessoas[70], c = g.palco.camera.cam, v = c.position.clone().set(q.x, q.y + 0.8, q.z).project(c); return Math.hypot(v.x, v.y); });
  for (let i = 0; i < 10 && await longe() >= 0.35; i++) await p.waitForTimeout(500); assert.ok(await longe() < 0.35, `câmera longe de quem foi achado: ${await longe()}`); ok('achar pelo nome seleciona e segue: ' + nome);
  await p.close();
}

async function telas() {
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [1024, 768]]) {
    const p = await pagina(w, h, INTENSO); await p.click('#iniciar'); await andar(p, 40); await naBarra(p, '#procurar'); await p.fill('#nome', 'a'); await p.press('#nome', 'Enter'); if (await p.isVisible('#achar')) await naBarra(p, '#procurar');
    for (const [bot, jan] of [['ver-opcoes', 'opcoes'], ['procurar', 'achar']]) {
      await naBarra(p, `#${bot}`); await p.waitForTimeout(150);
      const r = await p.evaluate((j) => { const c = (i) => document.getElementById(i).getBoundingClientRect(), r = c(j), b = c('barra'); return { dentro: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= b.top + 1, lado: document.documentElement.scrollWidth <= innerWidth }; }, jan);
      if (jan !== 'achar') assert.equal(await p.evaluate((j) => { const a = document.getElementById('ficha').getBoundingClientRect(), b = document.getElementById(j).getBoundingClientRect(); return a.width > 0 && !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); }, jan), false, `ficha em cima de ${jan} em ${w}`);
      assert.ok(r.dentro && r.lado, `${jan} em ${w}×${h}: ${JSON.stringify(r)}`);
    }
    assert.ok(await p.evaluate(() => document.getElementById('barra').offsetHeight < 60), `a barra quebrou linha em ${w}`);
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#barra button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight); }).length), 0, 'botão da barra fora da tela');
    await p.screenshot({ path: `${pasta}bairro-${w}.png` }); await p.close();
  }
  ok('janelas e barra cabem em 1920, 1366, 1280 e 1024');
}

async function camera() {
  const p = await pagina(1600, 900, INTENSO + '&t=45'), cam = () => p.evaluate(() => { const c = window.boteco.palco.camera; return { x: c.alvo.x, z: c.alvo.z, zoom: c.zoom, auto: document.getElementById('camera-auto').getAttribute('aria-pressed') }; });
  await p.click('#iniciar'); await chegou(p); await cameraSozinha(p, false); await p.waitForTimeout(1500); const a = await cam(); assert.equal(a.auto, 'false'); await p.waitForTimeout(700); const c = await cam(); assert.ok(Math.abs(a.x - c.x) + Math.abs(a.zoom - c.zoom) < 0.01); ok('desligada, a câmera fica parada');
  await naBarra(p, '#camera-auto'); await p.waitForTimeout(2500); const d = await cam(); assert.equal(d.auto, 'true'); assert.ok(d.zoom > 1.5, `zoom ${d.zoom}`); await p.screenshot({ path: pasta + 'camera-auto.png' }); ok('ligada, aproxima da briga');
  await p.mouse.move(700, 400); await p.mouse.down(); await p.mouse.move(600, 380, { steps: 4 }); await p.mouse.up(); assert.equal((await cam()).auto, 'false'); await p.waitForTimeout(500); const f = await cam(); await p.waitForTimeout(500); const g = await cam(); assert.ok(Math.abs(f.x - g.x) + Math.abs(f.zoom - g.zoom) < 0.05); ok('arrastar devolve o controle na hora');
  await p.close();
}

async function turma() {
  const p = await pagina(1600, 900, '#mapa=ladeira&rodada=8&moradores=40&preparo=0.25');
  await p.fill('#nomes', '<img src=x onerror="document.title=1">\nZé da Live\nBia\nzé da live'); await p.click('#iniciar'); assert.match(await p.textContent('#nomes-aviso'), /^4 nomes/);
  const nomes = await p.evaluate(() => window.boteco.mundo.pessoas.map((q) => q.nome)); assert.equal(nomes.filter((n) => /^(<img|Zé da Live$|Bia$|zé da live 2$)/.test(n)).length, 4);
  await naBarra(p, '#procurar'); await p.fill('#nome', 'ze da'); const achados = await p.locator('#achados li b').allTextContents(); assert.deepEqual([...achados].sort(), ['Zé da Live', 'zé da live 2'].sort()); await p.press('#nome', 'Enter'); assert.equal(await p.textContent('#ficha b'), achados[0]); await p.keyboard.press('Escape');
  const ateOFim = () => p.evaluate(() => { const g = window.boteco; while (g.mundo.fase !== 'fim') g.partida.passo(); g.partida.passo(); }); await ateOFim(); await p.waitForTimeout(200);
  assert.ok(await p.isVisible('#resumo')); await p.click('#ver-bairro'); await naBarra(p, '#ver-opcoes'); await p.click('#soma summary'); assert.match(await p.textContent('#soma p'), /^1 rodada somada/); await p.evaluate(() => window.boteco.mudar({})); await ateOFim(); assert.match(await p.textContent('#soma p'), /^1 rodada somada/);
  assert.equal(await p.locator('img').count(), 0); assert.notEqual(await p.title(), '1'); await p.screenshot({ path: pasta + 'turma.png' }); ok('participantes entram como texto puro e a soma não conta a mesma rodada duas vezes');
  await p.click('#ver-bairro'); await naBarra(p, '#ver-opcoes');
  await p.click('#zerar'); assert.match(await p.textContent('#zerar'), /mesmo/); await p.click('#zerar'); assert.match(await p.textContent('#soma p'), /vão somando/); ok('zerar a soma pede confirmação');
  await p.close();
}

async function pixel() {
  const p = await pagina(1600, 900, INTENSO + '&t=48'); await p.click('#iniciar'); await chegou(p); await cameraSozinha(p, false); await p.evaluate(() => { const g = window.boteco, c = g.palco.camera; g.partida.pausada = true; c.focar(0, 10, 14); /* sempre o mesmo ponto, longe da beira: o degradê do fundo tem blocos próprios, presos à tela */ }); await p.waitForTimeout(1500);
  const alvo = await p.evaluate(() => { const g = window.boteco, q = g.mundo.pessoas.map((o) => { const v = g.palco.camera.alvo.clone().set(o.x, 0.9, o.z).project(g.palco.camera.cam); return { id: o.id, x: (v.x + 1) * 800, y: (1 - v.y) * 450 }; }).filter((o) => o.x > 300 && o.x < 1200 && o.y > 150 && o.y < 650); return q.sort((a, b) => Math.hypot(a.x - 750, a.y - 400) - Math.hypot(b.x - 750, b.y - 400))[0]; });
  const tudo = () => p.evaluate(() => { const g = window.boteco, m = g.mundo, c = g.palco.camera; return { tick: m.tick, ass: m.assinatura(), sem: m.semente, x: +c.alvo.x.toFixed(3), z: +c.alvo.z.toFixed(3), zoom: +c.zoom.toFixed(3), ficha: document.getElementById('ficha').hidden ? '' : document.querySelector('#ficha b').textContent, mortes: m.mortes.length, marcas: g.palco.marcasDeSangue, hash: location.hash, pausada: g.partida.pausada }; });
  /** Quantos blocos de n por n pixels têm uma cor só, no meio da tela. */
  const blocos = (n) => p.evaluate(async (n) => { const g = window.boteco, gl = g.palco.render.getContext(); g.palco.desenhar(0); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, u = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, u); let melhor = 0;
    for (let ox = 0; ox < n; ox++) for (let oy = 0; oy < n; oy++) { let igual = 0, tot = 0; for (let y = oy + n * 40; y < h - n * 41; y += n * 3) for (let x = ox + n * 40; x < w - n * 41; x += n * 3) { const c = (dx, dy) => { const i = ((y + dy) * w + x + dx) * 4; return u[i] * 65536 + u[i + 1] * 256 + u[i + 2]; }; tot++; if (c(0, 0) === c(n - 1, 0) && c(0, 0) === c(0, n - 1) && c(0, 0) === c(n - 1, n - 1)) igual++; } melhor = Math.max(melhor, igual / tot); } return melhor; }, n);
  assert.equal(await p.evaluate(() => window.boteco.palco.grossura), 'medio', 'abre em pixel art'); await vestir(p, 'original'); await p.mouse.click(alvo.x, alvo.y);
  for (let antes = NaN, x = 0; x !== antes; [antes, x] = [x, (await tudo()).x]) await p.waitForTimeout(400); // a câmera acaba de deslizar
  const a = await tudo(); assert.ok(a.ficha); await p.screenshot({ path: pasta + 'estilo-original.png' });
  await vestir(p, 'medio'); await p.waitForTimeout(150); assert.deepEqual(await tudo(), a); assert.ok((await blocos(3)) > 0.999, `blocos ${await blocos(3)}`); await p.screenshot({ path: pasta + 'estilo-pixel.png' });
  await vestir(p, 'original'); assert.deepEqual(await tudo(), a); assert.ok((await blocos(3)) < 0.98); await vestir(p, 'medio'); assert.deepEqual(await tudo(), a); ok('trocar o estilo com a rodada parada não muda tick, estado, câmera, seleção, marcas nem endereço');
  await p.keyboard.press('Escape'); await p.mouse.click(alvo.x, alvo.y); assert.equal((await tudo()).ficha, a.ficha); ok('o clique acerta a mesma pessoa nos dois estilos');
  await p.keyboard.press('Space'); await p.waitForTimeout(700); await p.keyboard.press('Space'); const d = await tudo(); assert.ok(d.tick > a.tick); assert.equal(d.ass, semTela(lerCodigo(INTENSO).pedido.rodada, d.tick)); ok('continuar em pixel art segue a mesma rodada da simulação sem tela');
  for (const [e, w, h, n] of [['medio', 1280, 720, 2], ['medio', 1111, 777, 2], ['grosso', 1920, 1080, 4], ['fino', 1920, 1080, 2], ['medio', 1920, 1080, 3]]) { await p.setViewportSize({ width: w, height: h }); await vestir(p, e); await p.waitForTimeout(150); const v = await p.evaluate(() => [window.boteco.palco.render.domElement.width, window.boteco.palco.render.domElement.height]); assert.deepEqual(v, [w, h]); assert.ok((await blocos(n)) > 0.999, `${e} ${w}: ${await blocos(n)}`); } ok('escala inteira em 1920, 1280 e numa janela torta');
  await p.mouse.move(900, 300); await p.mouse.wheel(0, -400); await p.waitForTimeout(500); assert.ok((await blocos(3)) > 0.999); await p.mouse.move(900, 400); await p.mouse.down(); await p.mouse.move(817, 371, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(400); assert.ok((await blocos(3)) > 0.999); ok('aproximar e arrastar mantêm os pixels inteiros');
  await p.close();
}

const partes = { abertura, revisao, instante, busca, camera, turma, telas, pixel }, quais = process.argv.slice(2);
await fazer(quais.length ? quais : Object.keys(partes), (n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; }));
assert.deepEqual(rede, []); assert.deepEqual(erros, []); ok('sem rede e sem erro no console');
await b.close();
