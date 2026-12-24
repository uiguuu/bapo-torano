// Abre o Ladeira-v6.html final como arquivo local no Edge e confere o quarteirão: abertura, revisão, código de teste, favoritos, busca e telas.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { criarMundo } from '../src/jogo/partida.ts';
import { lerCodigo } from '../src/jogo/codigo.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t);
const est = (p) => p.evaluate(() => { const g = window.boteco, m = g.mundo; return { t: m.t, tick: m.tick, sem: m.semente, ass: m.assinatura(), mapa: m.planta.nome, gente: m.pessoas.length, preparo: m.ajustes.preparo, busca: g.partida.procurando, eventos: g.partida.cronica.eventos.length, marcas: g.palco.marcasDeSangue }; });
const andar = (p, s) => p.evaluate((s) => { for (let i = Math.round(s * 60); i > 0; i--) window.boteco.partida.passo(); }, s);
const chegou = (p) => p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 60000 });
const semTela = (rodada, tick) => { const m = criarMundo(rodada); while (m.tick < tick) { m.passo(); m.drenar(); } return m.assinatura(); };
const INTENSO = '#mapa=quarteirao&rodada=5&moradores=120&letalidade=1.5&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=1.8&perigos=1';

async function abertura() {
  const p = await pagina(1600, 900, '#mapa=quarteirao&rodada=8&moradores=120&preparo=0.25&perigos=1&transito=1');
  let e = await est(p); assert.equal(e.mapa, 'quarteirao'); assert.equal(e.gente, 120); assert.equal(e.preparo, 0.25); ok('o endereço abre o quarteirão, com 120 moradores e golpe rápido');
  await p.click('#outro-lugar'); e = await est(p); assert.equal(e.mapa, 'boteco'); assert.equal(e.gente, 26); assert.equal(e.preparo, 1); ok('o boteco clássico está a um clique, com o tempo de golpe da versão 3');
  await p.click('#outro-lugar'); await p.click('#outro-lugar'); await p.click('#iniciar'); assert.equal((await est(p)).mapa, 'quarteirao');
  for (const id of ['diag', 'painel', 'momentos', 'achar', 'rever', 'ficha', 'recado']) assert.equal(await p.isVisible(`#${id}`), false, `${id} aberto sem pedir`); ok('começa limpo');
  await p.fill('#semente', '8'); await p.press('#semente', 'Enter'); await p.click('#ajustes'); await p.selectOption('#perfil', 'carregado');
  e = await est(p); assert.equal(e.sem, 8); assert.equal(e.preparo, 1); assert.match(await p.evaluate(() => location.hash), /mapa=quarteirao&rodada=8&moradores=120&perigos=1&transito=1$/);
  await p.selectOption('#perfil', 'intenso'); assert.equal((await est(p)).sem, 8); await p.selectOption('#moradores', '40'); assert.equal((await est(p)).gente, 40); await p.check('#rotas-novas'); assert.match(await p.evaluate(() => location.hash), /rotas=novas/); ok('perfil, moradores e rotas repetem a mesma rodada com a troca feita');
  await p.close();
}

