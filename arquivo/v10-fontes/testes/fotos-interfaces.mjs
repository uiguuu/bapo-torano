// Fotografa cada interface do projeto em resultados/interfaces-v10 (as da versão 8 estão em resultados/interfaces). Uso: node testes/fotos-interfaces.mjs jogo|ferramentas
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { NAVEGADOR } from './navegador/abrir.mjs';
const b = await chromium.launch(NAVEGADOR), raiz = new URL('../../', import.meta.url);
const abrir = async (f) => { const p = await b.newPage({ viewport: { width: 1440, height: 810 } }); p.on('pageerror', (e) => console.log('ERRO', f, e.message)); await p.goto(new URL(f, raiz).href); return p; };
const foto = async (p, n) => { await p.screenshot({ path: fileURLToPath(new URL(`../resultados/interfaces-v10/${n}.png`, import.meta.url)) }); console.log('foto', n); };
const tenta = async (n, f) => { try { await f(); } catch (e) { console.log('FALHOU', n, e.message.split('\n')[0]); } };
if (process.argv[2] === 'ferramentas') {
  for (const [n, f] of [['editor-v2', 'arquivo/ferramentas/editor-v2/Editor-v2.html'], ['gerador', 'arquivo/ferramentas/gerador/Gerador.html'], ['biblioteca-v2', 'biblioteca-v2/Catalogo-v2.html'], ['guarda-roupa', 'personalizacao/Guarda-roupa.html'], ['fisica', 'arquivo/ferramentas/fisica/Laboratorio.html'], ['biblioteca-v1', 'arquivo/ferramentas/biblioteca/Catalogo.html'], ['editor-v1', 'arquivo/ferramentas/editor/Editor.html']])
    await tenta(n, async () => { const p = await abrir(f); await p.waitForTimeout(5000); await foto(p, n); await p.close(); });
} else {
  await tenta('simples', async () => {
    const p = await abrir('Ladeira-v10.html'); await p.waitForFunction(() => window.boteco); await p.waitForTimeout(1500); await foto(p, 'jogo-inicio');
    await p.click('#iniciar'); await p.waitForTimeout(12000); await p.mouse.move(700, 300); await p.waitForTimeout(300); await foto(p, 'jogo-rodada');
    await p.click('#procurar'); await p.fill('#nome', 'a'); await p.waitForTimeout(500); await foto(p, 'jogo-achar');
    await p.locator('#achados button').first().click(); await p.waitForTimeout(1500); await foto(p, 'jogo-ficha');
    await p.click('#ver-opcoes'); await p.waitForTimeout(500); await foto(p, 'jogo-opcoes'); await p.close();
  });
}
await b.close();
