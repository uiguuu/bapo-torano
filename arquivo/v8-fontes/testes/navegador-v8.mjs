// Usa o jogo simples no Edge como alguém que nunca viu: nomes, começar, assistir, opções, resultado e outra rodada. Uso: node testes/navegador-v8.mjs [partes]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';
import { MAXIMO } from '../src/sim/bairro/povoar.ts';
import { ladeira } from './navegador/endereco.mjs';

const pasta = fileURLToPath(new URL('../resultados/v8/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco(''), ok = (t) => console.log('ok  ', t), foto = (p, n) => p.screenshot({ path: `${pasta}${n}.png` });
const botoes = (p) => p.$$eval('button, a, input, select, textarea, summary', (l) => l.filter((e) => e.checkVisibility()).map((e) => (e.textContent || e.id).trim()));
const auto = (p) => p.getAttribute('#camera-auto', 'aria-pressed'), semente = (p) => p.evaluate(() => window.boteco.partida.rodada.semente);
const opacidade = (p) => p.evaluate(() => getComputedStyle(document.getElementById('barra')).opacity);
const ateOFim = (p) => p.evaluate(async () => { const g = window.boteco; while (g.mundo.fase !== 'fim') { for (let i = 0; i < 20; i++) g.avancar(1 / 60); await new Promise(requestAnimationFrame); } });

async function assistir() {
  const p = await pagina(1600, 900); await p.waitForTimeout(500); await foto(p, '1-abertura');
  assert.deepEqual(await botoes(p), ['Começar', 'Colocar os nomes do chat']);
  await p.click('#iniciar'); await p.waitForTimeout(400);
  assert.deepEqual(await botoes(p), ['Pausar', 'Outra rodada', 'Achar', 'Opções']); assert.equal(await auto(p), 'true'); await foto(p, '2-jogo');
  ok('um clique começa, com quatro botões e a câmera automática ligada');

  await p.waitForTimeout(4500); assert.equal(await opacidade(p), '0'); await foto(p, '3-assistindo');
  await p.mouse.move(500, 400); await p.waitForTimeout(500); assert.equal(await opacidade(p), '1');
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
  const p = await pagina(1600, 900); await p.click('#por-nomes'); await p.fill('#nomes', 'Fulano, Beltrana, Sicrano'); await foto(p, '5-nomes'); await p.click('#iniciar'); await p.waitForTimeout(300);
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
  await p.reload(); await p.waitForFunction(() => window.boteco); assert.match(await p.innerText('#por-nomes'), /^300 nomes do chat/); assert.equal(await p.evaluate(() => window.boteco.palco.sangue), false);
  ok('os nomes e a escolha do sangue ficam guardados para a próxima vez'); await p.close();
}

async function fim() {
  const p = await pagina(1600, 900, ladeira(136)); await p.click('#iniciar'); await ateOFim(p); await p.waitForTimeout(600); await foto(p, '7-resultado');
  assert.ok(await p.isVisible('#resumo')); assert.ok((await p.$$('#resumo .corpo > .ranking > li')).length <= 5); assert.match(await p.innerText('#resumo'), /Como começou/);
  await p.click('#resumo summary'); await p.waitForTimeout(200); assert.match(await p.innerText('#resumo details'), /Eliminados/); await foto(p, '8-resultado-completo');
  await p.click('#resumo .forte'); await p.waitForTimeout(300); assert.ok(await p.isHidden('#resumo')); assert.equal(await auto(p), 'true');
  ok('no fim aparecem o vencedor e os cinco primeiros; o resto abre se quiser'); await p.close();
}

async function telas() {
  for (const [l, a] of [[390, 844], [844, 390], [1280, 720], [1920, 1080]]) {
    const p = await pagina(l, a);
    if (l === 390) { await p.click('#por-nomes'); await p.waitForTimeout(200); await foto(p, 'tela-390-abertura'); }
    await p.click('#iniciar'); await p.waitForTimeout(200); await p.click('#ver-opcoes'); await p.waitForTimeout(300); await foto(p, `tela-${l}`);
    const fora = await p.$$eval('#barra button, #opcoes, #opcoes *', (q) => q.filter((e) => e.checkVisibility()).map((e) => [e.id || e.tagName, e.getBoundingClientRect()]).filter(([, r]) => r.left < 0 || r.right > innerWidth + 0.5).map(([n]) => n));
    assert.deepEqual(fora, []); await p.close();
  }
  ok('cabe do celular ao monitor grande');
}

async function oficina() {
  const p = await pagina(1600, 900), chegar = (sim) => p.waitForFunction((v) => window.boteco && document.body.classList.contains('oficina') === v, sim);
  await p.click('#iniciar'); await p.click('#ver-opcoes'); await p.click('#ir-oficina'); await chegar(true); await p.click('#iniciar');
  const l = await botoes(p); for (const n of ['Rever', 'Jogadas', 'Momentos', 'Diagnóstico', 'Ajustes']) assert.ok(l.includes(n), n); assert.ok(!l.includes('Opções')); await foto(p, '9-oficina');
  await p.click('#ajustes'); await p.click('#sair-oficina'); await chegar(false); ok('a oficina guarda todas as ferramentas, e dá para ir e voltar'); await p.close();
}

const partes = { assistir, nomes, fim, telas, oficina }, quais = process.argv.slice(2);
await Promise.all((quais.length ? quais : Object.keys(partes)).map((n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message.slice(0, 600)); process.exitCode = 1; })));
assert.deepEqual(rede, []); assert.deepEqual([...new Set(erros)], []); ok('sem rede e sem erro no console'); await b.close();