async function revisao() {
  const p = await pagina(1600, 900, INTENSO), rodada = lerCodigo(INTENSO).pedido.rodada;
  await p.click('#iniciar'); await andar(p, 62); await p.keyboard.press('Space'); await p.click('#revisar'); await p.waitForTimeout(200);
  const a = await est(p), sangue = a.marcas;
  assert.equal(semTela(rodada, a.tick), a.ass);
  await p.click('#volta-10'); await chegou(p); let e = await est(p); assert.ok(Math.abs(a.t - e.t - 10) < 0.05, `voltou ${a.t - e.t}`); assert.equal(e.eventos, a.eventos); assert.equal(e.ass, semTela(rodada, e.tick)); ok('−10 s chega ao mesmo estado da rodada direta');
  await p.click('#passo-depois'); await chegou(p); assert.equal((await est(p)).tick, e.tick + 1); await p.click('#passo-antes'); await chegou(p); assert.equal((await est(p)).ass, e.ass); ok('um passo para a frente e um para trás dão no mesmo');
  await p.click('#evento-antes'); await chegou(p); const v = await est(p); assert.ok(v.t < e.t); await p.click('#evento-depois'); await chegou(p); assert.ok((await est(p)).t > v.t); ok('pula entre acontecimentos: ' + (await p.textContent('#momento')));
  await p.locator('#tempo').evaluate((i, t) => { i.value = String(t); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }, a.t); await chegou(p);
  e = await est(p); assert.equal(e.ass, a.ass); assert.equal(e.marcas, sangue); ok('voltar ao ponto de partida devolve o estado e as marcas do chão');
  await p.screenshot({ path: pasta + 'rever.png' });
  await p.click('#lance'); await p.waitForTimeout(1500); assert.match(await p.textContent('#momento'), /Repetindo/); await p.screenshot({ path: pasta + 'lance.png' });
  await p.waitForFunction(() => !window.boteco.revisao.repetindo, null, { timeout: 25000 }); await chegou(p); e = await est(p); assert.equal(e.ass, a.ass); assert.equal(await p.evaluate(() => window.boteco.partida.pausada && window.boteco.partida.velocidade === 1), true); ok('repetir lance mostra em câmera lenta e volta para onde estava, pausado');
  await p.close();
}

