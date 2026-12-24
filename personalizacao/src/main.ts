import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import './ui/estilo.css';
import { Miniaturas } from './cena/miniaturas.ts';
import { focoDe, Palco } from './cena/palco.ts';
import { Estado } from './estado.ts';
import { Arquivos } from './ui/arquivos.ts';
import { Armario } from './ui/armario.ts';
import { Avisos } from './ui/avisos.ts';
import { Barra } from './ui/barra.ts';
import { cria } from './ui/dom.ts';
import { Ficha } from './ui/ficha.ts';
import { gestos } from './ui/gestos.ts';
import { Favoritos, lembrar, ultimo } from './visual/guarda.ts';

const app = document.getElementById('app')!, tela = document.getElementById('tela') as HTMLCanvasElement;

function abrir(): void {
  const palco = new Palco(tela), estado = new Estado(ultimo()), favoritos = new Favoritos(), avisos = new Avisos(), fotos = new Miniaturas(), arquivos = new Arquivos(estado, favoritos, avisos);
  const armario = new Armario(estado, fotos), ficha = new Ficha(estado, favoritos, fotos, arquivos, avisos), barra = new Barra(palco);
  // No celular só cabe um painel por vez.
  const abas = cria('div', { classe: 'abas' }), mostrar = (qual: 'armario' | 'ficha') => { document.body.dataset.painel = qual; for (const b of abas.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.qual === qual)); };
  for (const [qual, nome] of [['armario', 'Armário'], ['ficha', 'Seu Bapinho']] as const) { const b = cria('button', { clique: () => mostrar(qual) }, nome); b.dataset.qual = qual; abas.append(b); }
  app.append(cria('h1', { classe: 'letreiro' }, 'Guarda-roupa ', cria('span', {}, 'dos Bapinhos')), armario.raiz, ficha.raiz, barra.raiz, abas, avisos.raiz); mostrar('armario');

  estado.ouvir(() => { palco.vestir(estado.visual); lembrar(estado.visual); }); palco.vestir(estado.visual);
  armario.aoAbrir = (g) => { if (!palco.naRua) palco.focar(focoDe(g)); }; ficha.aoEscolher = (e) => { mostrar('armario'); armario.abrir(e); }; gestos(tela, palco);
  addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return; const k = e.key.toLowerCase();
    if (k === 'z') { e.preventDefault(); if (e.shiftKey) estado.refazer(); else estado.desfazer(); } else if (k === 'y') { e.preventDefault(); estado.refazer(); }
  });

  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), acalmar = () => { palco.calmo = calmo.matches; if (calmo.matches) palco.pausado = true; barra.atualizar(); }; calmo.addEventListener('change', acalmar); acalmar();
  const medir = () => {
    const w = innerWidth, h = innerHeight, a = armario.raiz.getBoundingClientRect(), f = ficha.raiz.getBoundingClientRect(), b = barra.raiz.getBoundingClientRect(), estreito = getComputedStyle(abas).display !== 'none', visivel = a.width ? a : f, deLado = estreito && visivel.left > 1;
    palco.tamanho(w, h, Math.min(devicePixelRatio, 2)); palco.margens(estreito ? 0 : a.right, deLado ? w - visivel.left : estreito ? 0 : w - f.left, estreito ? 40 : 0, h - b.top);
  };
  const olho = new ResizeObserver(medir); for (const e of [document.body, armario.raiz, ficha.raiz, barra.raiz]) olho.observe(e); addEventListener('resize', medir); medir();
  let antes = performance.now(); const quadro = (t: number) => { palco.quadro((t - antes) / 1000); antes = t; }; palco.render.setAnimationLoop(quadro);
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); avisos.dizer('A placa de vídeo parou de responder. Recarregue a página; o visual está guardado.', { erro: true }); });
  Object.assign(window, { guardaRoupa: { palco, estado, favoritos, arquivos } }); // para os testes do navegador
}

try { abrir(); } catch (e) { console.error(e); app.replaceChildren(cria('div', { classe: 'sem-3d', attrs: { role: 'alert' } }, cria('h1', {}, 'Não deu para abrir o 3D'), cria('p', {}, 'O guarda-roupa precisa de WebGL. Atualize o navegador ou ligue a aceleração por hardware nas configurações dele.'))); }
