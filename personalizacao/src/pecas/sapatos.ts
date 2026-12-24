import type { Costura, Tinta } from './kit/costura.ts';
import { corte, LADOS, PE } from './kit/corpo.ts';
import { type Anel, aneis, cordao, porAnel } from './kit/formas.ts';
import { nasPernas, peca } from './kit/montar.ts';
import type { Peca } from './tipos.ts';

const N = LADOS.pe, CHAO = -0.335;
const rebaixar = ([, ...r]: Anel): Anel => [CHAO - 0.008, ...r];
const pe = (y: number, folga: number): Anel => corte(PE, y, folga);
/** Sola: um pouco maior que o pé e 7 mm abaixo dele. No mesmo plano, a pele aparecia no meio da sola quando ele levantava o pé. */
const sola = (c: Costura, tinta: Tinta, alto: number, folga: number) => c.por(aneis([rebaixar(pe(CHAO, folga * 0.6)), pe(CHAO + alto, folga), pe(CHAO + alto + 0.004, 0)], N, { baixo: true }), tinta);
/** Cabedal: sobe pelo pé até a altura pedida. */
function cabedal(c: Costura, tinta: Tinta | ((andar: number, lado: number) => Tinta), ate: number, folga: number, extra: Anel[] = []): void {
  c.por(aneis([pe(CHAO + 0.02, folga), pe(-0.235, folga), pe(Math.min(ate, -0.17), folga), ...extra, ...(extra.length ? [] : [pe(ate, -0.006)])], N), typeof tinta === 'function' ? porAnel(N, tinta) : tinta);
}
const cano = (ate: number, r: number): Anel[] => [[-0.13, r * 1.02, r * 1.2, 0, 0.026], [ate, r, r * 1.08, 0, 0.004], [ate, r - 0.03, r - 0.02, 0, 0.004]];
const cadarco = (c: Costura, tinta: Tinta, ys: [number, number][]) => { for (const [y, z] of ys) c.caixa(tinta, 0.085, 0.014, 0.02, { y, z, rx: -0.85 }); };

export const SAPATOS: Peca[] = [
  peca('sapato', 'chinelo', 'Chinelo', { Sola: '#2f6fb7', Tira: '#fff4e0' }, [nasPernas((c) => { sola(c, 1, 0.036, 0.03); for (const l of [-1, 1]) c.por(cordao([[0, -0.255, 0.236], [l * 0.075, -0.19, 0.176], [l * 0.132, -0.262, 0.05]], 0.017, 4), 2); })]),
  peca('sapato', 'tenis', 'Tênis', { Tênis: '#d8412f', Sola: '#fff8ea' }, [nasPernas((c) => { cabedal(c, 1, -0.135, 0.014); sola(c, 2, 0.042, 0.026); cadarco(c, 2, [[-0.172, 0.18], [-0.2, 0.208]]); })]),
  peca('sapato', 'social', 'Sapato social', { Couro: '#5a3420', Sola: '#20222c' }, [nasPernas((c) => { cabedal(c, 1, -0.16, 0.012); sola(c, 2, 0.026, 0.02); })]),
  peca('sapato', 'bota', 'Bota', { Couro: '#8c5a2b', Sola: '#3a2a1e' }, [nasPernas((c) => { cabedal(c, 1, -0.17, 0.016, cano(-0.075, 0.116)); sola(c, 2, 0.044, 0.028); cadarco(c, 2, [[-0.17, 0.192], [-0.14, 0.166]]); })]),
  peca('sapato', 'galocha', 'Galocha', { Borracha: '#ffcf3f', Friso: '#fff4e0' }, [nasPernas((c) => { cabedal(c, (a) => (a >= 4 ? 2 : 1), -0.17, 0.022, [[-0.13, 0.122, 0.146, 0, 0.026], [-0.085, 0.122, 0.13, 0, 0.004], [-0.05, 0.128, 0.136, 0, 0.004], [-0.05, 0.09, 0.09, 0, 0.004]]); sola(c, 2, 0.022, 0.03); })]),
  peca('sapato', 'chuteira', 'Chuteira com meião', { Chuteira: '#20222c', Meião: '#2f9e5b' }, [nasPernas((c) => { cabedal(c, 1, -0.165, 0.014); sola(c, '#fff4e0', 0.018, 0.018); c.por(aneis([pe(-0.2, 0.008), pe(-0.12, 0.018), [-0.085, 0.098, 0.1], [-0.045, 0.1, 0.104], [-0.045, 0.07, 0.07]], N), porAnel(N, (a) => (a === 2 ? '#fff4e0' : 2))); })]),
  peca('sapato', 'pantufa', 'Pantufa', { Pelúcia: '#9fd0e8', Pompom: '#fff8ea' }, [nasPernas((c) => { cabedal(c, 1, -0.135, 0.026); c.bola(2, 0.05, { y: -0.185, z: 0.212 }); sola(c, 2, 0.02, 0.028); })]),
];
