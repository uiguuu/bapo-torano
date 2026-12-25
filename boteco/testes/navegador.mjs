// Abre o Ladeira-v11.html final como arquivo local no Edge e confere uma ladeira pequena, de rodadas curtas: controles, pausa, ajustes, finais, aparência, telas e medição. O que não tem mais botão é pedido por window.boteco.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { escreverEndereco } from '../src/jogo/endereco.ts';
import { classificar } from '../src/sim/placar.ts';
import { doPerfil } from './apoio/perfis.ts';
import { abrirBoteco, cameraSozinha, fazer, LENTO, naBarra, vestir } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../resultados/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros, rede } = await abrirBoteco();
const ok = (t) => console.log('ok  ', t);
const est = (p) => p.evaluate(() => { const m = window.boteco.mundo; return { t: m.t, tick: m.tick, sem: m.semente, ass: m.assinatura(), golpes: m.contagem.golpes, gente: m.pessoas.length, inteiros: m.objetos.every((o) => o.estado === 'pe') && m.pessoas.every((q) => q.vida === 100) }; });
const avancar = (p, s) => p.evaluate((s) => window.boteco.avancar(s), s);
/** Recomeça a rodada com uma mudança. */
const mudar = (p, r) => p.evaluate((r) => window.boteco.mudar(r), r), escolher = (p, semente) => mudar(p, { semente });
/** Quarenta moradores no golpe rápido: a rodada cabe em um minuto. */
const PEQUENA = { mapa: 'ladeira', moradores: 40, ajustes: doPerfil('rapido') }, aqui = (semente, ajustes = {}) => escreverEndereco({ ...PEQUENA, semente, ajustes: { ...PEQUENA.ajustes, ...ajustes } });
const mundo = (semente, ajustes = {}) => criarMundo({ ...rodadaPadrao('ladeira', semente), ...PEQUENA, ajustes: { ...PEQUENA.ajustes, ...ajustes } });
/** Anda na simulação sem tela até o mesmo passo e devolve a assinatura. */
function semTela(semente, tick, ajustes = {}) { const m = mundo(semente, ajustes); while (m.tick < tick) { m.passo(); m.drenar(); } return m.assinatura(); }
const acabar = (semente, ajustes = {}) => { const m = mundo(semente, ajustes); while (m.fase !== 'fim') { m.passo(); m.drenar(); } return { m, c: classificar(m.pessoas, m.mortes) }; };
/** As regras mudam e as sementes boas mudam junto: procura na hora a primeira rodada que serve. */
function achar(serve, ajustes = {}) { for (let s = 1; s <= 200; s++) { const r = acabar(s, ajustes); if (serve(r)) return s; } throw new Error('nenhuma das 200 primeiras rodadas serve'); }
/** Uma briga comprida e com vencedor, para os testes que mexem na tela no meio dela. */
const LONGA = achar(({ m, c }) => m.t > 60 && c.vencedores.length > 0), SEM_BRIGA = achar(({ c }) => !c.vencedores.length), VIOLENTA = { letalidade: 2, fragilidade: 2, contagio: 2.6, teimosia: 3 };

