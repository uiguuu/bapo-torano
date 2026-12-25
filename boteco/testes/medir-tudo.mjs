// O antes e o depois da V11 com um comando só: npm run comparar-versoes
// Mede a abertura, o tempo de cada quadro, o tempo da placa e o FPS na tela. No fim diz quantas vezes melhorou e guarda tudo em medicoes/v11/.
// Palavras que podem vir depois do comando, todas opcionais, sem traços nem vírgulas, que o PowerShell troca:
//   curto                       só para ver se funciona; os números não valem
//   cenas=ladeira+vila+patio    lugares; o pátio, com 1000, só existe nas versões antigas
//   lento=1+4  partes=abertura+quadro+fps    quantas vezes atrasar o processador, e o que medir
//   v10=arquivo.html  inicial=arquivo.html  agora=arquivo.html
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { LENTO, NAVEGADOR } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';

const palavras = process.argv.slice(2).map((a) => a.replace(/^-+/, ''));
const opcao = (nome, padrao) => palavras.find((a) => a.startsWith(`${nome}=`))?.slice(nome.length + 1) ?? padrao;
const curto = palavras.includes('curto'), VARIOS = /[+,]/, partes = opcao('partes', 'abertura+quadro+fps').split(VARIOS);
const lentos = opcao('lento', '1+4').split(VARIOS).map(Number), cenas = opcao('cenas', 'ladeira+vila').split(VARIOS);
const QUANTO = curto ? { aberturas: 1, blocos: 3, quadros: 6, voltas: 1, segundos: 3 } : { aberturas: 5, blocos: 12, quadros: LENTO === 1 ? 30 : 10, voltas: 2, segundos: 8 };

/** Rodada, instante perto do auge da briga e quantos metros aparecem na vertical. 0 é o mapa inteiro. */
const LUGARES = {
  ladeira: { nome: 'Ladeira', endereco: ladeira(124, 48), t: 48, vistas: { geral: 0, 'de perto': 8 } },
  vila: { nome: 'Vila com 1000', endereco: '#mapa=vila&rodada=1&moradores=1000&t=66', t: 66, vistas: { geral: 0, 'de perto': 8 } },
  patio: { nome: 'Pátio com 1000', endereco: '#mapa=patio&rodada=8&moradores=1000&t=30', t: 30, vistas: { geral: 0, 'de perto': 9 } },
};

