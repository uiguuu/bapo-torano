import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-900.css';
import './ui/estilo.css';
import { Entrada } from './jogo/entrada.ts';

const fontes = Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('900 40px "Barlow Semi Condensed"'), document.fonts.load('16px "Bapo Giz"'), document.fonts.load('16px "Bapo Miuda"')]).catch(() => {});

/** A tela inicial primeiro. A simulação e a cena só carregam depois que ela apareceu. */
async function abrir(): Promise<void> {
  await fontes; const entrada = new Entrada(); await entrada.folga();
  // Cada parte faz contas ao carregar. Uma por vez, a página responde entre elas.
  for (const parte of [() => import('./sim/ladeira/ladeira.ts'), () => import('./sim/vila/vila.ts'), () => import('./cena/palco.ts')]) { await parte(); await entrada.folga(); }
  await (await import('./jogo/jogo.ts')).iniciarJogo(entrada);
}
abrir().catch((e) => {
  console.error(e);
  const p = document.getElementById('buscando'); const a = document.getElementById('abertura'); if (a) a.hidden = true;
  if (p) { p.hidden = false; p.classList.add('comprido'); p.textContent = 'Não deu pra abrir a cena 3D. Confira se o navegador está com a aceleração de hardware (WebGL) ligada.'; }
});
