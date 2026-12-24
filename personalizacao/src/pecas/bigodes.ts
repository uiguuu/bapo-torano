import type { Costura } from './kit/costura.ts';
import { casca, porAngulo, rosto } from './kit/cabeca.ts';
import { aneis, cordao, espelhado, placa, type Ponto } from './kit/formas.ts';
import { naCabecaParte, peca } from './kit/montar.ts';
import type { Peca } from './tipos.ts';

/** Colados na curva do rosto, sempre abaixo dos olhos. A boca fica aparecendo por baixo ou por dentro. Nenhum é preto de fábrica: sumiria na boca. */
const CASTANHO = '#7a431c';
const colar = (c: Costura, metade: Ponto[], relevo = 0.055) => c.por(placa(espelhado(metade), rosto(relevo), relevo + 0.03), 1);
/** Barba que contorna a boca e deixa a bochecha livre. */
const maxilar = (c: Costura, grosso: number, costeleta: number) => c.por(casca({
  lados: 14, andares: 2, de: -1.36, a: 1.36,
  borda: porAngulo([[0, -0.392], [50, -0.375], [78, -0.27]]), ate: porAngulo([[0, -0.268], [18, -0.262], [26, -0.225], [50, -0.215], [60, -0.1], [78, costeleta]]),
  grossura: (a, t) => (t > 0.2 && t < 0.8 ? grosso : grosso * 0.7) * (Math.abs(a) > 1 ? 0.6 : 1),
}), 1);

export const BIGODES: Peca[] = [
  peca('bigode', 'bigodao', 'Bigodão', { Pelo: CASTANHO }, [naCabecaParte((c) => colar(c, [[0, -0.116], [0.06, -0.1], [0.14, -0.13], [0.232, -0.212], [0.15, -0.212], [0.07, -0.196], [0, -0.178]], 0.074))]),
  peca('bigode', 'enrolado', 'Enrolado', { Pelo: '#5b2c17' }, [naCabecaParte((c) => {
    for (const l of [-1, 1]) c.por(cordao(([[0, -0.146], [0.06, -0.146], [0.125, -0.17], [0.185, -0.178], [0.226, -0.15], [0.205, -0.12]] as Ponto[]).map(([x, y]) => [l * x, y, rosto(0.03)(x, y)]), (t) => 0.044 * (1 - t * 0.62), 5), 1);
  })]),
  peca('bigode', 'fininho', 'Fininho', { Pelo: '#5b2c17' }, [naCabecaParte((c) => { for (const l of [-1, 1]) c.por(placa(([[0.012, -0.13], [0.012, -0.156], [0.15, -0.182], [0.172, -0.166]] as Ponto[]).map(([x, y]): Ponto => [l * x, y]), rosto(0.034), 0.05), 1); })]),
  peca('bigode', 'ferradura', 'Ferradura', { Pelo: '#d98f2b' }, [naCabecaParte((c) => colar(c, [[0, -0.118], [0.1, -0.118], [0.168, -0.155], [0.185, -0.3], [0.135, -0.312], [0.13, -0.175], [0, -0.163]], 0.05))]),
  peca('bigode', 'cavanhaque', 'Cavanhaque', { Pelo: '#3a2418' }, [naCabecaParte((c) => { colar(c, [[0, -0.255], [0.075, -0.258], [0.085, -0.3], [0.045, -0.375], [0, -0.395]], 0.06); colar(c, [[0, -0.126], [0.1, -0.132], [0.15, -0.166], [0, -0.158]], 0.036); })]),
  peca('bigode', 'barba', 'Barba cheia', { Pelo: CASTANHO }, [naCabecaParte((c) => { maxilar(c, 0.06, 0.03); colar(c, [[0, -0.118], [0.1, -0.12], [0.175, -0.19], [0.19, -0.235], [0.135, -0.235], [0.125, -0.175], [0, -0.163]], 0.05); })]),
  peca('bigode', 'barbona', 'Barba comprida', { Pelo: '#e9e4d6' }, [naCabecaParte((c) => {
    maxilar(c, 0.06, 0.03); colar(c, [[0, -0.112], [0.1, -0.114], [0.19, -0.19], [0.205, -0.25], [0.135, -0.24], [0.125, -0.178], [0, -0.166]], 0.06);
    c.por(aneis([[-0.6, 0.03, 0.02, 0, 0.36], [-0.5, 0.115, 0.05, 0, 0.35], [-0.38, 0.19, 0.075, 0, 0.31], [-0.262, 0.17, 0.08, 0, 0.285]], 7, { baixo: true, cima: true }), 1);
  })]),
  peca('bigode', 'costeletas', 'Costeletas', { Pelo: '#5b2c17' }, [naCabecaParte((c) => {
    for (const l of [-1, 1]) { const g = casca({ lados: 4, andares: 2, de: l > 0 ? 0.84 : -1.36, a: l > 0 ? 1.36 : -0.84, borda: porAngulo([[0, -0.3], [48, -0.3], [78, -0.2]]), ate: porAngulo([[0, -0.2], [48, -0.2], [62, -0.05], [78, 0.05]]), grossura: (_a, t) => (t > 0.2 && t < 0.8 ? 0.06 : 0.04) }); c.por(g, 1); }
  })]),
];