const raiz = fileURLToPath(new URL('../../', import.meta.url)), rascunho = mkdtempSync(join(tmpdir(), 'bapo-versoes-'));
const linhas = [], dizer = (texto = '') => { console.log(texto); linhas.push(texto); };
const git = (...args) => execFileSync('git', args, { cwd: raiz, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
/** Tira um arquivo do histórico sem passar pelo terminal, que no Windows estraga os acentos. Null se não der. */
function doGit(commit, arquivo, nome) {
  try { const destino = join(rascunho, `${nome}.html`); writeFileSync(destino, git('show', `${commit}:${arquivo}`)); return destino; } catch { return null; }
}
const PRIMEIRA = '4e68c59', LEVE = '3acc854', ANTIGA = 'arquivo/versoes-antigas/Ladeira-v10.html';
const pedido = (nome) => { const a = opcao(nome); return a && (existsSync(resolve(a)) ? resolve(a) : null); };
function acharVersoes() {
  const noDisco = (a) => (existsSync(join(raiz, a)) ? join(raiz, a) : null);
  const todas = [
    { nome: 'V10', arquivo: opcao('v10') ? pedido('v10') : noDisco(ANTIGA) ?? doGit(PRIMEIRA, ANTIGA, 'v10'), falta: `não achei ${ANTIGA}, nem na pasta nem no git` },
    { nome: 'V11 inicial', arquivo: opcao('inicial') ? pedido('inicial') : doGit(PRIMEIRA, 'Ladeira-v11.html', 'inicial'), falta: `não consegui pegar o commit ${PRIMEIRA} pelo git; tente "git fetch --unshallow" ou "git pull"` },
    { nome: 'agora', arquivo: opcao('agora') ? pedido('agora') : noDisco('Ladeira-v11.html'), falta: 'não achei Ladeira-v11.html; rode "npm run build"' },
  ];
  for (const v of todas) if (!v.arquivo) dizer(`Aviso: ${v.nome} fica de fora: ${opcao(v.nome === 'V11 inicial' ? 'inicial' : v.nome.toLowerCase()) ? 'o arquivo pedido não existe' : v.falta}.`);
  return todas.filter((v) => v.arquivo).map(({ nome, arquivo }) => ({ nome, url: pathToFileURL(arquivo).href }));
}

const ordenar = (v) => v.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
const ponto = (v, k) => { const o = ordenar(v); return o.length ? o[Math.min(o.length - 1, Math.floor(o.length * k))] : null; }, mediana = (v) => ponto(v, 0.5);
const numero = (x, casas = 1) => (x === null ? '?' : x.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }));
/** Quantas vezes o antes é maior que o depois, com a faixa em que caiu a maior parte dos pares medidos lado a lado. */
function razao(antes, depois) {
  const pares = antes.map((a, i) => a / depois[i]); return { vezes: mediana(pares), de: ponto(pares, 0.1), ate: ponto(pares, 0.9) };
}
function frase({ vezes, de, ate }, bom, ruim) {
  if (vezes === null) return 'sem medida'; const faixa = `(de ${numero(de)} a ${numero(ate)})`; if (de > 0.9 && ate < 1.1) return `igual ${faixa}`;
  if (de < 1 && ate > 1) return `sem diferença clara ${faixa}`;
  return vezes > 1 ? `${numero(vezes)}x ${bom} ${faixa}` : `${numero(1 / vezes)}x ${ruim} (de ${numero(1 / ate)} a ${numero(1 / de)})`;
}
const ritmo = (lento) => (lento === 1 ? 'processador normal' : `processador ${lento}x mais lento`);
/** Uma medida de várias versões: os valores de cada uma e a comparação de cada antiga com a de agora. Devolve só as comparações, para o resumo. */
function comparar(titulo, medidas, unidade, casas, bom, ruim) {
  dizer(`  ${titulo}: ${medidas.map((m) => `${m.nome} ${numero(mediana(m.valores), casas)} ${unidade}`).join(' | ')}`);
  const depois = medidas.findLast((m) => !m.outraRodada), antigas = medidas.filter((m) => m !== depois && !m.outraRodada);
  const frases = antigas.map((m) => `${depois.nome} contra ${m.nome}: ${frase(razao(m.valores, depois.valores), bom, ruim)}`); for (const f of frases) dizer(`      ${f}`);
  return frases;
}

