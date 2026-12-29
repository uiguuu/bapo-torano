/** A grade de pixels da interface. n é quantos pixels da página valem um pixel do desenho nas telas grandes; b, na barra e nas janelas da rodada. W e H são a janela medida em pixels do desenho. */
export interface Grade {
  n: number; b: number; W: number; H: number; emPe: boolean;
  /** Tela de computador: as peças ficam numa área menor que a janela, no meio dela, com o bairro aparecendo em volta. */
  monitor: boolean;
  /** Tamanho das peças do início e do fim da rodada. 1 é o desenho original, de 640 por 360. */
  inicio: number; fim: number;
}
const DEITADA = { w: 480, h: 300 }, EM_PE = { w: 180, h: 318 };
/** Em tela em pé maior que a de um celular, só engrossa o traço se os cinco colocados ainda couberem. */
const FOLGADA = 400;
/** A partir de que janela vale o jeito de computador, e quanto dela cada tela ocupa. Tela de toque fica com os botões grandes. */
const MONITOR = { w: 960, h: 560, inicio: 0.6, fim: 0.66 };
const entre = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function medirGrade(w: number, h: number, toque = false): Grade {
  const emPe = w < h * 1.05;
  if (!emPe && !toque && w >= MONITOR.w && h >= MONITOR.h) {
    const v = Math.min(w / 640, h / 360), n = Math.max(2, Math.round(v * MONITOR.inicio)), b = Math.max(1.5, Math.round(h / 360) / 2);
    return { n, b, W: Math.ceil(w / n), H: Math.ceil(h / n), emPe, monitor: true, inicio: Math.max(0.66, (v * MONITOR.inicio) / n), fim: Math.max(0.7, (v * MONITOR.fim) / n) };
  }
  const m = emPe ? EM_PE : DEITADA, cabe = (alto: number) => Math.floor(Math.min(w / m.w, h / alto)), n = Math.max(1, emPe ? Math.max(Math.min(2, cabe(m.h)), cabe(FOLGADA)) : cabe(m.h));
  const W = Math.ceil(w / n), H = Math.ceil(h / n), cheia = Math.min(W / 640, H / 360);
  return { n, b: Math.max(2, n - 1), W, H, emPe, monitor: false, inicio: emPe ? 1 : entre(cheia, 0.78, 1.35), fim: emPe ? 1 : entre(cheia, 0.74, 1.6) };
}
/** Deixa as medidas à mão do estilo da página. */
export function vestirGrade(g: Grade): void {
  const e = document.documentElement; e.style.setProperty('--n', `${g.n}px`); e.style.setProperty('--b', `${g.b}px`); e.classList.toggle('fina', g.n === 1); e.classList.toggle('em-pe', g.emPe); e.classList.toggle('monitor', g.monitor);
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
