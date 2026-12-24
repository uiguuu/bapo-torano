/** A grade de pixels da interface. n é quantos pixels da página valem um pixel do desenho nas telas grandes; b, na barra e nas janelas da rodada. W e H são a janela medida em pixels do desenho. */
export interface Grade { n: number; b: number; W: number; H: number; emPe: boolean }
const DEITADA = { w: 480, h: 300 }, EM_PE = { w: 180, h: 318 };
/** Em tela em pé maior que a de um celular, só engrossa o traço se os cinco colocados ainda couberem. */
const FOLGADA = 400;

export function medirGrade(w: number, h: number): Grade {
  const emPe = w < h * 1.05, m = emPe ? EM_PE : DEITADA, cabe = (alto: number) => Math.floor(Math.min(w / m.w, h / alto)), n = Math.max(1, emPe ? Math.max(Math.min(2, cabe(m.h)), cabe(FOLGADA)) : cabe(m.h));
  return { n, b: Math.max(2, n - 1), W: Math.ceil(w / n), H: Math.ceil(h / n), emPe };
}
/** Deixa as medidas à mão do estilo da página. */
export function vestirGrade(g: Grade): void {
  const e = document.documentElement; e.style.setProperty('--n', `${g.n}px`); e.style.setProperty('--b', `${g.b}px`); e.classList.toggle('fina', g.n === 1); e.classList.toggle('em-pe', g.emPe);
}

/** Põe uma peça no lugar, em pixels do desenho. */
export function situar(e: HTMLElement, n: number, x: number, y: number, w: number, h: number): void {
  Object.assign(e.style, { left: `${Math.round(x) * n}px`, top: `${Math.round(y) * n}px`, width: `${Math.round(w) * n}px`, height: `${Math.round(h) * n}px` });
}
/** Troca a pintura de uma peça. O canvas dela é sempre o mesmo. */
export function vestir(e: HTMLElement, pintura: CanvasRenderingContext2D, n: number, dx = 0, dy = 0): void {
  let c = e.querySelector<HTMLCanvasElement>(':scope > canvas.pintura'); if (!c) { c = document.createElement('canvas'); c.className = 'pintura'; c.setAttribute('aria-hidden', 'true'); e.prepend(c); }
  const { width: w, height: h } = pintura.canvas; c.width = w; c.height = h; Object.assign(c.style, { left: `${dx * n}px`, top: `${dy * n}px`, width: `${w * n}px`, height: `${h * n}px` }); c.getContext('2d')!.drawImage(pintura.canvas, 0, 0);
}