// ------------------------------------------------------------- dentro da página
/** Vale para as duas medidas: sorteio fixo, um freio para o jogo não andar sozinho e o relógio da abertura. */
function preparar(abertura) {
  let s = 1; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pedir = window.requestAnimationFrame.bind(window), freio = (window.__freio = { preso: false, fila: [], soltar: () => { freio.preso = false; for (const f of freio.fila.splice(0)) pedir(f); } });
  window.requestAnimationFrame = (f) => pedir((t) => { if (freio.preso) freio.fila.push(f); else f(t); });
  if (!abertura) return;
  const r = (window.__abertura = { placa: 0, jogando: 0 });
  const ver = () => {
    const botao = document.getElementById('iniciar'), pintado = botao && (botao.style.backgroundImage || botao.style.width || botao.querySelector('canvas'));
    // Aperta Começar assim que ele aparece, como quem tem pressa. Jogando é quando a rodada já foi desenhada.
    if (!r.placa && pintado) pedir(() => { if (!r.placa) { r.placa = performance.now(); setTimeout(() => botao.click()); } });
    if (r.placa && window.boteco?.partida.valendo) { pedir(() => pedir(() => { r.jogando ||= performance.now(); })); return; }
    pedir(ver);
  };
  pedir(ver);
}
/** Volta ao instante combinado, no visual completo, e olha para onde há mais gente brigando. */
function posicionar([t, metros]) {
  const { partida, palco, folego, irPara } = window.boteco, { camera } = palco, sozinha = document.getElementById('camera-auto');
  window.__freio.preso = true; irPara(t); while (partida.procurando) partida.procurar();
  if (sozinha.getAttribute('aria-pressed') === 'true') sozinha.click();
  if (folego) { folego.nivel = 0; folego.esperar(); palco.aliviar(0); }
  const briga = partida.mundo.pessoas.filter((q) => ['perseguindo', 'preparando', 'golpeando', 'rondando', 'discutindo'].includes(q.estado));
  const perto = briga.map((a) => briga.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 5).length), foco = briga[perto.indexOf(Math.max(...perto))];
  camera.enquadrar(); if (metros && foco) camera.focar(foco.x, foco.z, metros); for (let i = 0; i < 5; i++) camera.quadro(30, { x: 0, y: 0 });
  for (let i = 0; i < 4; i++) { partida.passo(); palco.atualizar(partida.mundo, 1, 1 / 60); palco.desenhar(1 / 60); }
  return partida.mundo.assinatura();
}
/** Um bloco de quadros seguidos, um passo da simulação em cada um. O tempo da placa cobre só o desenho. */
async function bloco(quadros) {
  const { partida, palco } = window.boteco, gl = palco.render.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), DT = 1 / 60;
  const esperar = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)), consultas = []; esperar();
  let processador = 0; const inicio = performance.now();
  for (let i = 0; i < quadros; i++) {
    const a = performance.now(); partida.passo(); palco.atualizar(partida.mundo, 1, DT); const q = ext && gl.createQuery(); if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    palco.desenhar(DT); if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); consultas.push(q); } gl.flush(); processador += performance.now() - a;
  }
  esperar(); const quadro = (performance.now() - inicio) / quadros; await new Promise((ok) => setTimeout(ok, 10));
  const falhou = !ext || gl.getParameter(ext.GPU_DISJOINT_EXT), prontas = consultas.filter((q) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE));
  const tempos = prontas.map((q) => gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6).sort((a, b) => a - b); for (const q of consultas) gl.deleteQuery(q);
  return { quadro, processador: processador / quadros, placa: falhou || !tempos.length ? null : tempos[tempos.length >> 1], assinatura: partida.mundo.assinatura() };
}
/** O jogo andando sozinho, como para quem assiste. Só esta página anda; as outras ficam no freio. */
async function exibidos(segundos) {
  const { palco, folego } = window.boteco, desenhar = palco.desenhar, v = []; let antes = 0;
  window.__freio.soltar(); await new Promise((ok) => setTimeout(ok, 700));
  palco.desenhar = function (dt) { desenhar.call(this, dt); const t = performance.now(); if (antes) v.push(t - antes); antes = t; };
  const inicio = performance.now(); await new Promise((ok) => setTimeout(ok, segundos * 1000));
  const fps = (v.length / (performance.now() - inicio)) * 1000; palco.desenhar = desenhar; window.__freio.preso = true; v.sort((a, b) => a - b);
  return { fps, lento1: v[Math.floor(v.length * 0.99)] ?? null, nivel: folego?.nivel ?? null };
}