async function momentos() {
  const contexto = await pagina(1600, 900, INTENSO), p = contexto;
  await p.click('#iniciar'); await andar(p, 52.5); await p.keyboard.press('Space'); await p.click('#ver-momentos');
  const a = await est(p), codigo = await p.evaluate(() => window.boteco.codigo()); assert.match(codigo, /^BAPO-[\d.]+#mapa=quarteirao&rodada=5&/); assert.ok(!/Users|file:|[\\/]/.test(codigo));
  await p.fill('#nota', '<b>botijão</b> do bar'); await p.click('#guardar'); assert.equal(await p.locator('#guardados li').count(), 1); assert.equal(await p.textContent('#guardados b'), '<b>botijão</b> do bar');
  const [baixado] = await Promise.all([p.waitForEvent('download'), p.click('#exportar')]), arquivo = await baixado.path(), texto = readFileSync(arquivo, 'utf8'); assert.equal(JSON.parse(texto).favoritos.length, 1); assert.ok(!/Users/.test(texto));
  await p.click('#guardados .fechar'); assert.equal(await p.locator('#guardados li').count(), 0);
  await p.setInputFiles('#arquivo', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"oi":1}') }); await p.waitForFunction(() => /não é uma lista/.test(document.getElementById('momentos-aviso').textContent));
  await p.setInputFiles('#arquivo', { name: 'f.json', mimeType: 'application/json', buffer: Buffer.from(texto) }); await p.waitForFunction(() => document.querySelectorAll('#guardados li').length === 1); ok('favorito guarda, sai e volta por arquivo, com a anotação tratada como texto');
  // Abre e pausa dentro da página: com nove abertas, a resposta de um clique de fora demora segundos.
  await p.click('#nova'); await p.evaluate(() => new Promise((ok) => { document.querySelector('#guardados .abrir').click(); const ver = () => { if (window.boteco.partida.procurando) requestAnimationFrame(ver); else { document.getElementById('pausar').click(); ok(); } }; ver(); })); let e = await est(p); assert.equal(e.sem, 5); assert.ok(e.t >= a.t - 0.02 && e.t < a.t + 1.5, `${e.t}`); assert.equal(await p.isVisible('#recado'), false); ok('abrir um favorito cai no instante guardado');
  await p.fill('#codigo', 'qualquer coisa'); await p.click('#abrir-codigo'); assert.match(await p.textContent('#momentos-aviso'), /não parece um código/);
  await p.fill('#codigo', codigo.replace(/conf=\w+/, 'conf=1').replace(/BAPO-[\d.]+/, 'BAPO-3.9')); await p.click('#abrir-codigo'); await chegou(p); await p.waitForTimeout(150); assert.match(await p.textContent('#recado'), /não ficou igual|versão 3.9/); ok('código de outra versão ou com estado diferente avisa');
  await p.screenshot({ path: pasta + 'momentos.png' });
  await p.reload(); await p.waitForFunction(() => window.boteco); await p.click('#iniciar'); await p.click('#ver-momentos'); assert.equal(await p.locator('#guardados li').count(), 1); assert.equal(await p.locator('#escolhidas li').count(), ESCOLHIDAS.length); ok('favoritos continuam ao reabrir');
  await p.close();
  const q = await pagina(1280, 720, codigo.slice(codigo.indexOf('#'))); await q.click('#iniciar'); await chegou(q); e = await est(q); assert.ok(e.t >= a.t - 0.02 && e.t < a.t + 1.5); ok('o endereço com instante abre direto no momento'); await q.close();
}

async function busca() {
  const p = await pagina(1600, 900, '#mapa=quarteirao&rodada=8&moradores=120&preparo=0.25'); await p.click('#iniciar'); await andar(p, 30);
  const nome = await p.evaluate(() => window.boteco.mundo.pessoas[70].nome); await p.keyboard.press('b'); await p.fill('#nome', nome.toUpperCase()); assert.equal(await p.textContent('#achados li b'), nome); await p.screenshot({ path: pasta + 'achar.png' });
  await p.press('#nome', 'Enter'); await p.waitForTimeout(900); assert.equal(await p.textContent('#ficha b'), nome); assert.equal(await p.isVisible('#achar'), false);
  const longe = await p.evaluate(() => { const g = window.boteco, q = g.mundo.pessoas[70], v = g.palco.camera.cam.position.clone().set(q.x, 0, q.z).project(g.palco.camera.cam); return Math.hypot(v.x, v.y); }); assert.ok(longe < 0.35, `câmera longe de quem foi achado: ${longe}`); ok('achar pelo nome seleciona e segue: ' + nome);
  await p.keyboard.press('Escape'); await p.click('#diagnostico'); await p.click('#diag details:last-of-type summary'); await p.waitForTimeout(500); assert.match(await p.textContent('#numeros'), /Focos agora.*Presos no caminho/); await p.screenshot({ path: pasta + 'diag-bairro.png' });
  await p.locator('#acontecimentos button').first().click(); await chegou(p); assert.ok(await p.isVisible('#rever')); ok('acontecimento no diagnóstico abre a revisão');
  await p.close();
}

async function telas() {
  for (const [w, h] of [[1920, 1080], [1280, 720], [1024, 768]]) {
    const p = await pagina(w, h, INTENSO); await p.click('#iniciar'); await andar(p, 40); await p.click('#revisar'); await p.click('#procurar'); await p.fill('#nome', 'a'); await p.press('#nome', 'Enter'); if (await p.isVisible('#achar')) await p.click('#procurar');
    for (const [bot, jan] of [['ver-momentos', 'momentos'], ['ajustes', 'painel'], ['procurar', 'achar']]) {
      await p.click(`#${bot}`); await p.waitForTimeout(150);
      const r = await p.evaluate((j) => { const c = (i) => document.getElementById(i).getBoundingClientRect(), r = c(j), b = c('barra'), v = c('rever'); return { dentro: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= b.top + 1, rever: v.left >= 0 && v.right <= innerWidth && v.bottom <= b.top + 1, lado: document.documentElement.scrollWidth <= innerWidth }; }, jan);
      if (jan !== 'achar') assert.equal(await p.evaluate((j) => { const a = document.getElementById('ficha').getBoundingClientRect(), b = document.getElementById(j).getBoundingClientRect(); return a.width > 0 && !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); }, jan), false, `ficha em cima de ${jan} em ${w}`);
      assert.ok(r.dentro && r.rever && r.lado, `${jan} em ${w}×${h}: ${JSON.stringify(r)}`);
    }
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#barra button, #barra input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight); }).length), 0, 'botão da barra fora da tela');
    await p.screenshot({ path: `${pasta}bairro-${w}.png` }); await p.close();
  }
  ok('janelas e barra de revisão cabem em 1920, 1280 e 1024');
}

