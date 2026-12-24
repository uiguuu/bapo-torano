// Abre o Ladeira-v7.html final como arquivo local no Edge e confere o boteco clássico dentro dele: controles, pausa, painel, ajudas, medição e telas.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Mundo } from '../src/sim/mundo.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import { classificar } from '../src/sim/placar.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco();
const ok = (t) => console.log('ok  ', t);
const est = (p) => p.evaluate(() => { const m = window.boteco.mundo; return { t: m.t, tick: m.tick, sem: m.semente, ass: m.assinatura(), golpes: m.contagem.golpes, gente: m.pessoas.length, inteiros: m.objetos.every((o) => o.estado === 'pe') && m.pessoas.every((q) => q.vida === 100) }; });
const avancar = (p, s) => p.evaluate((s) => window.boteco.avancar(s), s);
/** Anda na simulação sem tela até o mesmo passo e devolve a assinatura. */
function semTela(semente, tick, ajustes = {}) { const m = new Mundo(semente, { ajustes: { ...AJUSTES_PADRAO, ...ajustes } }); while (m.tick < tick) m.passo(); return m.assinatura(); }

async function controles() {
  const p = await pagina(1600, 900, '#rodada=8');
  await p.waitForTimeout(1200);
  assert.ok((await est(p)).t > 0.5); ok('a cena já está viva antes de iniciar');
  await p.click('#iniciar'); assert.equal((await est(p)).sem, 8);
  await avancar(p, 33); await p.keyboard.press('Space');
  const a = await est(p);
  await p.mouse.move(800, 450); await p.mouse.wheel(0, -400); await p.mouse.down(); await p.mouse.move(700, 400, { steps: 4 }); await p.mouse.up();
  await p.waitForTimeout(700);
  const c = await est(p);
  assert.equal(a.ass, c.ass); assert.ok(a.golpes > 0); ok(`pausa congela tudo, mesmo mexendo a câmera (t=${a.t.toFixed(1)} s)`);
  assert.equal(semTela(8, a.tick), a.ass); ok('o navegador chega ao mesmo estado que a simulação sem tela');
  await p.click('#enquadrar'); await p.click('#repetir');
  const r = await est(p);
  assert.ok(r.sem === 8 && r.t < 1 && r.inteiros); assert.equal(await p.isVisible('#aviso-pausa'), false); ok('repetir no meio da confusão restaura tudo');
  await p.click('#nova'); assert.ok((await est(p)).t < 1);
  await p.fill('#semente', '7'); await p.press('#semente', 'Enter'); assert.equal((await est(p)).sem, 7); ok('dá pra escolher a rodada pelo número');
  await p.click('#pausar');
  const q = await p.evaluate(() => { const c = window.boteco.palco.camera.cam, o = window.boteco.mundo.pessoas[6], v = c.position.clone().set(o.x, 0.8, o.z).project(c); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(200); assert.ok(await p.isVisible('#ficha')); await p.screenshot({ path: pasta + 'ficha.png' }); ok('clicar mostra a ficha: ' + (await p.textContent('#ficha b')));
  await p.close();
}

async function ajudas() {
  const p = await pagina(1600, 900, '#rodada=8'), ver = () => p.evaluate(() => ({ cena: window.boteco.palco.ajudas.ligadas, fala: document.getElementById('narracao').childElementCount }));
  await p.click('#iniciar'); await avancar(p, 32);
  assert.deepEqual(await ver(), { cena: false, fala: 0 }); assert.equal(await p.isVisible('#diag'), false); assert.equal(await p.isVisible('#painel'), false);
  ok('começa limpo: sem ajudas, narração, diagnóstico ou painel');
  const antes = await est(p);
  await p.click('#diagnostico'); await p.check('#ver-ajudas'); await p.check('#ver-narracao'); await avancar(p, 3); await p.waitForTimeout(400);
  assert.deepEqual(await ver(), { cena: true, fala: 1 }); assert.match(await p.textContent('#custos'), /Quadros exibidos.*Simulação.*placa de vídeo/); await p.screenshot({ path: pasta + 'diagnostico.png' });
  await p.uncheck('#ver-ajudas'); await p.uncheck('#ver-narracao'); await p.keyboard.press('Escape'); assert.deepEqual(await ver(), { cena: false, fala: 0 });
  await p.click('#pausar'); const depois = await est(p);
  assert.ok(depois.tick > antes.tick); assert.equal(semTela(8, depois.tick), depois.ass); ok('ligar e desligar as ajudas não muda a rodada');
  await p.close();
}

async function painel() {
  const p = await pagina(1600, 900, '#rodada=8'), mexer = (n, v) => p.locator(`[name=${n}]`).evaluate((i, v) => { i.value = v; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }, String(v));
  await p.click('#iniciar'); await avancar(p, 25); await p.click('#ajustes');
  await mexer('agressividade', 1.8); await mexer('agarrao', 3);
  const r = await est(p); assert.ok(r.sem === 8 && r.t < 1 && r.inteiros);
  assert.match(await p.evaluate(() => location.hash), /rodada=8&agressividade=1.8&agarrao=3/);
  await avancar(p, 35); await p.click('#pausar'); const a = await est(p); await p.waitForTimeout(200); await p.screenshot({ path: pasta + 'painel.png' });
  assert.equal(semTela(8, a.tick, { agressividade: 1.8, agarrao: 3 }), a.ass); assert.notEqual(semTela(8, a.tick), a.ass); ok('ajuste repete a rodada, muda o resultado e é repetível');
  await p.click('#mais-ajustes summary'); await p.click('#ajustes-padrao'); assert.equal(await p.evaluate(() => location.hash), '#mapa=boteco&rodada=8');
  await avancar(p, 20); await p.click('#pausar'); const d = await est(p); assert.equal(semTela(8, d.tick), d.ass); ok('restaurar padrão devolve a rodada original');
  await p.selectOption('#lugar', 'patio'); assert.equal((await est(p)).gente, 250); await avancar(p, 8); await p.waitForTimeout(500); await p.screenshot({ path: pasta + 'patio-250.png' });
  await p.selectOption('#lugar', 'boteco'); assert.equal((await est(p)).gente, 26); ok('teste de carga abre o pátio e volta ao boteco com 26');
  await p.close();
}

/** Vai até o fim no navegador, passo a passo, conferindo que morto não levanta e que todo desmaiado acorda. */
const ateOFim = (p) => p.evaluate(() => {
  const g = window.boteco, mortos = new Set(), apagados = new Set(); let voltou = 0, acordou = 0;
  while (g.mundo.fase !== 'fim' && g.mundo.t < 400) {
    g.avancar(1 / 60);
    for (const q of g.mundo.pessoas) {
      if (mortos.has(q.id) && (q.estado !== 'morto' || q.item >= 0 || q.alvo >= 0)) voltou++;
      if (q.estado === 'morto') { mortos.add(q.id); apagados.delete(q.id); } else if (q.estado === 'desmaiado') apagados.add(q.id); else if (apagados.delete(q.id)) acordou++;
    }
  }
  return { fase: g.mundo.fase, mortos: mortos.size, voltou, acordou, apagados: apagados.size, tick: g.mundo.tick, ass: g.mundo.assinatura(), marcas: g.palco.marcasDeSangue };
});
const escolher = async (p, s) => { await p.fill('#semente', String(s)); await p.press('#semente', 'Enter'); };
const linhasDe = (p, lista) => p.locator(`#resumo ${lista} li button`).evaluateAll((bs) => bs.map((b) => ({ posicao: b.querySelector('.posicao').textContent, nome: b.querySelector('.nome').textContent, pontos: Number(b.querySelector('.pontos').textContent), como: [...b.querySelectorAll('.como')].map((c) => c.textContent) })));

/** Cinco finais diferentes: líder eliminado, empate, ninguém pontuou, muitas mortes e uma rodada comum. */
async function finais() {
  const p = await pagina(1280, 720, '#rodada=1');
  await p.click('#iniciar'); assert.equal(await p.isVisible('#placar'), false);
  for (const s of [1, 212, 27, 200, 101]) {
    await escolher(p, s);
    const f = await ateOFim(p); await p.waitForSelector('#resumo:not([hidden])');
    assert.equal(f.fase, 'fim'); assert.equal(f.voltou, 0); assert.equal(f.apagados, 0); assert.equal(f.ass, semTela(s, f.tick), 'o resultado do navegador é o da simulação');
    const m = new Mundo(s); while (m.fase !== 'fim') m.passo();
    const c = classificar(m.pessoas, m.mortes), vivos = await linhasDe(p, '.ranking:not(.fora)'), fora = await linhasDe(p, '.fora'), titulo = await p.textContent('#resumo-t');
    assert.deepEqual(vivos.map((l) => [l.posicao, l.nome, l.pontos]), c.ranking.map((x) => [`${x.posicao}º`, x.pessoa.nome, x.pontos]));
    assert.deepEqual(fora.map((l) => l.nome).sort(), c.eliminados.map((x) => x.pessoa.nome).sort()); assert.equal(fora.length, f.mortos);
    assert.ok(fora.every((l) => l.como[0]?.length > 3) && vivos.every((l) => l.como[0]?.length > 3));
    if (s === 1) { assert.ok(c.superaramOsVivos.length); assert.match(await p.textContent('#resumo .quase'), /mas não saiu com vida/); assert.equal(titulo, c.vencedores[0].pessoa.nome); }
    if (s === 212) { assert.equal(c.vencedores.length, 2); assert.match(titulo, /^Empate/); assert.deepEqual(vivos.slice(0, 2).map((l) => l.posicao), ['1º', '1º']); }
    if (s === 27) { assert.equal(c.vencedores.length, 0); assert.equal(await p.locator('#resumo .chamada').count(), 0); }
    console.log(`     rodada ${s}: ${titulo} | ${vivos[0]?.pontos ?? 0} pontos | ${f.mortos} mortes | ${f.acordou} acordaram`);
    await p.waitForTimeout(350); await p.screenshot({ path: `${pasta}fim-${s}.png` });
    if (s === 1) { await p.locator('#resumo .corpo').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await p.screenshot({ path: `${pasta}fim-1-embaixo.png` }); }
    await p.keyboard.press('p'); assert.equal(await p.isVisible('#resumo'), false); await p.click('#placar'); assert.ok(await p.isVisible('#resumo'));
  }
  ok('cinco finais: ranking, empate, sem vencedor e eliminados iguais aos da simulação; ninguém ressuscita e todo desmaiado acorda');
  await p.locator('#resumo li button').first().click(); assert.ok(await p.isVisible('#ficha')); ok('o nome no resumo seleciona o morador');
  await p.click('#resumo .forte'); const z = await p.evaluate(() => { const m = window.boteco.mundo; return { t: m.t, mortes: m.mortes.length, limpos: m.pessoas.every((q) => q.estado !== 'morto' && q.trauma === 0 && q.vida === 100 && q.bagunca.dano === 0 && Object.values(q.bagunca.feitos).every((v) => v === 0)), marcas: window.boteco.palco.marcasDeSangue }; });
  assert.ok(z.t < 1 && z.limpos && z.mortes === 0 && z.marcas === 0); assert.equal(await p.isVisible('#resumo'), false); assert.equal(await p.isVisible('#placar'), false); ok('nova rodada devolve todo mundo, zera pontos e limpa o chão');
  await p.close();
}

async function aparencia() {
  const p = await pagina(1600, 900, '#rodada=1'), triangulos = () => p.evaluate(() => window.boteco.palco.render.info.render.triangles);
  const foto = (n) => p.locator('#tela').screenshot({ path: `${pasta}${n}.png` });
  await p.click('#iniciar'); await p.keyboard.press('o'); assert.equal(await p.inputValue('#estilo'), 'original'); // em pixel art a conta de triângulos é a do último passe
  await avancar(p, 80); await p.keyboard.press('Space'); await p.waitForTimeout(300);
  const a = await est(p), low = await triangulos(), com = await foto('sangue-ligado'); assert.ok(await p.evaluate(() => window.boteco.palco.marcasDeSangue) > 10);
  await p.click('#ajustes'); await p.uncheck('#visual-sangue'); await p.waitForTimeout(200); const sem = await foto('sangue-desligado'); assert.notDeepEqual(com, sem);
  await p.uncheck('#visual-facetado'); await p.waitForTimeout(300); const macio = await triangulos(); await foto('modelo-macio-na-cena');
  assert.ok(macio > low * 2, `${macio} contra ${low}`); assert.equal((await est(p)).ass, a.ass);
  await p.click('#pausar'); await ateOFim(p); const f = await est(p); assert.equal(await p.evaluate(() => window.boteco.palco.modelo), 'macio'); assert.equal(f.ass, semTela(1, f.tick));
  ok(`sangue desligado e troca de modelo não mudam a rodada, nem ao vivo (${low} e ${macio} triângulos na cena)`);
  await p.reload(); await p.waitForFunction(() => window.boteco);
  assert.deepEqual(await p.evaluate(() => [window.boteco.palco.sangue, window.boteco.palco.modelo, document.getElementById('visual-sangue').checked]), [false, 'macio', false]); ok('a escolha de aparência continua ao reabrir');
  await p.close();
}

async function telas() {
  for (const [w, h] of [[1920, 1080], [1024, 768], [390, 844]]) {
    const p = await pagina(w, h, '#rodada=8'); await p.waitForTimeout(500); await p.click('#iniciar');
    await avancar(p, 31.4); await p.click('#ajustes'); await p.waitForTimeout(400);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const cabe = await p.evaluate(() => { const r = document.getElementById('painel').getBoundingClientRect(), n = document.getElementById('barra').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= n.top + 1; });
    assert.ok(cabe, `painel não cabe em ${w}×${h}`);
    await p.screenshot({ path: `${pasta}tela-${w}.png` }); await p.click('#ajustes');
    await escolher(p, 1); await ateOFim(p); await p.waitForTimeout(400);
    const res = await p.evaluate(() => { const r = document.getElementById('resumo').getBoundingClientRect(), n = document.getElementById('barra').getBoundingClientRect(), c = document.querySelector('#resumo .corpo'); c.scrollTop = 9999; return { cabe: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= n.top + 1, rola: c.scrollHeight <= c.clientHeight || c.scrollTop > 0, lados: c.scrollWidth <= c.clientWidth, alto: c.clientHeight }; });
    assert.ok(res.cabe && res.rola && res.lados && res.alto > 150, `resumo em ${w}×${h}: ${JSON.stringify(res)}`);
    await p.evaluate(() => { document.querySelector('#resumo .corpo').scrollTop = 0; }); await p.screenshot({ path: `${pasta}resumo-${w}.png` }); await p.close();
  }
  ok('telas 1920, 1024 e 390 sem rolagem lateral e com painel e resumo inteiros');
}

async function medicao() {
  const p = await pagina(1280, 720, '#rodada=8'); await p.click('#iniciar'); await avancar(p, 5);
  const r = await p.evaluate(async () => { const g = window.boteco, antes = g.mundo.tick; const m = await g.medir({ semente: 8, cargas: [50], aquecimento: 200, lotes: 5, passosPorLote: 10, lotesDesenho: 5, quadrosPorLote: 2, aquecimentoDesenho: 2, sinteticos: [100], largura: 640, altura: 360 }); return { m, parado: g.mundo.tick - antes <= 6, visivel: !document.getElementById('medidas').hidden }; });
  assert.deepEqual(r.m.linhas.map((l) => l.simulados), [26, 50]); assert.ok(r.visivel && r.parado); assert.ok(r.m.linhas.every((l) => l.desenho.chamadas > 5 && l.combinado.completo.mediana > 0));
  await p.click('#medidas .forte'); const a = await est(p); await p.waitForTimeout(300); assert.ok((await est(p)).tick > a.tick); ok('a medição para o jogo, mostra a tabela e devolve o jogo');
  await p.close();
}

const partes = { controles, ajudas, painel, finais, aparencia, telas }, quais = process.argv.slice(2);
await Promise.all(Object.entries(partes).filter(([n]) => !quais.length || quais.includes(n)).map(([, f]) => f()));
if (!quais.length || quais.includes('medicao')) await medicao();
assert.deepEqual(rede, []); ok('nenhum acesso à rede');
assert.deepEqual(erros, []); ok('nenhum erro ou aviso no console');
await b.close();