// ------------------------------------------------------------- as medidas
const comeco = Date.now(), andamento = (texto) => console.log(`[${numero((Date.now() - comeco) / 60000)} min] ${texto}`);
const vaiEVem = (lista, volta) => (volta % 2 ? lista.toReversed() : lista);
async function pagina(b, { url }, endereco, lento, abertura) {
  const contexto = await b.newContext({ viewport: { width: 1920, height: 1080 } }), p = await contexto.newPage(), cdp = await contexto.newCDPSession(p);
  p.setDefaultTimeout(120000 * LENTO); await p.addInitScript(preparar, abertura); const atrasar = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate });
  if (lento > 1) await atrasar(lento); await p.goto(url + endereco, { waitUntil: 'commit' });
  return { p, atrasar, fechar: () => contexto.close() };
}
async function medirAbertura(b, versoes) {
  const uma = async (v, lento) => {
    const { p, fechar } = await pagina(b, v, ladeira(124), lento, true);
    try { await p.waitForFunction(() => window.__abertura?.jogando); return await p.evaluate(() => window.__abertura); } finally { await fechar(); }
  };
  andamento('Abertura, aquecendo'); for (const v of versoes) await uma(v, 1); // a primeira de cada uma não conta
  const tudo = [];
  for (const lento of lentos) {
    const medidas = versoes.map((v) => ({ nome: v.nome, vezes: [] })); andamento(`Abertura, ${ritmo(lento)}`);
    for (let i = 0; i < QUANTO.aberturas; i++) for (const k of vaiEVem([...versoes.keys()], i)) medidas[k].vezes.push(await uma(versoes[k], lento));
    tudo.push({ lento, medidas });
  }
  return tudo;
}
async function medirLugar(b, versoes, chave) {
  const lugar = LUGARES[chave], abertas = []; andamento(`${lugar.nome}: abrindo e levando a rodada até ${lugar.t} s`);
  const abrir = async (v) => {
    const aba = await pagina(b, v, lugar.endereco, 1, false); await aba.p.waitForFunction(() => window.boteco && window.boteco.pronto !== false);
    await aba.p.evaluate(() => { window.__freio.preso = true; }); await aba.p.click('#iniciar');
    // Um lugar que a versão não tem abre outro no lugar dele, e a comparação não valeria.
    if (await aba.p.evaluate(() => window.boteco.partida.rodada.mapa) !== chave) { dizer(`Aviso: ${v.nome} não tem ${lugar.nome} e fica de fora desta parte.`); await aba.fechar(); return; }
    abertas.push({ ...aba, nome: v.nome, assinatura: await aba.p.evaluate(posicionar, [lugar.t, 0]) });
  };
  for (const v of versoes) await abrir(v);
  if (!abertas.length) throw new Error('nenhuma versão tem este lugar');
  // Se o bairro ou as regras mudaram desde a V11 inicial, a rodada é outra e a comparação não vale. Entra a V11 leve de 24/12, com o mesmo bairro da inicial.
  if (abertas.length > 1 && abertas.at(-1).assinatura !== abertas[0].assinatura) {
    const arquivo = doGit(LEVE, 'Ladeira-v11.html', 'leve'); if (arquivo) { await abrir({ nome: 'V11 leve', url: pathToFileURL(arquivo).href }); abertas.splice(-2, 2, ...abertas.slice(-2).reverse()); }
  }
  const tudo = [], pontas = abertas.map((a) => ({ nome: a.nome, outraRodada: a.assinatura !== abertas[0].assinatura }));
  const juntar = async (medir, voltas) => {
    const soma = abertas.map(() => []); for (let i = 0; i < voltas; i++) for (const k of vaiEVem([...abertas.keys()], i)) soma[k].push(await medir(abertas[k]));
    return pontas.map((ponta, k) => ({ ...ponta, vezes: soma[k] }));
  };
  const conferir = ({ vista, quadro }) => { // a mesma rodada, bloco por bloco
    const mesmas = quadro.filter((m) => !m.outraRodada); if (mesmas.some((m) => m.vezes.some((v, i) => v.assinatura !== mesmas[0].vezes[i].assinatura))) falhas.push(`${lugar.nome}, ${vista}: as rodadas se separaram, a comparação não vale`);
  };
  for (const lento of lentos) for (const [vista, metros] of Object.entries(lugar.vistas)) {
    const linha = { lugar: lugar.nome, vista, lento }; andamento(`${lugar.nome}, ${vista}, ${ritmo(lento)}`);
    const arrumar = async () => { for (const a of abertas) { await a.atrasar(1); await a.p.evaluate(posicionar, [lugar.t, metros]); await a.atrasar(lento); } };
    if (partes.includes('quadro')) { await arrumar(); linha.quadro = (await juntar((a) => a.p.evaluate(bloco, QUANTO.quadros), QUANTO.blocos + 1)).map((m) => ({ ...m, vezes: m.vezes.slice(1) })); conferir(linha); }
    if (partes.includes('fps')) { await arrumar(); linha.fps = await juntar((a) => a.p.evaluate(exibidos, QUANTO.segundos), QUANTO.voltas); }
    tudo.push(linha);
  }
  const placa = await abertas[0].p.evaluate(() => { const gl = window.boteco.palco.render.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); });
  for (const a of abertas) await a.fechar(); return { placa, tudo };
}

