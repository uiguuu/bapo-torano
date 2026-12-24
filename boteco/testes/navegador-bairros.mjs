// O bairro sorteado com o desenho mais leve, no HTML final: abrir direto monta uma vez só; trocar de rodada e de mapa dá a mesma imagem que abrir direto, com a sombra certa e sem acumular nada.
// Uso: node testes/navegador-bairros.mjs [pasta para guardar as fotos]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { rodadaPadrao } from '../src/jogo/partida.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';
import { abrirBoteco, LENTO, recadoDoProcessador } from './navegador/abrir.mjs';

const { b, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), url = new URL('../../Ladeira-v11.html', import.meta.url).href, pasta = process.argv[2], TETO = 50;
if (pasta) mkdirSync(pasta, { recursive: true });
const placas = (n) => vilaDe(n).lugares.map((l) => l.obra.placa).sort();

/** Abre a página com um caderno do lado: que placas foram pintadas, o que a placa de vídeo criou e quem apertou Começar cedo. */
async function pagina(endereco, cedo = '') {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(60000 * LENTO);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !recadoDoProcessador(m.text()) && erros.push(m.text())); p.on('pageerror', (e) => erros.push(e.message)); p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) rede.push(r.url()); });
  await p.addInitScript(`window.pintadas = []; window.programas = 0; {
    const f = CanvasRenderingContext2D.prototype.fillText, l = WebGL2RenderingContext.prototype.linkProgram;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { if (this.canvas.width === 1024) pintadas.push(t); return f.call(this, t, ...r); }; // os letreiros do bairro têm sempre esta largura
    WebGL2RenderingContext.prototype.linkProgram = function (...r) { programas++; return l.apply(this, r); };
    const ver = () => { const q = document.getElementById('iniciar'); if (!q?.querySelector('canvas')) return setTimeout(ver, 1); ${cedo} }; ver();
  }`);
  await p.goto(url + endereco); await p.waitForFunction(() => window.boteco); return p;
}
/** O nome da vila tem sombra: são duas pinturas do mesmo texto. */
const NOME = ['VILA SÃO JORGE', 'VILA SÃO JORGE'], lidas = (p) => p.evaluate(() => window.pintadas.splice(0).sort());

// ------------------------------------------------------------- abertura
for (const [caso, endereco, cedo] of [
  ['sem pressa', '#mapa=vila&rodada=17'], ['com instante', '#mapa=vila&rodada=17&t=3'],
  ['com lista de nomes e clique cedo', '#mapa=vila&rodada=17', "document.getElementById('nomes').value = Array.from({ length: 2000 }, (_, i) => 'Pessoa ' + i).join('\\n'); q.click();"],
  ['com instante, nomes e clique cedo', '#mapa=vila&rodada=17&t=3', "document.getElementById('nomes').value = 'Fulano\\nBeltrana'; q.click();"],
]) {
  const p = await pagina(endereco, cedo); if (!cedo) await p.click('#iniciar');
  await p.waitForFunction(() => window.boteco.partida.valendo && !window.boteco.partida.procurando);
  assert.deepEqual(await lidas(p), [...placas(17), ...NOME].sort(), caso); assert.deepEqual(await p.evaluate(() => window.boteco.partida.rodada), rodadaPadrao('vila', 17));
  const nomes = await p.evaluate(() => window.boteco.mundo.pessoas.map((x) => x.nome)); if (cedo) assert.ok(caso.includes('instante') ? nomes.includes('Fulano') && nomes.includes('Beltrana') : nomes.every((n) => n.startsWith('Pessoa ')), 'nomes'); assert.ok(new Set(nomes).size >= 1000);
  await p.close(); ok(`abertura ${caso}: o bairro certo, montado uma vez só`);
}
{ const p = await pagina('#mapa=vila&t=2'); await p.click('#iniciar'); await p.waitForFunction(() => window.boteco.partida.valendo && !window.boteco.partida.procurando);
  const n = await p.evaluate(() => window.boteco.mundo.semente); assert.deepEqual(await lidas(p), [...placas(n), ...NOME].sort()); await p.close(); ok('sem número de rodada, o bairro sorteado atrás da tela inicial é o que vale'); }