async function comparar() {
  const p = await pagina(1600, 900, '#mapa=quarteirao&rodada=7&moradores=120&preparo=0.25&perigos=1&transito=1'), hash = () => p.evaluate(() => location.hash); await p.click('#iniciar');
  await p.keyboard.press('j'); await chegou(p); let e = await est(p); const golpe = await p.evaluate(() => { const g = window.boteco, m = g.mundo, a = g.codigo(); let n = 0; while (m.tPrimeiroGolpe < 0 && n++ < 600) g.partida.passo(); return m.t; }); assert.ok(golpe - e.t > 2.5 && golpe - e.t < 3.4, `faltavam ${golpe - e.t}`); ok('“Até a briga” para 3 s antes do primeiro golpe');
  await p.keyboard.press('x'); await chegou(p); e = await est(p); assert.equal(e.preparo, 0.25); assert.match(await hash(), /contagio=2.6.*briga=1/); assert.equal(e.sem, 7); assert.ok(e.t > 10); assert.match(await p.textContent('#recado'), /^A: Briga da versão 6/); await p.keyboard.press('x'); await chegou(p); assert.match(await hash(), /contagio=2.6/); assert.doesNotMatch(await hash(), /briga=1/); ok('X alterna A e B na mesma rodada e cai no começo da briga');
  await p.click('#ajustes'); await p.selectOption('#perfil', 'intenso'); await p.fill('#lados .lado:nth-child(2) input', 'Meu caos <b>'); await p.click('#por-b'); await p.selectOption('#perfil', 'rapido'); await p.click('#lado-b'); await chegou(p); assert.match(await hash(), /fragilidade=2&/); assert.match(await p.textContent('#recado'), /Meu caos <b>/); assert.equal(await p.getAttribute('#lado-b', 'aria-pressed'), 'true');
  await p.waitForTimeout(300); await p.screenshot({ path: pasta + 'lados.png' }); await p.reload(); await p.waitForFunction(() => window.boteco); assert.equal(await p.inputValue('#lados .lado:nth-child(2) input'), 'Meu caos <b>'); ok('os lados têm nome, aceitam qualquer ajuste e continuam ao reabrir');
  await p.close();
}

async function camera() {
  const p = await pagina(1600, 900, INTENSO + '&t=45'), cam = () => p.evaluate(() => { const c = window.boteco.palco.camera; return { x: c.alvo.x, z: c.alvo.z, zoom: c.zoom, auto: document.getElementById('camera-auto').getAttribute('aria-pressed') }; });
  await p.click('#iniciar'); await chegou(p); const a = await cam(); assert.equal(a.auto, 'false'); await p.waitForTimeout(700); const c = await cam(); assert.ok(Math.abs(a.x - c.x) + Math.abs(a.zoom - c.zoom) < 0.01); ok('a câmera começa manual e parada');
  await p.keyboard.press('c'); await p.waitForTimeout(2500); const d = await cam(); assert.equal(d.auto, 'true'); assert.ok(d.zoom > 1.5, `zoom ${d.zoom}`); await p.screenshot({ path: pasta + 'camera-auto.png' }); ok('ligada, aproxima da briga');
  await p.mouse.move(700, 400); await p.mouse.down(); await p.mouse.move(600, 380, { steps: 4 }); await p.mouse.up(); assert.equal((await cam()).auto, 'false'); await p.waitForTimeout(500); const f = await cam(); await p.waitForTimeout(500); const g = await cam(); assert.ok(Math.abs(f.x - g.x) + Math.abs(f.zoom - g.zoom) < 0.05); ok('arrastar devolve o controle na hora');
  await p.close();
}

