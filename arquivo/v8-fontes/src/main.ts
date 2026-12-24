import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import './ui/estilo.css';
import { iniciarJogo } from './jogo/jogo.ts';

const fontes = Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('600 16px "Barlow Semi Condensed"')]).catch(() => {});

fontes.then(iniciarJogo).catch((e) => {
  console.error(e);
  const p = document.querySelector('#abertura p');
  if (p) p.textContent = 'Não deu pra abrir a cena 3D. Confira se o navegador está com a aceleração de hardware (WebGL) ligada.';
});
