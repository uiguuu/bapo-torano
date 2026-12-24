// Fotografa cada interface do projeto em resultados/interfaces. Uso: node testes/fotos-interfaces.mjs jogo|ferramentas
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { NAVEGADOR } from './navegador/abrir.mjs';
const b = await chromium.launch(NAVEGADOR), raiz = new URL('../../', import.meta.url);
const abrir = async (f) => { const p = await b.newPage({ viewport: { width: 1440, height: 810 } }); p.on('pageerror', (e) => console.log('ERRO', f, e.message)); await p.goto(new URL(f, raiz).href); return p; };
const foto = async (p, n) => { await p.screenshot({ path: fileURLToPath(new URL(`../resultados/interfaces/${n}.png`, import.meta.url)) }); console.log('foto', n); };
const tenta = async (n, f) => { try { await f(); } catch (e) { console.log('FALHOU', n, e.message.split('\n')[0]); } };
if (process.argv[2] === 'ferramentas') {
  for (const [n, f] of [['editor-v2', 'editor-v2/Editor-v2.html'], ['gerador', 'gerador/Gerador.html'], ['biblioteca-v2', 'biblioteca-v2/Catalogo-v2.html'], ['guarda-roupa', 'personalizacao/Guarda-roupa.html'], ['fisica', 'fisica/Laboratorio.html'], ['biblioteca-v1', 'biblioteca/Catalogo.html'], ['editor-v1', 'editor/Editor.html']])
    await tenta(n, async () => { const p = await abrir(f); await p.waitForTimeout(5000); await foto(p, n); await p.close(); });
} else {
  await tenta('simples', async () => {
    const p = await abrir('Ladeira-v8.html'); await p.waitForFunction(() => window.boteco); await p.waitForTimeout(1500); await foto(p, 'jogo-inicio');
    await p.click('#iniciar'); await p.waitForTimeout(12000); await p.mouse.move(700, 300); await p.waitForTimeout(300); await foto(p, 'jogo-rodada');
    await p.click('#procurar'); await p.fill('#nome', 'a'); await p.waitForTimeout(500); await foto(p, 'jogo-achar');
    await p.locator('#achados button').first().click(); await p.waitForTimeout(1500); await foto(p, 'jogo-ficha');
    await p.click('#ver-opcoes'); await p.waitForTimeout(500); await foto(p, 'jogo-opcoes'); await p.close();
  });
  await tenta('oficina', async () => {
    const p = await abrir('Ladeira-v8.html?oficina#mapa=ladeira&rodada=17'); await p.waitForFunction(() => window.boteco); await p.click('#iniciar'); await p.waitForTimeout(15000);
    for (const [id, n] of [['ajustes', 'ajustes'], ['ver-momentos', 'momentos'], ['diagnostico', 'diagnostico'], ['ver-jogadas', 'jogadas'], ['revisar', 'rever']])
      await tenta(n, async () => { await p.click(`#${id}`); await p.waitForTimeout(900); await foto(p, `oficina-${n}`); await p.click(`#${id}`, { timeout: 3000 }).catch(() => p.keyboard.press('Escape')); });
  });
}
await b.close();
