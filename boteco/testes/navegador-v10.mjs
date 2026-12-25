// Usa o jogo no Edge como alguém que nunca viu: nomes, começar, assistir, opções, resultado e outra rodada. Uso: node testes/navegador-v10.mjs [partes]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco, chegou, fazer, LENTO, naBarra } from './navegador/abrir.mjs';
import { MAXIMO } from '../src/sim/bairro/povoar.ts';
import { ladeira } from './navegador/endereco.mjs';

const pasta = fileURLToPath(new URL('../resultados/v11/testes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), foto = (p, n) => p.screenshot({ path: `${pasta}${n}.png` });
const botoes = (p) => p.$$eval('button, a, input, select, textarea, summary', (l) => l.filter((e) => e.checkVisibility()).map((e) => (e.textContent || e.id).trim()));
const auto = (p) => p.getAttribute('#camera-auto', 'aria-pressed'), semente = (p) => p.evaluate(() => window.boteco.partida.rodada.semente);
const opacidade = (p) => p.evaluate(() => getComputedStyle(document.getElementById('barra')).opacity);
const ateOFim = (p) => p.evaluate(async () => { const g = window.boteco; while (g.mundo.fase !== 'fim') { for (let i = 0; i < 20; i++) g.avancar(1 / 60); await new Promise(requestAnimationFrame); } });

async function assistir() {
  const p = await pagina(1600, 900); await p.waitForTimeout(500); await foto(p, '1-abertura');
  assert.deepEqual(await botoes(p), ['Começar', 'nomes']); assert.equal(await p.inputValue('#nomes'), ''); assert.match(await p.textContent('#nomes-aviso'), /inventados/); ok('a lousa abre vazia e avisa que os nomes são inventados');
  await p.click('#iniciar'); await p.waitForTimeout(400);
  assert.deepEqual(await botoes(p), ['Pausar', 'Outra rodada', 'Achar', 'Opções']); assert.equal(await auto(p), 'true'); await foto(p, '2-jogo');
  ok('um clique começa, com quatro botões e a câmera automática ligada');

  await p.waitForTimeout(4500); assert.equal(await opacidade(p), '0'); await foto(p, '3-assistindo');
  await p.mouse.move(500, 400); await p.waitForTimeout(500 * LENTO); assert.equal(await opacidade(p), '1');
  ok('sem mexer no mouse os botões somem, e voltam quando ele mexe');

  await p.mouse.move(700, 400); await p.mouse.down(); await p.mouse.move(600, 350, { steps: 5 }); await p.mouse.up();
  assert.equal(await auto(p), 'false'); assert.ok((await botoes(p)).includes('Câmera automática')); await foto(p, '4-camera-na-mao');
  await p.click('#camera-auto'); assert.equal(await auto(p), 'true'); assert.ok(!(await botoes(p)).includes('Câmera automática'));
  ok('arrastar assume a câmera, e o botão para devolver só aparece nessa hora');

  const antes = await semente(p); await p.click('#nova'); await p.waitForTimeout(300); const depois = await semente(p); assert.notEqual(antes, depois);
  await p.keyboard.press('Space'); assert.equal(await semente(p), depois); assert.equal(await p.evaluate(() => window.boteco.partida.pausada), true); await p.keyboard.press('Space');
  ok('depois de clicar em Outra rodada, o espaço pausa em vez de trocar de rodada');

  for (const k of ['a', 'd', 'e', 'g', 'k', 'x', 'r', 'h', 'o', '3']) await p.keyboard.press(k);
  assert.equal(await semente(p), depois); assert.deepEqual(await p.$$eval('aside', (l) => l.filter((e) => e.checkVisibility()).map((e) => e.id)), []); assert.equal(await p.evaluate(() => window.boteco.partida.velocidade), 1);
  ok('tecla solta não abre ferramenta nem muda a rodada'); await p.close();
}

async function nomes() {
  const p = await pagina(1600, 900); await p.fill('#nomes', 'Fulano, Beltrana, Sicrano'); await p.waitForTimeout(120); assert.match(await p.textContent('#nomes-aviso'), /^3 nomes/); await foto(p, '5-nomes'); await p.click('#iniciar'); await p.waitForTimeout(300);
  const tem = () => p.evaluate(() => window.boteco.mundo.pessoas.map((x) => x.nome)), moradores = await tem();
  for (const n of ['Fulano', 'Beltrana', 'Sicrano']) assert.ok(moradores.includes(n), n);
  ok('nomes colados com vírgula entram direto, sem botão de confirmar');

  await p.click('#ver-opcoes'); await p.waitForTimeout(200); await foto(p, '6-opcoes');
  const s = await semente(p), t = await p.evaluate(() => window.boteco.mundo.tick);
  await p.fill('#nomes', Array.from({ length: 300 }, (_, i) => `Pessoa${i}`).join('\n')); await p.click('#ver-opcoes');
  assert.equal(await semente(p), s); assert.ok((await p.evaluate(() => window.boteco.mundo.tick)) >= t); ok('mudar a lista no meio não recomeça a rodada');

  const rodada = async () => { await p.click('#nova'); await p.waitForTimeout(300); const l = await tem(); assert.equal(l.length, MAXIMO); assert.ok(l.every((n) => /^Pessoa\d+$/.test(n))); assert.equal(new Set(l).size, MAXIMO); return l; };
  const primeira = new Set(await rodada()), segunda = await rodada(); assert.ok(segunda.some((n) => !primeira.has(n))); ok(`300 nomes: o bairro enche até ${MAXIMO} e cada rodada sorteia quem entra`);

  await p.click('#ver-opcoes'); await p.uncheck('#op-som'); await p.uncheck('#op-sangue'); assert.equal(await p.evaluate(() => window.boteco.palco.sangue), false);
  await p.keyboard.press('Escape'); assert.ok(await p.isHidden('#opcoes'));
  await p.reload(); await p.waitForFunction(() => window.boteco); assert.match(await p.textContent('#nomes-aviso'), /^300 nomes/); assert.equal(await p.evaluate(() => window.boteco.palco.sangue), false);
  ok('os nomes e a escolha do sangue ficam guardados para a próxima vez'); await p.close();
}

async function fim() {
  const p = await pagina(1600, 900, ladeira(136)); await p.click('#iniciar'); await ateOFim(p); await p.waitForTimeout(600); await foto(p, '7-resultado');
  assert.ok(await p.isVisible('#resumo')); assert.equal((await p.$$('#podio > li:not([hidden])')).length, 4); assert.match(await p.textContent('#comeco'), /Como começou/);
  await p.click('#abrir-completo'); await p.waitForTimeout(200); assert.match(await p.textContent('#folha'), /Eliminados/); await foto(p, '8-resultado-completo');
  await p.keyboard.press('Escape'); assert.ok(await p.isHidden('#resumo')); await p.click('#placar'); assert.ok(await p.isVisible('#mural')); await p.click('#ver-bairro'); assert.ok(await p.isHidden('#resumo')); assert.ok(await p.isVisible('#barra')); await p.click('#placar');
  const quem = await p.textContent('#podio button .nome'); await p.locator('#podio button').first().click(); assert.equal(await p.textContent('#ficha b'), quem); await p.keyboard.press('Escape'); await p.click('#placar'); ok('dá para ver o bairro e voltar ao cartaz, e o nome no cartaz leva até a pessoa');
  await p.click('#mais-uma'); await p.waitForTimeout(300); assert.ok(await p.isHidden('#resumo')); assert.equal(await auto(p), 'true');
  ok('no fim aparecem o vencedor e os cinco primeiros; o resto abre se quiser'); await p.close();
}

async function telas() {
  for (const [l, a] of [[390, 844], [844, 390], [1280, 720], [1920, 1080]]) {
    const p = await pagina(l, a);
    await p.click('#iniciar'); await p.waitForTimeout(200); await naBarra(p, '#ver-opcoes'); await p.waitForTimeout(300); await foto(p, `tela-${l}`);
    const fora = await p.$$eval('#barra button, #opcoes, #opcoes *', (q) => q.filter((e) => e.checkVisibility()).map((e) => [e.id || e.tagName, e.getBoundingClientRect()]).filter(([, r]) => r.left < 0 || r.right > innerWidth + 0.5).map(([n]) => n));
    assert.deepEqual(fora, []); await p.close();
  }
  ok('cabe do celular ao monitor grande');
}

/** A versão 9 tirou a oficina: nem o endereço dela nem as teclas trazem algo de volta, e o que ficou guardado da versão 8 não atrapalha. */
async function corte() {
  const p = await pagina(1600, 900, '?oficina'); await p.click('#iniciar'); await p.waitForTimeout(300); assert.deepEqual(await botoes(p), ['Pausar', 'Outra rodada', 'Achar', 'Opções']);
  for (const id of ['painel', 'momentos', 'jogadas', 'diag', 'rever', 'lados', 'medidas', 'narracao', 'semente', 'ajustes', 'ir-oficina']) assert.equal(await p.locator(`#${id}`).count(), 0, id);
  await naBarra(p, '#ver-opcoes'); assert.deepEqual(await p.$$eval('#opcoes input, #opcoes button, #opcoes a, #opcoes textarea, #opcoes summary', (l) => l.filter((e) => e.checkVisibility()).map((e) => e.id || e.textContent)), ['nomes', 'op-som', 'op-sangue', 'op-fps-30', 'op-fps-60', 'op-fps-0', 'Placar geral']);
  await p.evaluate(() => localStorage.setItem('bapo.visual-7', JSON.stringify({ sangue: false, facetado: false, poucos: true, estilo: 'original', impulso: 0 }))); await p.reload(); await p.waitForFunction(() => window.boteco);
  assert.deepEqual(await p.evaluate(() => { const { palco: q } = window.boteco; return [q.sangue, q.impulso.intensidade, q.grossura, q.modelo]; }), [false, 0, 'medio', 'facetado']); ok('não sobrou nada da oficina, e as escolhas da versão 8 valem só no que ainda tem tela'); await p.close();
}

/** O endereço abre a mesma rodada: na abertura, no meio de outra e com o número de moradores de quem mandou. */
async function endereco() {
  const p = await pagina(1280, 720, ladeira(17)), rodada = () => p.evaluate(() => window.boteco.partida.rodada); await p.click('#iniciar'); assert.equal((await rodada()).semente, 17); assert.equal(await p.evaluate(() => location.hash), ladeira(17).replace('&briga=1&espalha=1&motoristas=1', '')); // as chaves aposentadas somem do endereço
  await p.evaluate((h) => { location.hash = h; }, ladeira(2, 12)); await p.waitForFunction(() => window.boteco.partida.rodada.semente === 2); await chegou(p); assert.ok((await p.evaluate(() => window.boteco.mundo.t)) >= 11.9);
  await p.evaluate(() => { location.hash = '#mapa=lua&rodada=9'; }); await p.waitForTimeout(200); assert.equal((await rodada()).semente, 2); await p.close();
  for (const gente of [60, 146]) { const q = await pagina(1280, 720, ladeira(5).replace('moradores=120', `moradores=${gente}`)); await q.click('#iniciar'); assert.equal(await q.evaluate(() => window.boteco.mundo.pessoas.length), gente); await q.close(); }
  const r = await pagina(1280, 720, '#mapa=ladeira&rodada=8'); await r.click('#iniciar'); assert.deepEqual(await r.evaluate(() => [window.boteco.partida.rodada.mapa, window.boteco.partida.rodada.semente]), ['ladeira', 8]); await r.close(); ok('o endereço abre a rodada pedida, com a gente pedida, também no meio de outra');
}

const partes = { assistir, nomes, fim, telas, corte, endereco }, quais = process.argv.slice(2);
await fazer(quais.length ? quais : Object.keys(partes), (n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message.slice(0, 600)); process.exitCode = 1; }));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console'); await b.close();
