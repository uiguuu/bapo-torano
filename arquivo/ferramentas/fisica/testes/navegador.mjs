// Valida o Laboratorio.html final num Edge de verdade: arquivo local, rede desligada, mouse, teclado e toque reais.
// Uso: node testes/navegador.mjs [parte]. Partes: cenas, controles, ponteiro, telas, pasta. Sem parte, roda todas ao mesmo tempo.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { abrir } from './abrir.mjs';
const CENAS = ['escadaria', 'pilhas', 'prateleiras', 'vidraca', 'parede', 'batida', 'incendio'], parte = process.argv[2];
mkdirSync(new URL('../saidas/', import.meta.url), { recursive: true });
let falhas = 0;
const caso = async (nome, f) => { try { await f(); console.log('ok   ', nome); } catch (e) { falhas++; console.log('FALHA', nome, '\n      ', String(e.message ?? e).split('\n').slice(0, 6).join('\n       ')); } };
const estado = (p) => p.evaluate(() => { const l = window.lab, m = l.sessao.mundo; return { passo: m.passo, pausado: l.pausado, ritmo: l.ritmo, cena: location.hash.slice(1), disparou: l.sessao.disparou, soltos: m.soltos, corpos: m.corpos.length, sao: m.sao(), ass: m.assinatura(), n: l.sessao.anotados.length, yaw: l.palco.camera.yawDes, alt: l.palco.camera.alturaDes }; });
/** Onde clicar para acertar um corpo que satisfaz o filtro: varre a tela e pergunta ao próprio laboratório o que há ali. */
const achar = (p, filtro) => p.evaluate((f) => { const l = window.lab, ok = new Function('c', 'd', `return ${f}`); for (let y = 90; y < innerHeight - 110; y += 6) for (let x = 250; x < innerWidth - 290; x += 6) { if (document.elementFromPoint(x, y)?.id !== 'tela') continue; const r = l.palco.camera.raio(x, y), m = l.sessao.mirar(r.o, r.d); if (m && ok(m.dono.corpo, m.dono)) { const r2 = l.palco.camera.raio(x + 5, y + 5), m2 = l.sessao.mirar(r2.o, r2.d); if (m2?.dono.corpo === m.dono.corpo) return { x: x + 3, y: y + 3, id: m.dono.corpo.id }; } } return null; }, filtro);
const ferr = (p, nome) => p.click(`#mao button:text-is("${nome}")`);

