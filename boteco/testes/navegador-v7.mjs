// Confere no Edge o que a versão 7 trouxe: câmera parada e balanço no zero, motoristas na tela, voltar no tempo, uma rodada inteira e o arquivo aberto direto e de um subcaminho. Uso: node testes/navegador-v7.mjs [partes]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { criarMundo } from '../src/jogo/partida.ts';
import { abrirBoteco, cameraSozinha, chegou, fazer, LENTO, naBarra, vestir } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';

const pasta = fileURLToPath(new URL('../resultados/v11/testes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t);
const comecar = async (p) => { await p.click('#iniciar'); await chegou(p); await cameraSozinha(p, false); };
/** Maior desvio de um ponto fixo do chão enquanto alguém pede impulso em todo quadro. */
const balanco = (p, quadros = 90) => p.evaluate(async (n) => { const g = window.boteco, c = g.palco.camera.cam, v = c.position.clone(), ponto = () => { v.set(0, 0, 8).project(c); return [v.x * innerWidth / 2, v.y * innerHeight / 2]; }, a = ponto(); let maior = 0; for (let i = 0; i < n; i++) { g.palco.impulso.pedir(1); await new Promise(requestAnimationFrame); const q = ponto(); maior = Math.max(maior, Math.hypot(q[0] - a[0], q[1] - a[1])); } return maior; }, quadros);

async function camera() {
  const p = await pagina(1280, 720, ladeira(2, 12)); await comecar(p); await naBarra(p, '#pausar'); await p.waitForTimeout(700);
  for (const estilo of ['medio', 'original']) for (const metros of [4, 14]) {
    await vestir(p, estilo); await p.evaluate((metros) => { window.boteco.palco.camera.focar(0, 8, metros); window.boteco.palco.impulso.intensidade = 1; window.boteco.palco.impulso.limpar(); }, metros); await p.waitForTimeout(1300 * LENTO);
    const v = await balanco(p); assert.ok(v > 2 && v < 6.6, `${estilo} a ${metros} m: ${v.toFixed(2)} px`);
  } ok('com o balanço no máximo, um impulso fica abaixo de 7 px, de perto e de longe, nos dois estilos');
  await p.evaluate(() => { window.boteco.palco.impulso.intensidade = 0; localStorage.setItem('bapo.visual-7', '{"impulso":0}'); }); await p.waitForTimeout(300); assert.equal(await balanco(p), 0); await p.reload(); await p.waitForFunction(() => window.boteco); assert.equal(await p.evaluate(() => window.boteco.palco.impulso.intensidade), 0); await comecar(p); await naBarra(p, '#pausar'); await p.waitForTimeout(3500 * LENTO); /* desde a versão 10 a câmera sai das mesas do início e desliza até a cena; só depois dá para medir balanço */ assert.equal(await balanco(p), 0); ok('balanço no zero: a câmera não se mexe nem um pixel, e quem já tinha escolhido isso na versão 8 continua sem balanço'); await p.close();
  const c = await b.newContext({ reducedMotion: 'reduce' }), q = await c.newPage(); await q.goto(new URL('../../Ladeira-v11.html', import.meta.url).href); await q.waitForFunction(() => window.boteco); assert.equal(await q.evaluate(() => window.boteco.palco.impulso.intensidade), 0); await c.close(); ok('quem pede menos movimento no sistema já abre sem balanço');
}
async function motoristas() {
  const p = await pagina(1280, 720, ladeira(2, 11)); await comecar(p); await p.evaluate(() => { const g = window.boteco; g.partida.pausada = true; while (g.mundo.t < 16) g.avancar(1 / 60); });
  const quem = await p.evaluate(() => { const g = window.boteco, m = g.mundo, c = m.carros.find((c) => c.estado === 'andando' && c.x > -18 && c.x < 18 && c.lugares[0] >= 0 && m.pessoas[c.lugares[0]].carona.fase === 'dentro'); g.palco.camera.focar(c.x, c.z, 5); return { id: c.lugares[0], nome: m.pessoas[c.lugares[0]].nome }; }); await p.waitForTimeout(1400);
  const onde = await p.evaluate((id) => { const g = window.boteco, a = g.mundo.pessoas[id], c = g.palco.camera.cam, v = c.position.clone().set(a.x, a.y + 0.45, a.z).project(c); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, quem.id);
  await p.mouse.click(...onde); await p.waitForTimeout(300); const ficha = await p.innerText('#ficha'); assert.match(ficha, new RegExp(quem.nome)); assert.match(ficha, /Ao volante/); await p.screenshot({ path: `${pasta}ao-volante.png` }); ok(`dá para clicar em quem dirige: ${quem.nome}, "Ao volante"`);
  await p.close();
}
/** Vai e volta no tempo com gente nos carros e explosão no caminho. O estado tem de ser o mesmo da simulação sem tela. */
async function tempo() {
  const p = await pagina(1280, 720, ladeira(136, 68)); await comecar(p); const ate = (t) => p.evaluate(async (t) => { const g = window.boteco; g.partida.pausada = true; while (g.mundo.t < t) { for (let i = 0; i < 6; i++) g.avancar(1 / 60); await new Promise(requestAnimationFrame); } return [g.mundo.tick, g.mundo.assinatura()]; }, t);
  const [tick, a] = await ate(77), r = await p.evaluate(() => window.boteco.partida.rodada), m = criarMundo(r); while (m.tick < tick) { m.passo(); m.drenar(); } assert.equal(a, m.assinatura()); assert.ok(m.contagem.explosoes >= 3 && m.contagem.embarques > 0, `${m.contagem.explosoes} explosões`);
  await p.evaluate(() => window.boteco.irPara(70)); await chegou(p); const [t2, b2] = await p.evaluate(async (tick) => { const g = window.boteco; g.partida.pausada = true; while (g.mundo.tick < tick) g.avancar(1 / 60); return [g.mundo.tick, g.mundo.assinatura()]; }, tick); assert.deepEqual([t2, b2], [tick, a]); ok('voltar no tempo e assistir de novo, com motoristas e explosões em cadeia, dá no mesmo');
  const manchas = await p.evaluate(() => window.boteco.palco.efeitos.explosao.chao.marcas); assert.ok(manchas >= 3); await p.evaluate(() => window.boteco.mudar({})); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => window.boteco.palco.efeitos.explosao.chao.marcas), 0); assert.equal(await p.evaluate(() => window.boteco.mundo.pessoas.every((x) => x.vida === 100)), true); ok('recomeçar limpa manchas, pedaços e carros queimados'); await p.close();
}
/** Uma rodada inteira com a câmera automática andando em cada quadro, até o resultado, e a rodada seguinte. */
async function inteira() {
  const p = await pagina(1280, 720, ladeira(5)); await p.click('#iniciar'); await cameraSozinha(p, true);
  const andar = () => p.evaluate(async () => {
    const g = window.boteco; for (let i = 0; i < 40 && g.mundo.fase !== 'fim'; i++) { for (let n = 0; n < 10 && g.mundo.fase !== 'fim'; n++) g.partida.passo(); await new Promise(requestAnimationFrame); }
    if (g.mundo.fase !== 'fim') return false; g.partida.passo(); return true;
  });
  while (!await andar()); await p.waitForTimeout(300);
  const [a, tick, r] = await p.evaluate(() => { const { mundo, partida } = window.boteco; return [mundo.assinatura(), mundo.tick, partida.rodada]; }), m = criarMundo(r); while (m.tick < tick) { m.passo(); m.drenar(); }
  assert.equal(a, m.assinatura()); assert.ok(await p.isVisible('#resumo')); ok('rodada completa com a câmera automática termina igual à simulação sem tela');
  await p.click('#mais-uma'); await chegou(p); assert.deepEqual(await p.evaluate(() => { const g = window.boteco; return [g.mundo.t < 1, g.mundo.mortes.length, g.palco.marcasDeSangue]; }), [true, 0, 0]);
  assert.equal(await p.isVisible('#resumo'), false); ok('a próxima rodada começa limpa'); await p.close();
}
/** Como numa página de projeto do GitHub Pages: o HTML sozinho num subcaminho, e 404 para qualquer outra coisa. */
async function subcaminho() {
  const pedidos = [], html = readFileSync(new URL('../../Ladeira-v11.html', import.meta.url)), s = createServer((q, r) => { pedidos.push(q.url); if (q.url === '/bapo-torano/' || q.url === '/bapo-torano/index.html') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); } else { r.writeHead(404); r.end('não existe'); } });
  await new Promise((f) => s.listen(0, '127.0.0.1', f)); s.unref(); const url = `http://127.0.0.1:${s.address().port}/bapo-torano/`, p = await b.newPage(), ruins = []; p.on('pageerror', (e) => ruins.push(e.message)); p.on('console', (m) => m.type() === 'error' && ruins.push(m.text()));
  await p.goto(url + ladeira(2, 12)); await p.waitForFunction(() => window.boteco); await comecar(p); assert.equal(await p.evaluate(() => window.boteco.partida.rodada.semente), 2);
  await p.reload(); await p.waitForFunction(() => window.boteco); assert.equal(await p.evaluate(() => window.boteco.partida.rodada.semente), 2); await p.goto(`${url}index.html`); await p.waitForFunction(() => window.boteco); assert.deepEqual([...new Set(pedidos.map((x) => x.split('#')[0]))].sort(), ['/bapo-torano/', '/bapo-torano/index.html']); assert.deepEqual(ruins, []); await p.close(); s.close(); s.closeAllConnections(); ok(`num subcaminho estático só o próprio HTML é pedido (${pedidos.length} pedidos), com link direto e recarga funcionando`);
}
const partes = { camera, motoristas, tempo, inteira, subcaminho }, quais = process.argv.slice(2);
await fazer(quais.length ? quais : Object.keys(partes), (n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message); process.exitCode = 1; }));
assert.deepEqual(rede.filter((u) => !u.startsWith('http://127.0.0.1')), []); assert.deepEqual([...new Set(erros)], []); ok('arquivo aberto direto: sem rede e sem erro no console'); await b.close();