// ------------------------------------------------------------- trocas
/** Dali em diante quem manda nos quadros é o teste, e o acaso dos efeitos é sempre o mesmo. */
const preparar = (p) => p.evaluate(() => {
  window.requestAnimationFrame = () => 0; const g = window.boteco, P = g.palco, o = document.createElement('canvas'), k = o.getContext('2d', { willReadFrequently: true }); o.width = 960; o.height = 540; P.poucosQuadros = false;
  let s = 1; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const foto = () => { P.desenhar(0); k.drawImage(P.render.domElement, 0, 0); return k.getImageData(0, 0, 960, 540).data; };
  window.diferenca = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) d++; return d; };
  /** Chega ao instante pedido, anda um segundo e fotografa de longe e de perto. Cada foto também com a sombra toda refeita. */
  window.fotografar = (vistas) => {
    while (g.partida.procurando) g.partida.procurar(); const a = document.getElementById('camera-auto'); if (a.getAttribute('aria-pressed') === 'true') a.click();
    P.camera.enquadrar(); P.camera.quadro(30, { x: 0, y: 0 }); P.atualizar(g.mundo, 1, 0); s = 12345; P.efeitos.tGas = 0; P.assentar(g.mundo, g.partida.cronica.eventos); // o three também sorteia ao criar coisas, então os cacos só caem depois de tudo existir. E quem está fora do quadro não é calculado, então a câmera sai sempre do mesmo lugar
    for (let i = 0; i < 60; i++) { g.partida.passo(); P.atualizar(g.mundo, 1, 1 / 60); } for (let i = 0; i < 80; i++) P.atualizar(g.mundo, 1, 0); // as copas terminam de aparecer
    window.fotos = vistas.map(([x, z, m]) => { P.camera.enquadrar(); P.camera.quadro(30, { x: 0, y: 0 }); if (m) P.camera.focar(x, z, m); P.camera.quadro(30, { x: 0, y: 0 }); P.atualizar(g.mundo, 1, 0); foto(); const f = foto(); P.sombra.guardar = false; const refeita = foto(); P.sombra.guardar = true; foto(); return { f, url: o.toDataURL(), sombra: diferenca(f, refeita) }; });
    return { sombra: fotos.map((x) => x.sombra), ass: g.mundo.assinatura(), planta: g.mundo.planta.lugares?.map((l) => l.nome).join('|'), urls: fotos.map((x) => x.url) };
  };
});
/** O mapa inteiro, o bar com os vizinhos, a feira com a praça e os lotes de baixo. */
const VISTAS = [[0, 0, 0], [3, 0, 18], [-4, 17, 22], [18, 44, 20]], T = 40;
const guardar = (nome, urls) => { if (pasta) urls.forEach((u, i) => writeFileSync(`${pasta}/${nome}-${i}.png`, Buffer.from(u.split(',')[1], 'base64'))); };
const p = await pagina(`#mapa=vila&rodada=1`); await p.click('#iniciar'); await preparar(p); const trocada = new Map();
/** Onde duas peças ficam exatamente na mesma profundidade, vence a que a placa desenha por último, e a ordem muda conforme o que foi criado antes. São uns poucos pontos soltos entre os 518 mil da foto. Na ladeira, o cachorro ainda passeia por conta própria: só ele pode estar em outro lugar da calçada. */
const EMPATE = { vila: 40, ladeira: 2500 };
const PASSEIO = [['vila', 2], ['vila', 3], ['vila', 4], ['ladeira', 3], ['vila', 5], ['vila', 3]];
for (const [mapa, n] of PASSEIO) {
  await lidas(p); const r = await p.evaluate(([e, v]) => { window.boteco.abrir(e); return window.fotografar(v); }, [`#mapa=${mapa}&rodada=${n}&t=${T}`, mapa === 'vila' ? VISTAS : [[0, 0, 0], [0, 6, 14]]]);
  assert.ok(r.sombra.every((d) => d === 0), `${mapa} ${n}: sombra de outro bairro (${r.sombra})`); trocada.set(`${mapa} ${n}`, r); guardar(`${mapa}-${n}-trocado`, r.urls);
}
ok(`${PASSEIO.map((x) => x.join(' ')).join(' → ')}: a sombra guardada é sempre a do bairro da vez`);
for (const [mapa, n] of [['vila', 4], ['ladeira', 3], ['vila', 5], ['vila', 3]]) {
  const d = await pagina(`#mapa=${mapa}&rodada=${n}&t=${T}`); await preparar(d); await d.click('#iniciar'); const v = mapa === 'vila' ? VISTAS : [[0, 0, 0], [0, 6, 14]], r = await d.evaluate((v) => window.fotografar(v), v), t = trocada.get(`${mapa} ${n}`); guardar(`${mapa}-${n}-direto`, r.urls);
  assert.equal(r.ass, t.ass); assert.equal(r.planta, t.planta);
  const dif = await d.evaluate(async (urls) => { const o = document.createElement('canvas'), k = o.getContext('2d', { willReadFrequently: true }); o.width = 960; o.height = 540; const r = []; for (const [i, u] of urls.entries()) { const m = new Image(); m.src = u; await m.decode(); k.drawImage(m, 0, 0); r.push(window.diferenca(k.getImageData(0, 0, 960, 540).data, window.fotos[i].f)); } return r; }, t.urls);
  assert.ok(dif.every((x) => x <= EMPATE[mapa]), `${mapa} ${n}: a imagem depois das trocas não é a de abrir direto (${dif} pixels)`); await d.close(); ok(`${mapa} ${n}: trocar e abrir direto dão a mesma imagem (${dif} pontos)`);
}