const PARTES = {
  async cenas() {
    const { b, p, erros, rede } = await abrir();
    for (const c of CENAS) await caso(`${c}: abre, dispara, reinicia e repete igual`, async () => {
      await p.click(`[data-cena=${c}]`); await p.evaluate(() => { window.lab.manual = true; });
      const zero = await p.evaluate(() => { window.lab.reiniciar(); return window.lab.sessao.mundo.assinatura(); });
      const [um, volta, dois, sao] = await p.evaluate(() => { const l = window.lab; l.avancar(10); l.disparar(); for (let i = 0; i < 24; i++) l.avancar(6); const a = l.sessao.mundo.assinatura(); l.repetir(); const v = l.sessao.mundo.assinatura(); for (let i = 0; i < 77; i++) l.avancar(2); return [a, v, l.sessao.mundo.assinatura(), l.sessao.mundo.sao()]; });
      assert.equal(volta, zero, 'o recomeço difere do começo'); assert.notEqual(um, zero, 'nada mudou com o evento'); assert.equal(dois, um, 'a repetição terminou diferente'); assert.ok(sao);
      await p.evaluate(() => { window.lab.manual = false; });
    });
    await caso('sem erro no console e sem pedido de rede', () => { assert.deepEqual(erros, []); assert.deepEqual(rede, []); });
    await b.close();
  },

  async controles() {
    const { b, p, erros } = await abrir({ hash: 'pilhas' }), e = () => estado(p), espera = (ms) => p.waitForTimeout(ms);
    await caso('disparar, pausar, passo e continuar pelos botões', async () => {
      await p.click('#disparar'); await espera(200); assert.ok((await e()).disparou); await p.click('#pausar'); const a = await e(); await espera(200); assert.equal((await e()).passo, a.passo); assert.ok(a.pausado); assert.ok(await p.isVisible('#aviso'));
      await p.click('#passo'); await p.click('#passo'); assert.equal((await e()).passo, a.passo + 2); await p.click('#pausar'); await espera(200); assert.ok((await e()).passo > a.passo + 2); assert.ok(!(await p.isVisible('#aviso')));
    });
    await caso('câmera lenta anda na proporção certa', async () => {
      const anda = async (nome) => { await p.click(`#ritmo button:text-is("${nome}")`); const [a, t] = [await e(), Date.now()]; await espera(1200); return ((await e()).passo - a.passo) / ((Date.now() - t) / 1000 * 60); };
      const [n, m, d] = [await anda('1×'), await anda('½'), await anda('⅒')]; assert.ok(n > 0.85 && n < 1.1, `1× deu ${n}`); assert.ok(Math.abs(m - 0.5) < 0.08, `½ deu ${m}`); assert.ok(Math.abs(d - 0.1) < 0.04, `⅒ deu ${d}`); await p.click('#ritmo button:text-is("1×")');
    });
    await caso('teclado: espaço, ponto, R, T, Enter, Q, F, D e números', async () => {
      await p.click('#reiniciar'); await p.focus('#tela'); await p.keyboard.press(' '); const a = await e(); assert.ok(a.pausado); await p.keyboard.press('.'); assert.equal((await e()).passo, a.passo + 1);
      await p.keyboard.press('Enter'); const g = await e(); assert.ok(g.disparou && !g.pausado); await p.keyboard.press('r'); assert.ok(!(await e()).disparou); await p.keyboard.press('t'); await espera(700); assert.ok((await e()).disparou, 'T refaz o disparo');
      const y = (await e()).yaw; await p.keyboard.press('q'); assert.ok(Math.abs((await e()).yaw - y + Math.PI / 4) < 1e-6); await p.keyboard.press('c');
      await p.keyboard.press('f'); assert.equal(await p.getAttribute('#seguir', 'aria-pressed'), 'true'); await p.keyboard.press('f'); await p.keyboard.press('d'); assert.ok(await p.isVisible('#diag')); await p.keyboard.press('3'); assert.equal(await p.getAttribute('#mao button:text-is("Jogar bola")', 'aria-pressed'), 'true'); await p.keyboard.press('1');
    });
    await caso('painel de desempenho mostra números', async () => { await espera(500); const t = await p.innerText('#diag'); for (const x of ['Quadros por segundo', 'Corpos soltos / limite', 'Colisores / juntas']) assert.ok(t.includes(x)); assert.ok(!/NaN|undefined|Infinity/.test(t), t); });
    await caso('mudar ajuste recomeça a cena; voltar ao padrão desfaz', async () => {
      const a = await e(), i = p.locator('#ajustes > form input[type=range]').first(), v = await i.inputValue(); await i.focus(); await p.keyboard.press('End'); const m = await e(); assert.notEqual(m.ass, a.ass); assert.ok(m.passo < 30); await p.keyboard.press('r'); assert.ok((await e()).passo < 10, 'R vale com o foco no ajuste'); await p.click('#padrao'); assert.equal(await p.locator('#ajustes > form input[type=range]').first().inputValue(), v);
    });
    await caso('limite de corpos, gravidade, pixel art e formas de colisão', async () => {
      await p.click('[data-cena=parede]'); await p.click('#avancado summary'); const f = (n) => p.locator('#avancado label', { hasText: n }).locator('input, select');
      await f('Limite').focus(); await p.keyboard.press('Home'); assert.equal(await p.evaluate(() => window.lab.sessao.mundo.o.limite), 100); await p.click('#disparar'); await espera(1500); const m = await e(); assert.ok(m.soltos <= 112, `${m.soltos} corpos`);
      await f('Visual').selectOption('1'); await espera(150);
      // O clique tem de acertar o que se vê: a cor na tela, no centro da cabeça de quem está em pé, é o rosa do Bapinho também em pixel art.
      await p.click('[data-cena=pilhas]'); await espera(400); const q = await p.evaluate(() => { const l = window.lab, c = l.sessao.mundo.bonecos[0].partes.cabeca; return l.palco.camera.naTela({ x: c.p.x, y: c.p.y + 0.3, z: c.p.z }); });
      const cor = await p.evaluate(async ({ b64, x, y }) => { const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const n = (dx, dy) => [...g.getImageData(Math.round(x + dx), Math.round(y + dy), 1, 1).data]; return [n(0, 0), n(0, 14), n(-14, 0), n(14, 0)]; }, { b64: (await p.screenshot()).toString('base64'), ...q }); assert.ok(cor.every(([r, g, b]) => r > 120 && r > g * 1.6 && b > g), `fora do lugar: ${JSON.stringify(cor)}`);
      await p.click('[data-cena=parede]'); await p.click('#disparar'); await espera(900); await p.screenshot({ path: 'saidas/pixel.png' }); assert.ok(await p.evaluate(() => window.lab.palco.emPixel)); await f('formas de colisão').check(); await espera(150); await p.screenshot({ path: 'saidas/colisores.png' }); await f('formas de colisão').uncheck(); await f('Visual').selectOption('0');
    });
    await caso('sem erro no console', () => assert.deepEqual(erros, [])); await b.close();
  },

  async ponteiro() {
    const { b, p, erros } = await abrir({ hash: 'pilhas' }), e = () => estado(p), espera = (ms) => p.waitForTimeout(ms), pos = (id) => p.evaluate((i) => { const c = window.lab.sessao.mundo.corpos.find((x) => x.id === i); return c && { ...c.p }; }, id); await espera(500);
    await caso('arrastar levanta um objeto e soltar larga', async () => {
      const a = await achar(p, 'c.rb.isDynamic() && !c.boneco'); assert.ok(a); const antes = await pos(a.id); await p.mouse.move(a.x, a.y); await p.mouse.down(); assert.ok(await p.evaluate(() => !!window.lab.sessao.preso)); await p.mouse.move(a.x - 40, a.y - 130, { steps: 12 }); await espera(500);
      const d = await pos(a.id); assert.ok(d.y > antes.y + 0.3, `subiu de ${antes.y} para ${d.y}`); await p.mouse.up(); assert.ok(await p.evaluate(() => !window.lab.sessao.preso)); await espera(900); assert.ok((await pos(a.id)).y < d.y - 0.2);
    });
    await caso('pegar um Bapinho em pé o desequilibra, e repetir refaz o arrasto igual', async () => {
      await p.click('[data-cena=escadaria]'); await espera(400); const a = await achar(p, 'c.boneco && c.boneco.emPe'); assert.ok(a); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 90, a.y - 60, { steps: 15 }); await espera(300); await p.mouse.up(); await espera(300);
      const r = await p.evaluate(() => { const l = window.lab; l.manual = true; const n = l.sessao.mundo.passo, s = l.sessao.mundo.assinatura(), caiu = l.sessao.mundo.bonecos.some((x) => !x.emPe); l.repetir(); l.avancar(n); const t = l.sessao.mundo.assinatura(); l.manual = false; return { s, t, caiu }; }); assert.ok(r.caiu); assert.equal(r.t, r.s);
    });
    await caso('empurrar, jogar bola e explodir', async () => {
      await p.click('[data-cena=pilhas]'); await espera(300); await ferr(p, 'Empurrar'); let a = await achar(p, 'c.rb.isDynamic() && !c.boneco'), q = await pos(a.id); await p.mouse.click(a.x, a.y); await espera(400); let d = await pos(a.id); assert.ok(Math.hypot(d.x - q.x, d.z - q.z) > 0.1);
      const n = (await e()).corpos; await ferr(p, 'Jogar bola'); a = await achar(p, 'c.rb.isDynamic()'); await p.mouse.click(a.x, a.y); await espera(100); assert.equal((await e()).corpos, n + 1);
      await p.click('#reiniciar'); await espera(200); await ferr(p, 'Explodir'); a = await achar(p, 'c.rb.isDynamic() && !c.boneco'); q = await pos(a.id); await p.mouse.click(a.x, a.y); await espera(400); d = await pos(a.id); assert.ok(!d || Math.hypot(d.x - q.x, d.y - q.y, d.z - q.z) > 0.3);
    });
    await caso('acender com o isqueiro e apagar', async () => {
      await p.click('[data-cena=incendio]'); await espera(300); await ferr(p, 'Isqueiro'); const a = await achar(p, 'c.brasa && !c.boneco'); assert.ok(a); await p.mouse.click(a.x, a.y); await espera(1200); assert.ok(await p.evaluate(() => window.lab.sessao.mundo.fogo.acesos) > 0, 'não pegou fogo');
      await ferr(p, 'Apagar'); await p.mouse.move(a.x - 30, a.y - 10); await p.mouse.down(); for (let i = 0; i < 3; i++) await p.mouse.move(a.x + (i % 2 ? -50 : 50), a.y + 10, { steps: 10 }); await p.mouse.up(); await espera(200); assert.equal(await p.evaluate(() => window.lab.sessao.mundo.fogo.acesos), 0);
    });
    await caso('girar no fundo, deslizar com o botão direito e roda do mouse', async () => {
      await ferr(p, 'Pegar'); const a = await e(); await p.mouse.move(700, 60); await p.mouse.down(); await p.mouse.move(800, 90, { steps: 4 }); await p.mouse.up(); const g = await e(); assert.ok(Math.abs(g.yaw - a.yaw) > 0.3); await p.mouse.wheel(0, -400); await espera(60); assert.ok((await e()).alt < g.alt);
      const x = await p.evaluate(() => window.lab.palco.camera.alvoDes.x); await p.mouse.move(700, 60); await p.mouse.down({ button: 'right' }); await p.mouse.move(600, 60, { steps: 4 }); await p.mouse.up({ button: 'right' }); assert.notEqual(await p.evaluate(() => window.lab.palco.camera.alvoDes.x), x);
    });
    await caso('sem erro no console', () => assert.deepEqual(erros, [])); await b.close();
    await caso('toque: um dedo arrasta, dois dedos aproximam', async () => {
      const t = await abrir({ hash: 'pilhas', largura: 390, altura: 844, toque: true }), c = await t.p.context().newCDPSession(t.p), m = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); await t.p.waitForTimeout(400);
      const alt = () => t.p.evaluate(() => window.lab.palco.camera.alturaDes), a = await alt(); await m('touchStart', [[150, 200]]); await m('touchStart', [[150, 200], [240, 200]]); for (let i = 1; i <= 5; i++) await m('touchMove', [[150 - i * 10, 200], [240 + i * 10, 200]]); await m('touchEnd', []); assert.ok(await alt() < a * 0.8, `${a} → ${await alt()}`); assert.deepEqual(t.erros, []); await t.b.close();
    });
  },

  async telas() {
    await Promise.all([[1920, 1080], [1366, 768], [1024, 768], [820, 1180], [390, 844], [844, 390]].map(([w, h]) => caso(`tela ${w}×${h}: nada cortado nem sobreposto`, async () => {
      const { b, p, erros } = await abrir({ hash: 'batida', largura: w, altura: h }); await p.click('#disparar'); await p.waitForTimeout(700); if (w > 640) await p.click('#ver-diag'); await p.waitForTimeout(350); await p.screenshot({ path: `saidas/tela-${w}x${h}.png` });
      const r = await p.evaluate(() => { const q = (s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return e.hidden || !r.width ? null : { s, e: r.left, t: r.top, d: r.right, b: r.bottom }; }; const l = ['#cenas', '#ajustes', '#diag', '#barra'].map(q).filter(Boolean), ruim = []; for (const a of l) { if (a.e < 0 || a.t < 0 || a.d > innerWidth + 0.5 || a.b > innerHeight + 0.5) ruim.push(`${a.s} sai da tela`); for (const c of l) if (a.s < c.s && a.e < c.d && c.e < a.d && a.t < c.b && c.t < a.b) ruim.push(`${a.s} cobre ${c.s}`); } for (const x of document.querySelectorAll('#barra button')) { const r = x.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || x.scrollWidth > x.clientWidth + 1) ruim.push(`botão ${x.textContent} cortado`); } return ruim; });
      await b.close(); assert.deepEqual(r, []); assert.deepEqual(erros, []);
    })));
  },

  async pasta() {
    await caso('servido de uma subpasta, como no GitHub Pages, sem nenhum outro arquivo', async () => {
      const pedidos = [], s = createServer((q, r) => { pedidos.push(q.url); if (q.url === '/projeto/fisica/Laboratorio.html') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(readFileSync(new URL('../Laboratorio.html', import.meta.url))); } else { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1'); await new Promise((k) => s.once('listening', k));
      const { b, p, erros } = await abrir({ url: `http://127.0.0.1:${s.address().port}/projeto/fisica/Laboratorio.html`, hash: 'vidraca', offline: false }); await p.click('#disparar'); await p.waitForTimeout(800); assert.ok((await estado(p)).sao); assert.deepEqual(erros, []); assert.deepEqual(pedidos, ['/projeto/fisica/Laboratorio.html']); await b.close(); s.close();
    });
  },
};

if (parte) { await PARTES[parte](); process.exitCode = falhas ? 1 : 0; }
else {
  const fins = await Promise.all(Object.keys(PARTES).map((k) => new Promise((ok) => { let t = ''; const f = spawn(process.execPath, [process.argv[1], k]); f.stdout.on('data', (d) => { t += d; }); f.stderr.on('data', (d) => { t += d; }); f.on('close', (c) => { console.log(`— ${k}\n${t}`); ok(c); }); })));
  process.exitCode = fins.some(Boolean) ? 1 : 0;
}