async function turma() {
  const p = await pagina(1600, 900, '#mapa=boteco&rodada=8'); await p.click('#iniciar'); await p.click('#ajustes'); await p.click('#participantes summary');
  await p.fill('#nomes', '<img src=x onerror="document.title=1">\nZé da Live\nBia\nzé da live'); await p.click('#usar-nomes'); assert.match(await p.textContent('#nomes-aviso'), /^4 participantes/);
  const nomes = await p.evaluate(() => window.boteco.mundo.pessoas.map((q) => q.nome)); assert.equal(nomes.filter((n) => /^(<img|Zé da Live$|Bia$|zé da live 2$)/.test(n)).length, 4);
  await p.click('#procurar'); await p.fill('#nome', 'ze da'); assert.equal(await p.locator('#achados li').count(), 2); await p.press('#nome', 'Enter'); assert.equal(await p.textContent('#ficha b'), 'Zé da Live'); await p.fill('#nome', '').catch(() => {}); await p.keyboard.press('Escape');
  await p.evaluate(() => { const g = window.boteco; while (g.mundo.fase !== 'fim') g.partida.passo(); g.partida.passo(); }); await p.waitForTimeout(200);
  assert.ok(await p.isVisible('#resumo')); await p.click('#soma summary'); assert.match(await p.textContent('#soma p'), /^1 rodada somada/); await p.click('#repetir'); await p.evaluate(() => { const g = window.boteco; while (g.mundo.fase !== 'fim') g.partida.passo(); }); assert.match(await p.textContent('#soma p'), /^1 rodada somada/);
  assert.equal(await p.locator('img').count(), 0); assert.notEqual(await p.title(), '1'); await p.screenshot({ path: pasta + 'turma.png' }); ok('participantes entram como texto puro e a soma não conta a mesma rodada duas vezes');
  await p.click('#zerar'); assert.match(await p.textContent('#zerar'), /mesmo/); await p.click('#zerar'); assert.match(await p.textContent('#soma p'), /vão somando/); ok('zerar a soma pede confirmação');
  await p.keyboard.press('Escape'); await p.locator('#tela').focus(); await p.keyboard.press('h'); for (const id of ['barra', 'painel', 'rever', 'diag']) assert.equal(await p.isVisible(`#${id}`), false); await p.waitForTimeout(200); await p.screenshot({ path: pasta + 'limpo.png' }); await p.keyboard.press('h'); assert.ok(await p.isVisible('#barra')); ok('H esconde os controles e traz de volta');
  await p.close();
}

