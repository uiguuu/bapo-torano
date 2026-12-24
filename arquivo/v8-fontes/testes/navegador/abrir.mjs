import { chromium } from 'playwright-core';

/** Como os testes abrem o Edge: perfil temporário, com placa de vídeo. As configurações do navegador do usuário não mudam. */
export const NAVEGADOR = { channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] };

/** Abre o Ladeira-v8.html final (ou o que estiver em HTML=, contado da raiz: arquivo/versoes-antigas/Ladeira-v7.html) como arquivo local e anota erros do console e acessos à rede. As ferramentas ficam na oficina; busca '' abre o jogo simples. */
export async function abrirBoteco(busca = '?oficina') {
  const b = await chromium.launch(NAVEGADOR), erros = [], rede = [], url = new URL(`../../../${process.env.HTML ?? 'Ladeira-v8.html'}`, import.meta.url).href + busca;
  async function pagina(largura, altura, endereco = '') {
    const p = await b.newPage({ viewport: { width: largura, height: altura } });
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text()));
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) rede.push(r.url()); });
    await p.goto(url + endereco); await p.waitForFunction(() => window.boteco);
    return p;
  }
  return { b, pagina, erros, rede };
}
