import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-900.css';
import './ui/estilo.css';
import { iniciarJogo } from './jogo/jogo.ts';

const fontes = Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('900 40px "Barlow Semi Condensed"'), document.fonts.load('16px "Bapo Giz"'), document.fonts.load('16px "Bapo Miuda"')]).catch(() => {});

fontes.then(iniciarJogo).catch((e) => {
  console.error(e);
  const p = document.getElementById('buscando'); document.getElementById('abertura')?.remove();
  if (p) { p.hidden = false; p.classList.add('comprido'); p.textContent = 'Não deu pra abrir a cena 3D. Confira se o navegador está com a aceleração de hardware (WebGL) ligada.'; }
});
