// Fotografa a janela de Opções, para conferir o limite de FPS. Uso: node testes/foto-opcoes.mjs
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco, naBarra } from './navegador/abrir.mjs';
const pasta = fileURLToPath(new URL('../resultados/v11/opcoes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros } = await abrirBoteco();
for (const [w, h] of [[1920, 1080], [390, 800]]) {
  const p = await pagina(w, h, '#semente=124'); await p.click('#iniciar'); await p.waitForTimeout(700); await naBarra(p, '#ver-opcoes'); await p.waitForTimeout(500);
  await p.screenshot({ path: `${pasta}${w}.png` }); await p.close();
}
console.log(pasta, erros); await b.close();