// ------------------------------------------------------------- memória e volta no tempo
const conta = () => p.evaluate(() => { const g = window.boteco, i = g.palco.render.info; let cenas = 0; g.palco.camera && g.palco.cena.traverse(() => cenas++); return { cenas, programas: i.programs.length, repetidos: i.programs.length - new Set(i.programs.map((x) => x.cacheKey)).size, geometrias: i.memory.geometries, texturas: i.memory.textures, ligados: window.programas }; });
const irA = (e) => p.evaluate((e) => { const g = window.boteco; g.abrir(e); g.avancar(1); for (const m of [0, 9]) { g.palco.camera.enquadrar(); if (m) g.palco.camera.focar(3, 5, m); g.palco.camera.quadro(30, { x: 0, y: 0 }); g.palco.atualizar(g.mundo, 1, 0); g.palco.desenhar(0); } }, e);
const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable'); const memoria = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 2 ** 20; };
await irA('#mapa=vila&rodada=1'); const antes = await conta(), mb = await memoria();
for (let n = 2; n < 14; n++) await irA(`#mapa=vila&rodada=${n}`); await irA('#mapa=vila&rodada=1'); const depois = await conta(), mb2 = await memoria();
assert.deepEqual(depois, antes, 'treze trocas de bairro deixaram rastro, ou a placa preparou programa de novo'); assert.ok(mb2 < mb + 8, `a memória cresceu ${(mb2 - mb).toFixed(1)} MB`);
const ida = async () => { await irA('#mapa=ladeira&rodada=2&moradores=120'); await irA('#mapa=vila&rodada=1'); const { ligados, ...c } = await conta(); return c; }, primeira = await ida(); // a viatura só existe depois do primeiro incêndio, então a conta parte daqui
let mapas; for (let k = 0; k < 4; k++) mapas = await ida(); assert.deepEqual(mapas, primeira); assert.ok(mapas.geometrias <= antes.geometrias && mapas.texturas <= antes.texturas); assert.equal(mapas.repetidos, 0); assert.ok(mapas.programas <= TETO); ok(`trocar de bairro e de mapa não acumula nada: ${mapas.programas} programas, ${mapas.geometrias} formas`);

await lidas(p); const volta = await p.evaluate(() => { const g = window.boteco, P = g.palco, planta = g.mundo.planta, cenario = P.cenario, ir = (t) => { g.irPara(t); while (g.partida.procurando) g.partida.procurar(); P.atualizar(g.mundo, 1, 0); P.desenhar(0); return g.mundo.assinatura(); }, a = ir(20), n = window.programas; ir(4); const b = ir(20); return { igual: a === b, mesma: planta === g.mundo.planta && cenario === P.cenario, programas: window.programas - n }; });
assert.deepEqual([volta, await lidas(p)], [{ igual: true, mesma: true, programas: 0 }, []]); ok('voltar no tempo não refaz o bairro');
assert.deepEqual(erros, []); assert.deepEqual(rede, []); ok('sem rede e sem erro no console'); await b.close();