async function controles() {
  const p = await pagina(1600, 900, aqui(LONGA));
  await p.waitForTimeout(1200 * LENTO);
  assert.ok((await est(p)).t > 0.5); ok('a cena já está viva antes de iniciar');
  await p.click('#iniciar'); assert.equal((await est(p)).sem, LONGA);
  await avancar(p, 45); await p.keyboard.press('Space');
  const a = await est(p);
  await p.mouse.move(800, 450); await p.mouse.wheel(0, -400); await p.mouse.down(); await p.mouse.move(700, 400, { steps: 4 }); await p.mouse.up();
  await p.waitForTimeout(700);
  const c = await est(p);
  assert.equal(a.ass, c.ass); assert.ok(a.golpes > 0); ok(`pausa congela tudo, mesmo mexendo a câmera (t=${a.t.toFixed(1)} s)`);
  assert.equal(semTela(LONGA, a.tick), a.ass); ok('o navegador chega ao mesmo estado que a simulação sem tela');
  await mudar(p, {});
  const r = await est(p);
  assert.ok(r.sem === LONGA && r.t < 1 && r.inteiros); assert.equal(await p.isVisible('#aviso-pausa'), false); ok('repetir no meio da confusão restaura tudo');
  await naBarra(p, '#nova'); assert.ok((await est(p)).t < 1);
  await escolher(p, 7); assert.equal((await est(p)).sem, 7);
  await naBarra(p, '#pausar'); await cameraSozinha(p, false); await p.evaluate(() => window.boteco.palco.camera.enquadrar()); await p.waitForTimeout(700);
  const q = await p.evaluate(() => { const c = window.boteco.palco.camera.cam, o = window.boteco.mundo.pessoas[6], v = c.position.clone().set(o.x, o.y + 0.8, o.z).project(c); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(200); assert.ok(await p.isVisible('#ficha')); await p.screenshot({ path: pasta + 'ficha.png' }); ok('clicar mostra a ficha: ' + (await p.textContent('#ficha b')));
  await p.close();
}

async function ajustes() {
  const p = await pagina(1600, 900, aqui(LONGA)), padrao = PEQUENA.ajustes, novos = { agressividade: 1.8, agarrao: 3 };
  await p.click('#iniciar'); await avancar(p, 25);
  await mudar(p, { ajustes: { ...padrao, ...novos } });
  const r = await est(p); assert.ok(r.sem === LONGA && r.t < 1 && r.inteiros); assert.equal(await p.evaluate(() => location.hash), aqui(LONGA, novos));
  await avancar(p, 45); await naBarra(p, '#pausar'); const a = await est(p);
  assert.equal(semTela(LONGA, a.tick, novos), a.ass); assert.notEqual(semTela(LONGA, a.tick), a.ass); ok('ajuste repete a rodada, muda o resultado e é repetível');
  await mudar(p, { ajustes: padrao }); assert.equal(await p.evaluate(() => location.hash), aqui(LONGA));
  await avancar(p, 20); await naBarra(p, '#pausar'); const d = await est(p); assert.equal(semTela(LONGA, d.tick), d.ass); ok('voltar aos ajustes de antes devolve a rodada original');
  await p.evaluate(() => window.boteco.abrir('#mapa=vila&rodada=8&moradores=250')); assert.equal((await est(p)).gente, 250); await avancar(p, 8);
  await p.evaluate(() => window.boteco.abrir('#mapa=quarteirao&rodada=8&briga=0&motoristas=1')); const v = await p.evaluate(() => window.boteco.partida.rodada);
  assert.deepEqual(v, rodadaPadrao('ladeira', 8)); assert.equal(await p.isVisible('#recado'), false); ok('trocar de mapa funciona, e um endereço de mapa que saiu do jogo abre a ladeira sem aviso');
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
const linhasDe = (p, lista) => p.locator(`#resumo details ${lista} li button`).evaluateAll((bs) => bs.map((b) => ({ posicao: b.querySelector('.posicao').textContent, nome: b.querySelector('.nome').textContent, nivel: b.querySelector('.nivel').textContent, como: [...b.querySelectorAll('.como')].map((c) => c.textContent) })));

/** Cinco finais: líder eliminado, empate, ninguém derrubou ninguém, uma rodada comum e muitas mortes, por último porque dali se clica em quem veio atrás. */
const QUASE = achar(({ c }) => c.superaramOsVivos.length > 0 && c.vencedores.length === 1, VIOLENTA), EMPATE = achar(({ c }) => c.vencedores.length === 2 && c.ranking.length >= 2, VIOLENTA), MORTES = achar(({ m }) => m.mortes.length > 5, VIOLENTA);
async function finais() {
  const p = await pagina(1280, 720, aqui(QUASE, VIOLENTA));
  await p.click('#iniciar'); assert.equal(await p.isVisible('#placar'), false);
  for (const [qual, s, a] of [['quase', QUASE, VIOLENTA], ['empate', EMPATE, VIOLENTA], ['sem-briga', SEM_BRIGA], ['comum', LONGA], ['mortes', MORTES, VIOLENTA]]) {
    await mudar(p, { semente: s, ajustes: { ...PEQUENA.ajustes, ...a } });
    const f = await ateOFim(p); await p.waitForSelector('#resumo:not([hidden])');
    assert.equal(f.fase, 'fim'); assert.equal(f.voltou, 0); assert.equal(f.apagados, 0); assert.equal(f.ass, semTela(s, f.tick, a), 'o resultado do navegador é o da simulação');
    const { c } = acabar(s, a), vivos = await linhasDe(p, '.ranking:not(.fora)'), fora = await linhasDe(p, '.fora'), titulo = await p.textContent('#resumo-t');
    assert.deepEqual(vivos.map((l) => [l.posicao, l.nome, l.nivel]), c.ranking.map((x) => [`${x.posicao}º`, x.pessoa.nome, `Nível ${x.nivel}`]));
    assert.deepEqual(fora.map((l) => l.nome).sort(), c.eliminados.map((x) => x.pessoa.nome).sort()); assert.equal(fora.length, f.mortos);
    assert.ok(fora.every((l) => l.como[0]?.length > 3) && vivos.every((l) => l.como[0]?.length > 3));
    if (qual === 'quase') { assert.ok(c.superaramOsVivos.length); assert.match(await p.textContent('#resumo .quase'), /mas não saiu com vida/); assert.equal(titulo, c.vencedores[0].pessoa.nome); }
    if (qual === 'empate') { assert.equal(c.vencedores.length, 2); assert.match(titulo, /^Empate/); assert.deepEqual(vivos.slice(0, 2).map((l) => l.posicao), ['1º', '1º']); }
    if (qual === 'sem-briga') { assert.equal(c.vencedores.length, 0); assert.equal(await p.isVisible('#chamada'), false); }
    console.log(`     ${qual}, rodada ${s}: ${titulo} | ${vivos[0]?.nivel ?? 'ninguém'} | ${f.mortos} mortes | ${f.acordou} acordaram`);
    await p.waitForTimeout(350); await p.screenshot({ path: `${pasta}fim-${qual}.png` }); await p.click('#abrir-completo');
    if (qual === 'quase') { await p.locator('#folha').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await p.screenshot({ path: `${pasta}fim-quase-embaixo.png` }); }
    await p.click('#ver-bairro'); assert.equal(await p.isVisible('#resumo'), false); await p.click('#placar'); assert.ok(await p.isVisible('#resumo'));
  }
  ok('cinco finais: ranking, empate, sem vencedor e eliminados iguais aos da simulação; ninguém ressuscita e todo desmaiado acorda');
  await p.locator('#podio li button').first().click(); assert.ok(await p.isVisible('#ficha')); assert.equal(await p.isVisible('#resumo'), false); ok('o nome no resumo leva até o morador'); await p.click('#placar');
  await p.click('#mais-uma'); const z = await p.evaluate(() => { const m = window.boteco.mundo; return { t: m.t, mortes: m.mortes.length, limpos: m.pessoas.every((q) => q.estado !== 'morto' && q.trauma === 0 && q.vida === 100 && q.bagunca.dano === 0 && q.nivel === 1 && q.experiencia === 0 && Object.values(q.bagunca.feitos).every((v) => v === 0)), marcas: window.boteco.palco.marcasDeSangue }; });
  assert.ok(z.t < 1 && z.limpos && z.mortes === 0 && z.marcas === 0); assert.equal(await p.isVisible('#resumo'), false); assert.equal(await p.isVisible('#placar'), false); ok('nova rodada devolve todo mundo, zera os níveis e limpa o chão');
  await p.close();
}

async function aparencia() {
  const p = await pagina(1600, 900, aqui(MORTES, VIOLENTA)), agora = () => p.evaluate(() => window.boteco.palco.render.info.render.triangles);
  // A sombra não é redesenhada em todo quadro, e quando é entra na conta. O menor de vários quadros é sempre um sem ela. O cenário entra nas duas contas.
  const triangulos = async () => { let menor = Infinity; for (let i = 0; i < 8; i++) { await p.waitForTimeout(150); menor = Math.min(menor, await agora()); } return menor; };
  const foto = (n) => p.locator('#tela').screenshot({ path: `${pasta}${n}.png` });
  await p.click('#iniciar'); await vestir(p, 'original'); // em pixel art a conta de triângulos é a do último passe
  for (let i = 0; i < 90 && await p.evaluate(() => window.boteco.palco.marcasDeSangue) <= 10; i++) await avancar(p, 1); await p.keyboard.press('Space'); await p.waitForTimeout(300);
  const a = await est(p), low = await triangulos(), com = await foto('sangue-ligado'); assert.ok(await p.evaluate(() => window.boteco.palco.marcasDeSangue) > 10);
  await naBarra(p, '#ver-opcoes'); await p.uncheck('#op-sangue'); await p.waitForTimeout(200); const sem = await foto('sangue-desligado'); assert.notDeepEqual(com, sem);
  await p.evaluate(() => window.boteco.palco.trocarModelo('macio', window.boteco.mundo)); await p.waitForTimeout(300); const macio = await triangulos(); await foto('modelo-macio-na-cena');
  assert.ok(macio > low * 1.5, `${macio} contra ${low}`); assert.equal((await est(p)).ass, a.ass);
  assert.equal(await p.evaluate(() => window.boteco.palco.modelo), 'macio'); assert.equal(a.ass, semTela(MORTES, a.tick, VIOLENTA));
  ok(`sangue desligado e troca de modelo não mudam a rodada, nem ao vivo (${low} e ${macio} triângulos na cena)`);
  await p.reload(); await p.waitForFunction(() => window.boteco);
  assert.equal(await p.evaluate(() => window.boteco.palco.sangue), false); ok('a escolha do sangue continua ao reabrir');
  const velho = JSON.stringify({ sangue: false, facetado: true, estilo: 'original' }); await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('boteco.visual', v); }, velho); await p.reload(); await p.waitForFunction(() => window.boteco);
  assert.deepEqual(await p.evaluate(() => [window.boteco.palco.sangue, window.boteco.palco.grossura, localStorage.getItem('boteco.visual')]), [false, 'medio', velho]); ok('das preferências da versão 5 vale o sangue, e elas ficam como estavam');
  await p.close();
}

async function telas() {
  for (const [w, h] of [[1920, 1080], [1024, 768], [390, 844]]) {
    const p = await pagina(w, h, aqui(LONGA)); await p.waitForTimeout(500); await p.click('#iniciar');
    await avancar(p, 31.4); await naBarra(p, '#ver-opcoes'); await p.waitForTimeout(400);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const cabe = await p.evaluate(() => { const r = document.getElementById('opcoes').getBoundingClientRect(), n = document.getElementById('barra').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= n.top + 1; });
    assert.ok(cabe, `opções não cabem em ${w}×${h}`);
    await p.screenshot({ path: `${pasta}tela-${w}.png` }); await naBarra(p, '#ver-opcoes');
    await mudar(p, { semente: QUASE, ajustes: { ...PEQUENA.ajustes, ...VIOLENTA } }); await ateOFim(p); await p.waitForTimeout(400);
    await p.click('#abrir-completo');
    const res = await p.evaluate(() => { const r = document.getElementById('papelao').getBoundingClientRect(), n = document.getElementById('mais-uma').getBoundingClientRect(), c = document.querySelector('#folha'); c.scrollTop = 9999; return { cabe: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && (r.right <= n.left || r.bottom <= n.top + 1), rola: c.scrollHeight <= c.clientHeight || c.scrollTop > 0, lados: c.scrollWidth <= c.clientWidth, alto: c.clientHeight }; });
    assert.ok(res.cabe && res.rola && res.lados && res.alto > 150, `resumo em ${w}×${h}: ${JSON.stringify(res)}`);
    await p.evaluate(() => { document.querySelector('#folha').scrollTop = 0; }); await p.click('#abrir-completo'); await p.screenshot({ path: `${pasta}resumo-${w}.png` }); await p.close();
  }
  ok('telas 1920, 1024 e 390 sem rolagem lateral e com opções e resumo inteiros');
}

async function medicao() {
  const p = await pagina(1280, 720, aqui(8)); await p.click('#iniciar'); await avancar(p, 5);
  const r = await p.evaluate(async () => { const g = window.boteco, antes = g.mundo.tick; const m = await g.medir({ semente: 8, cargas: ['ladeira', 50], aquecimento: 200, lotes: 5, passosPorLote: 10, lotesDesenho: 5, quadrosPorLote: 2, aquecimentoDesenho: 2, sinteticos: [100], largura: 640, altura: 360 }); return { m, parado: g.mundo.tick - antes <= 6 }; });
  assert.deepEqual(r.m.linhas.map((l) => l.simulados), [120, 50]); assert.ok(r.parado); assert.ok(r.m.linhas.every((l) => l.desenho.chamadas > 5 && l.combinado.completo.mediana > 0));
  const a = await est(p); await p.waitForTimeout(300); assert.ok((await est(p)).tick > a.tick); ok('a medição para o jogo e devolve o jogo');
  await p.close();
}

const partes = { controles, ajustes, finais, aparencia, telas }, quais = process.argv.slice(2);
await fazer(Object.keys(partes).filter((n) => !quais.length || quais.includes(n)), (n) => partes[n]().catch((e) => { console.log('FALHA', n, e.message.slice(0, 600)); process.exitCode = 1; }));
if (!quais.length || quais.includes('medicao')) await medicao();
assert.deepEqual(rede, []); ok('nenhum acesso à rede');
assert.deepEqual(erros, []); ok('nenhum erro ou aviso no console');
await b.close();
