// Confere no Edge o visual da versão 10: nada cortado nem sobreposto do celular ao monitor grande, lista de 2.000 nomes, teclado e texto de verdade para leitor de tela. Uso: node testes/navegador-telas.mjs [medidas|acesso]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { classificar } from '../src/sim/placar.ts';
import { abrirBoteco, fazer, naBarra } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';

const pasta = fileURLToPath(new URL('../resultados/v11/testes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), foto = (p, n) => p.screenshot({ path: `${pasta}${n}.png` });
const semente = (p) => p.evaluate(() => window.boteco.partida.rodada.semente);
const ateOFim = (p) => p.evaluate(() => { const g = window.boteco; while (g.mundo.fase !== 'fim') g.partida.passo(); g.partida.passo(); });
/** Os dois primeiros da mesma rodada, corrida sem tela: é o que o cartaz tem de dizer. */
function podio(semente) {
  const m = criarMundo(rodadaPadrao('ladeira', semente)); while (m.fase !== 'fim') { m.passo(); m.drenar(); }
  const { ranking: [um, dois] } = classificar(m.pessoas, m.mortes); assert.equal(dois.posicao, 2, 'escolha uma semente com um vencedor só'); return [um, dois];
}
/** O que sai da tela ou fica em cima de outra peça. */
const sobras = (p, quais) => p.evaluate((quais) => {
  const l = quais.map((q) => [q, document.querySelector(q).getBoundingClientRect()]), r = l.filter(([, a]) => a.left < 0 || a.top < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1 || !a.width).map(([q]) => `${q} fora da tela`);
  l.forEach(([q, a], i) => l.slice(i + 1).forEach(([s, c]) => { if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1) r.push(`${q} em cima de ${s}`); })); return r;
}, quais);
/** Texto que passa da caixa onde deveria caber. */
const cortados = (p, quais) => p.$$eval(quais, (l) => l.filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.textContent));
const PECAS = ['#ver-bairro', '#abrir-completo', '#mais-uma'], TIRAS = [1, 2, 3, 4].map((k) => `#podio li:nth-child(${k}) button`);

async function medida([l, a]) {
  const onde = `${l}×${a}`, p = await pagina(l, a, ladeira(136)); assert.deepEqual(await sobras(p, ['#placa', '#iniciar', '#lousa']), [], `início em ${onde}`);
  assert.ok(await p.evaluate(() => { const c = document.getElementById('nomes'); return c.clientHeight > 50 && c.clientWidth > 90; }), `campo de nomes pequeno em ${onde}`); assert.ok(await p.evaluate(() => { const l = document.getElementById('lousa').getBoundingClientRect(), a = document.getElementById('nomes-aviso').getBoundingClientRect(); return a.bottom < l.bottom && a.right < l.right; }), `aviso fora da lousa em ${onde}`);
  await p.click('#iniciar'); await p.click('#camera-auto', { force: true, timeout: 500 }).catch(() => {}); await p.evaluate(() => { const c = document.getElementById('camera-auto'); if (c.getAttribute('aria-pressed') === 'true') c.click(); }); await p.mouse.move(l / 2, a / 3); await p.waitForTimeout(100);
  const botoes = await p.$$eval('#barra button', (q) => q.filter((e) => e.checkVisibility()).map((e) => `#${e.id}`)); assert.equal(botoes.length, 5); assert.deepEqual(await sobras(p, botoes), [], `barra em ${onde}`); assert.deepEqual(await cortados(p, '#barra button'), [], onde);
  for (const [bot, jan] of [['#ver-opcoes', '#opcoes'], ['#procurar', '#achar']]) { await naBarra(p, bot); if (jan === '#achar') await p.fill('#nome', 'a'); await p.waitForTimeout(60); assert.deepEqual(await sobras(p, [jan, ...botoes]), [], `${jan} em ${onde}`); }
  await p.locator('#achados button').first().click(); await p.waitForTimeout(60); assert.deepEqual(await sobras(p, ['#ficha', ...botoes]), [], `ficha em ${onde}`); await p.keyboard.press('Escape');
  await ateOFim(p); await p.waitForTimeout(150); assert.deepEqual(await sobras(p, l < a ? ['#mural', ...PECAS] : ['#cartaz', ...TIRAS, ...PECAS]), [], `resultado em ${onde}`); assert.deepEqual(await cortados(p, '#ver-bairro, #abrir-completo'), [], onde);
  if (l > a) for (const t of TIRAS) assert.deepEqual(await sobras(p, [`${t} canvas`, ...PECAS]), [], `selo dos pontos em ${onde}`); // a pintura inclui o selo, que passa da tira
  if (l < a) { await p.locator(TIRAS[3]).scrollIntoViewIfNeeded(); assert.ok(await p.evaluate((t) => document.querySelector(t).getBoundingClientRect().bottom <= document.getElementById('mural').getBoundingClientRect().bottom + 6, TIRAS[3]), `não dá para alcançar o quinto em ${onde}`); }
  await p.click('#abrir-completo'); assert.deepEqual(await sobras(p, ['#papelao', ...PECAS]), [], `lista completa em ${onde}`); assert.ok(await p.evaluate(() => { const f = document.getElementById('folha'); f.scrollTop = 99999; return f.scrollWidth <= f.clientWidth + 1 && f.scrollTop > 0; }), `a lista completa não rola em ${onde}`); await p.close();
}