async function pixel() {
  const p = await pagina(1600, 900, INTENSO + '&t=48'); await p.click('#iniciar'); await chegou(p); await p.evaluate(() => { const g = window.boteco, c = g.palco.camera; g.partida.pausada = true; c.zoomDes = c.zoom = c.altura / 14; }); await p.waitForTimeout(1500);
  const alvo = await p.evaluate(() => { const g = window.boteco, q = g.mundo.pessoas.map((o) => { const v = g.palco.camera.alvo.clone().set(o.x, 0.9, o.z).project(g.palco.camera.cam); return { id: o.id, x: (v.x + 1) * 800, y: (1 - v.y) * 450 }; }).filter((o) => o.x > 300 && o.x < 1200 && o.y > 150 && o.y < 650); return q.sort((a, b) => Math.hypot(a.x - 750, a.y - 400) - Math.hypot(b.x - 750, b.y - 400))[0]; });
  const tudo = () => p.evaluate(() => { const g = window.boteco, m = g.mundo, c = g.palco.camera; return { tick: m.tick, ass: m.assinatura(), sem: m.semente, x: c.alvo.x, z: +c.alvo.z.toFixed(3), zoom: +c.zoom.toFixed(3), ficha: document.getElementById('ficha').hidden ? '' : document.querySelector('#ficha b').textContent, mortes: m.mortes.length, marcas: g.palco.marcasDeSangue, hash: location.hash, pausada: g.partida.pausada }; });
  /** Quantos blocos de n por n pixels têm uma cor só, no meio da tela. */
  const blocos = (n) => p.evaluate(async (n) => { const g = window.boteco, gl = g.palco.render.getContext(); g.palco.desenhar(g.mundo, 0, false); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, u = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, u); let melhor = 0;
    for (let ox = 0; ox < n; ox++) for (let oy = 0; oy < n; oy++) { let igual = 0, tot = 0; for (let y = oy + n * 40; y < h - n * 41; y += n * 3) for (let x = ox + n * 40; x < w - n * 41; x += n * 3) { const c = (dx, dy) => { const i = ((y + dy) * w + x + dx) * 4; return u[i] * 65536 + u[i + 1] * 256 + u[i + 2]; }; tot++; if (c(0, 0) === c(n - 1, 0) && c(0, 0) === c(0, n - 1) && c(0, 0) === c(n - 1, n - 1)) igual++; } melhor = Math.max(melhor, igual / tot); } return melhor; }, n);
  assert.equal(await p.inputValue('#estilo'), 'medio', 'a versão 6 abre em pixel art'); await p.keyboard.press('o'); assert.equal(await p.inputValue('#estilo'), 'original'); await p.mouse.click(alvo.x, alvo.y); const a = await tudo(); assert.ok(a.ficha); await p.screenshot({ path: pasta + 'estilo-original.png' });
  await p.click('#ajustes'); await p.selectOption('#estilo', 'medio'); await p.waitForTimeout(150); assert.deepEqual(await tudo(), a); assert.ok((await blocos(3)) > 0.999, `blocos ${await blocos(3)}`); await p.click('#ajustes'); await p.screenshot({ path: pasta + 'estilo-pixel.png' });
  await p.keyboard.press('o'); assert.deepEqual(await tudo(), a); assert.ok((await blocos(3)) < 0.98); await p.keyboard.press('o'); assert.deepEqual(await tudo(), a); ok('trocar o estilo com a rodada parada não muda tick, estado, câmera, seleção, marcas nem endereço');
  await p.keyboard.press('Escape'); await p.mouse.click(alvo.x, alvo.y); assert.equal((await tudo()).ficha, a.ficha); ok('o clique acerta a mesma pessoa nos dois estilos');
  await p.keyboard.press('Space'); await p.waitForTimeout(700); await p.keyboard.press('Space'); const d = await tudo(); assert.ok(d.tick > a.tick); assert.equal(d.ass, semTela(lerCodigo(INTENSO).pedido.rodada, d.tick)); ok('continuar em pixel art segue a mesma rodada da simulação sem tela');
  for (const [e, w, h, n] of [['medio', 1280, 720, 2], ['medio', 1111, 777, 2], ['grosso', 1920, 1080, 4], ['fino', 1920, 1080, 2], ['medio', 1920, 1080, 3]]) { await p.setViewportSize({ width: w, height: h }); await p.click('#ajustes'); await p.selectOption('#estilo', e); await p.click('#ajustes'); await p.waitForTimeout(150); const v = await p.evaluate(() => [window.boteco.palco.render.domElement.width, window.boteco.palco.render.domElement.height]); assert.deepEqual(v, [w, h]); assert.ok((await blocos(n)) > 0.999, `${e} ${w}: ${await blocos(n)}`); } ok('escala inteira em 1920, 1280 e numa janela torta');
  await p.mouse.move(900, 300); await p.mouse.wheel(0, -400); await p.waitForTimeout(500); assert.ok((await blocos(3)) > 0.999); await p.mouse.move(900, 400); await p.mouse.down(); await p.mouse.move(817, 371, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(400); assert.ok((await blocos(3)) > 0.999); ok('aproximar e arrastar mantêm os pixels inteiros');
  await p.reload(); await p.waitForFunction(() => window.boteco); assert.equal(await p.inputValue('#estilo'), 'medio'); assert.equal(await p.evaluate(() => window.boteco.palco.grossura), 'medio'); ok('a escolha continua ao reabrir'); await p.close();
}

const partes = { abertura, revisao, momentos, busca, comparar, camera, turma, telas, pixel }, quais = process.argv.slice(2);
await Promise.all((quais.length ? quais : Object.keys(partes)).map((n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; })));
assert.deepEqual(rede, []); assert.deepEqual(erros, []); ok('sem rede e sem erro no console');
await b.close();
