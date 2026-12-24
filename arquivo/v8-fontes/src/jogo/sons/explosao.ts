/** As duas ferramentas do sintetizador: sopro de ruído filtrado e tom que escorrega. */
export interface Instrumento {
  chiado: (dur: number, freq: number, q: number, v: number, tipo?: BiquadFilterType, em?: number) => void;
  tom: (f0: number, f1: number, dur: number, v: number, tipo?: OscillatorType, em?: number) => void;
}

/** Botijão: estalo seco e agudo, a casca de aço vibrando e um grave curto. */
function botijao({ chiado, tom }: Instrumento, t: number): void {
  chiado(0.07, 3400, 0.5, 1.1); tom(240, 40, 0.3, 1); tom(92, 30, 0.55, 0.9); chiado(0.42, 620, 0.5, 0.9, 'lowpass');
  for (const [f, d] of [[1180, 0.5], [1790, 0.34], [2610, 0.22]]) tom(f, f * 0.985, d, 0.1, 'triangle', t + 0.02);
  for (let i = 0; i < 4; i++) tom(900 + Math.random() * 900, 520, 0.08, 0.09, 'square', t + 0.55 + i * 0.13 + Math.random() * 0.06); // cascas quicando
}
/** Carro: estalo, dois graves fundos que se atropelam, um ronco que se arrasta e, depois, lata e vidro caindo. */
function carro({ chiado, tom }: Instrumento, t: number): void {
  chiado(0.1, 1900, 0.4, 1.2); tom(130, 24, 0.95, 1.15); tom(64, 21, 1.35, 1); tom(210, 44, 0.32, 0.6, 'triangle');
  chiado(1.5, 230, 0.4, 1.2, 'lowpass', t + 0.03); chiado(0.6, 900, 0.5, 0.45, 'bandpass', t + 0.08);
  for (let i = 0; i < 5; i++) { const em = t + 0.6 + i * 0.16 + Math.random() * 0.08, v = 0.2 - i * 0.03; tom(330 + Math.random() * 420, 150, 0.13, v, 'square', em); chiado(0.1, 2600, 1, v, 'bandpass', em); }
  for (let i = 0; i < 4; i++) tom(2300 + Math.random() * 2400, 2000, 0.12, 0.05, 'triangle', t + 0.75 + i * 0.07);
}

/** Quantas explosões inteiras cabem ao mesmo tempo. As seguintes saem mais baixas, e as coladas viram um estalo só. */
const JANELA = 0.9, COLADA = 0.07;
export class SomDeExplosao {
  private ultimas: number[] = [];
  /** Volume que a próxima explosão pode ter agora, de 0 a 1. */
  vez(t: number): number {
    this.ultimas = this.ultimas.filter((x) => t - x < JANELA && x <= t);
    if (this.ultimas.length && t - this.ultimas[this.ultimas.length - 1] < COLADA) return 0;
    const v = 1 / (1 + this.ultimas.length * 0.8); this.ultimas.push(t); return v;
  }
  tocar(i: Instrumento, deCarro: boolean, t: number): void { (deCarro ? carro : botijao)(i, t); }
}
