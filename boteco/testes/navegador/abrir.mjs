import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

/** Como os testes abrem o Edge: perfil temporário, com placa de vídeo. As configurações do navegador do usuário não mudam. */
const EDGE = { channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] };
/** Em Linux, como na nuvem, não há Edge nem placa: vai o Chromium do Playwright desenhando pelo processador. Serve para ver se funciona e para fotos, nunca para medir. */
const NA_NUVEM = '/opt/pw-browsers/chromium';
const CHROMIUM = { ...(existsSync(NA_NUVEM) && { executablePath: NA_NUVEM }), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
export const NAVEGADOR = process.platform === 'linux' ? CHROMIUM : EDGE;
/** Sem placa são uns 6 quadros por segundo: tudo que é espera vale o triplo. O que se confere depois dela é o mesmo. */
export const LENTO = process.platform === 'linux' ? 3 : 1;
/** Faz as partes de um teste: juntas com placa de vídeo, uma por vez sem ela, porque várias páginas disputando o processador estouram os tempos. */
export const fazer = async (partes, f) => { if (LENTO === 1) await Promise.all(partes.map(f)); else for (const n of partes) await f(n); };
/** Desenhando pelo processador, o Chromium avisa que ler a imagem de volta é lento. Vem do navegador, não do jogo, e com placa não aparece. É o único aviso que não conta como erro, e só em Linux. */
export const recadoDoProcessador = (texto) => process.platform === 'linux' && texto.includes('GPU stall due to ReadPixels');

/** Abre o Ladeira-v11.html final (ou o que estiver em HTML=, contado da raiz: arquivo/versoes-antigas/Ladeira-v7.html) como arquivo local e anota erros do console e acessos à rede. */
export async function abrirBoteco() {
  const b = await chromium.launch(NAVEGADOR), erros = [], rede = [], url = new URL(`../../../${process.env.HTML ?? 'Ladeira-v11.html'}`, import.meta.url).href;
  async function pagina(largura, altura, endereco = '') {
    const p = await b.newPage({ viewport: { width: largura, height: altura } }); p.setDefaultTimeout(30000 * LENTO);
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !recadoDoProcessador(m.text()) && erros.push(m.text()));
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) rede.push(r.url()); });
    await p.goto(url + endereco); await p.waitForFunction(() => window.boteco);
    return p;
  }
  return { b, pagina, erros, rede };
}

/** Espera a rodada chegar ao instante pedido. */
export const chegou = (p) => p.waitForFunction(() => window.boteco && !window.boteco.partida.procurando, null, { timeout: 90000 * LENTO });
/** Troca o desenho por código: original, fino, medio ou grosso. Os HTML até a versão 8 têm um campo para isso, e a tela deles precisa saber. */
export const vestir = (p, estilo) => p.evaluate((e) => { const s = document.getElementById('estilo'); if (s) { s.value = e; s.dispatchEvent(new Event('change')); } else window.boteco.palco.grossura = e === 'original' ? null : e; }, estilo);
/** Liga ou desliga a câmera automática. Ligada, ela desfaz qualquer enquadramento posto por código. */
export const cameraSozinha = (p, sim) => p.evaluate((sim) => { const c = document.getElementById('camera-auto'); if ((c.getAttribute('aria-pressed') === 'true') !== sim) c.click(); }, sim);
/** Clica num botão da barra como quem assiste: mexe o mouse primeiro, porque parada ela some. Com o computador cheio ela pode sumir antes do clique; aí mexe de novo. */
export const naBarra = async (p, qual) => { for (let i = 0; ; i++) { await p.mouse.move(300, 300); await p.mouse.move(320, 310); await p.waitForTimeout(80); try { return await p.click(qual, { timeout: 3000 * LENTO }); } catch (e) { if (i === 5) throw e; } } };
/** Tira a barra e os avisos da frente, para fotografar só a cena. */
export const soCena = (p) => p.addStyleTag({ content: 'nav, aside, #aviso-pausa, #recado, #rever { display: none !important }' });