async function medidas() {
  const todas = [[390, 844], [360, 640], [430, 932], [844, 390], [667, 375], [768, 1024], [1024, 768], [1280, 720], [1366, 641], [1600, 900], [1920, 945], [1920, 1080]], fila = [...todas];
  await Promise.all([0, 1, 2].map(async () => { for (let m; (m = fila.shift());) await medida(m); })); ok(`nada cortado nem sobreposto em ${todas.length} tamanhos de tela`);
}

async function acesso() {
  const p = await pagina(1280, 720, ladeira(136)), foco = () => p.evaluate(() => document.activeElement.id), quantos = (role, name) => p.getByRole(role, { name }).count();
  for (const [papel, nome] of [['heading', 'Bapo Torano'], ['button', 'Começar'], ['textbox', /Nomes do chat/]]) assert.equal(await quantos(papel, nome), 1, `${papel} ${nome}`);
  await p.keyboard.press('Tab'); if ((await foco()) === 'tela') await p.keyboard.press('Tab'); assert.equal(await foco(), 'iniciar'); assert.notEqual(await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none', 'foco invisível'); await foto(p, 'foco-comecar');
  await p.keyboard.press('Tab'); assert.equal(await foco(), 'nomes');
  const antes = Date.now(); await p.evaluate(() => { const t = Array.from({ length: 2000 }, (_, i) => `pessoa_${i}🔥`).join('\n'), c = document.getElementById('nomes'); d = new DataTransfer(); d.setData('text/plain', t); c.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  await p.waitForTimeout(60); assert.match(await p.textContent('#nomes-aviso'), /^2\.000 nomes/); const levou = Date.now() - antes; assert.ok(levou < 1500, `colar demorou ${levou} ms`); assert.equal(await p.evaluate(() => document.getElementById('nomes').scrollTop), 0, 'a lista colada começa pelo começo'); await foto(p, 'dois-mil-nomes');
  await p.fill('#nomes', ''); await p.waitForTimeout(80); assert.match(await p.textContent('#nomes-aviso'), /inventados/);
  await p.focus('#iniciar'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); assert.ok(await p.isHidden('#abertura')); await p.keyboard.press('m'); await p.click('#ver-opcoes'); assert.equal(await p.isChecked('#op-som'), false); await p.click('#ver-opcoes'); await ateOFim(p); await p.waitForTimeout(300);
  const [um, dois] = podio(136);
  for (const [papel, nome] of [['heading', new RegExp(um.pessoa.nome)], ['button', new RegExp(`2º.*${dois.pessoa.nome}.*${dois.pontos} pontos`)], ['button', 'Outra rodada'], ['button', 'Ver o bairro']]) assert.equal(await quantos(papel, nome), 1, `${papel} ${nome}`);
  await p.keyboard.press('Tab'); await p.focus(TIRAS[0]); await foto(p, 'foco-tira'); await p.focus('#mais-uma'); await foto(p, 'foco-outra'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); assert.ok(await p.isHidden('#resumo')); const s = await semente(p); await p.keyboard.press('n'); await p.waitForTimeout(100); assert.notEqual(await semente(p), s);
  ok(`2.000 nomes colam em ${levou} ms, o teclado faz tudo e o leitor de tela lê o cartaz`); await p.close();
}

const partes = { medidas, acesso }, quais = process.argv.slice(2);
await fazer(quais.length ? quais : Object.keys(partes), (n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message.slice(0, 900)); process.exitCode = 1; }));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console'); await b.close();