/** Primeiro tudo; no fim, o que interessa de cada cena. */
function contarTudo(dados) {
  const curtas = [], de = (medidas, campo, divide = 1) => medidas.map((m) => ({ ...m, valores: m.vezes.map((v) => (v[campo] ?? NaN) / divide) }));
  const titulo = (texto) => { dizer(); dizer(texto); }, guardar = (texto, frases) => curtas.push(texto, ...frases.map((f) => `    ${f}`));
  for (const { lento, medidas } of dados.abertura ?? []) {
    titulo(`Abertura, ${ritmo(lento)}`);
    guardar(`Abertura até a tela inicial, ${ritmo(lento)}`, comparar('até a tela inicial', de(medidas, 'placa', 1000), 's', 2, 'mais rápido', 'mais demorado'));
    guardar(`Abertura até a rodada na tela, ${ritmo(lento)}`, comparar('até a rodada na tela', de(medidas, 'jogando', 1000), 's', 2, 'mais rápido', 'mais demorado'));
  }
  for (const l of dados.lugares) {
    const onde = `${l.lugar}, ${l.vista}, ${ritmo(l.lento)}`, peso = ['ms', 1, 'mais leve', 'mais pesado']; titulo(onde); let frases = [], fps = '';
    if ((l.quadro ?? l.fps)?.some((m) => m.outraRodada)) dizer('  A rodada de agora é outra. Ela aparece aqui, mas quem é comparada é a V11 leve, de 24/12, que joga a mesma da inicial.');
    if (l.quadro) {
      frases = comparar('quadro inteiro', de(l.quadro, 'quadro'), ...peso); comparar('só processador', de(l.quadro, 'processador'), ...peso);
      if (l.quadro.every((m) => m.vezes.some((v) => v.placa))) comparar('só placa', de(l.quadro, 'placa'), ...peso); else dizer('  só placa: este navegador não informa');
    }
    if (l.fps) dizer((fps = `  FPS na tela: ${de(l.fps, 'fps').map((m) => `${m.nome} ${numero(mediana(m.valores), 0)}${m.vezes.at(-1).nivel ? ` (com alívio ${m.vezes.at(-1).nivel} de 3)` : ''}`).join(' | ')}`));
    guardar(onde, frases); if (fps) curtas.push(`  ${fps}`);
  }
  titulo('RESUMO. "2,0x mais leve" é metade do tempo por quadro. Entre parênteses, a faixa das repetições. O FPS deste teste não passa de 60.'); for (const c of curtas) dizer(c);
}

const versoes = acharVersoes(), dados = { quando: new Date().toISOString(), curto, computador: `${cpus()[0]?.model.trim()}, ${Math.round(totalmem() / 2 ** 30)} GB`, versoes: versoes.map((v) => v.nome), lugares: [] };
if (versoes.length < 2) { console.log('Preciso de pelo menos duas versões para comparar.'); rmSync(rascunho, { recursive: true, force: true }); process.exit(1); }
console.log(`\nVou comparar: ${dados.versoes.join(', ')}.\nFeche os outros programas, OBS e navegador inclusive, e não use o computador durante o teste.\nLeva uns ${curto ? '3' : '15'} minutos. Nenhuma janela abre; o andamento aparece aqui.\n`);
if (process.stdin.isTTY) { const teclado = createInterface({ input: process.stdin, output: process.stdout }); await teclado.question('Aperte Enter para começar. '); teclado.close(); }

const b = await chromium.launch(NAVEGADOR), falhas = [];
const tentar = async (nome, f) => { try { return await f(); } catch (e) { falhas.push(`${nome}: ${e.message.split('\n')[0]}`); andamento(`${nome} falhou, vou para a próxima parte`); } };
dizer(`Bapo Torano, comparação de versões, ${new Date().toLocaleString('pt-BR')}${curto ? '. MODO CURTO: os números não valem' : ''}`); dizer(`Computador: ${dados.computador}. Navegador ${b.version()}.`);
if (partes.includes('abertura')) dados.abertura = await tentar('Abertura', () => medirAbertura(b, versoes));
for (const c of partes.some((p) => p !== 'abertura') ? cenas : []) {
  if (!LUGARES[c]) { falhas.push(`${c}: não conheço esse lugar`); continue; }
  const r = await tentar(LUGARES[c].nome, () => medirLugar(b, versoes, c)); if (r) { dados.placa = r.placa; dados.lugares.push(...r.tudo); }
}
await b.close(); rmSync(rascunho, { recursive: true, force: true });
if (dados.placa) dizer(`Placa: ${dados.placa}`); if (/swiftshader|basic render|llvmpipe/i.test(dados.placa ?? '')) dizer('Aviso: sem placa de vídeo. Os tempos servem só de indicação.');
contarTudo(dados); for (const f of falhas) dizer(`Não deu certo: ${f}`); dados.falhas = falhas; dados.minutos = +((Date.now() - comeco) / 60000).toFixed(1);
const pasta = fileURLToPath(new URL('../medicoes/v11/', import.meta.url)), nome = `comparacao-${dados.quando.slice(0, 16).replace(/[-:]/g, '').replace('T', '-')}${curto ? '-curto' : ''}`; mkdirSync(pasta, { recursive: true });
writeFileSync(join(pasta, `${nome}.txt`), linhas.join('\n') + '\n'); writeFileSync(join(pasta, `${nome}.json`), JSON.stringify(dados, null, 1) + '\n');
console.log(`\nLevou ${numero(dados.minutos)} min. Guardado em ${join(pasta, nome)}.txt e .json`); process.exitCode = falhas.length ? 1 : 0;
