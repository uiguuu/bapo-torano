import { corte, FOLGA, peito, TRONCO } from './kit/corpo.ts';
import type { Costura, Tinta } from './kit/costura.ts';
import { aneis, cordao, placa, porAnel, type Ponto, roda } from './kit/formas.ts';
import { noTronco, peca } from './kit/montar.ts';
import { fita, noPeito, retangulo } from './kit/roupa.ts';
import { borboleta, gravata } from './roupas.ts';
import type { Peca } from './tipos.ts';

/** Vão por cima de qualquer roupa, então são medidos a partir da maior folga. */
const F = FOLGA.extra;
/** Fita que passa pela nuca e desce até um ponto do peito. */
const cordaoNoPescoco = (c: Costura, tinta: Tinta, y: number, abre = 0.085, r = 0.012) => { for (const l of [-1, 1]) c.por(cordao([[0, y, peito(y, F) + 0.004], [l * abre, 0.755, peito(0.755, F) - 0.002], [l * 0.2, 0.79, 0.09], [l * 0.13, 0.79, -0.18]], r, 3), tinta); };
/** Alça atravessada do ombro direito dele ao quadril esquerdo, por fora do tronco. */
function alca(c: Costura, tinta: Tinta, r = 0.02): void {
  const p: [number, number, number][] = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI * 2, y = 0.6 - Math.sin(a) * 0.17, [, rx, rz] = corte(TRONCO, y, F + 0.004); p.push([Math.sin(a) * rx, y, Math.cos(a) * rz]); }
  c.por(cordao(p, r, 4, false), tinta);
}

export const EXTRAS: Peca[] = [
  peca('extra', 'gravata', 'Gravata', { Gravata: '#2b4a86', Listras: '#ffd45e' }, [noTronco((c) => { gravata(c, F - 0.012, 1); fita(c, 1, 0.755, 0.022, F - 0.006); for (const y of [0.58, 0.64]) noPeito(c, 2, [[-0.022, y], [0.02, y + 0.022], [0.02, y + 0.04], [-0.022, y + 0.018]], F - 0.012, 0.02); })]),
  peca('extra', 'borboleta', 'Gravata-borboleta', { Laço: '#d8412f' }, [noTronco((c) => { borboleta(c, 1, 0.725, F - 0.012, 1.35); fita(c, 1, 0.755, 0.022, F - 0.006); })]),
  peca('extra', 'cachecol', 'Cachecol', { Lã: '#d8412f', Listras: '#fff4e0' }, [noTronco((c) => {
    c.por(aneis([[0.655, 0.22, 0.21], [0.665, 0.287, 0.278], [0.715, 0.3, 0.29], [0.755, 0.28, 0.27], [0.765, 0.2, 0.19]], 8), porAnel(8, (_a, l) => (l % 4 === 1 ? 2 : 1)));
    const cai: Ponto[][] = [retangulo(0.075, 0.6, 0.095, 0.13), retangulo(0.075, 0.52, 0.095, 0.03), retangulo(0.075, 0.48, 0.095, 0.05)]; cai.forEach((p, i) => c.por(placa(p, () => 0.312, 0.034, true), i === 1 ? 2 : 1));
  })]),
  peca('extra', 'medalha', 'Medalha', { Fita: '#2f6fb7', Medalha: '#ffcf3f' }, [noTronco((c) => { cordaoNoPescoco(c, 1, 0.6, 0.085, 0.017); noPeito(c, 2, roda(0.056, 0.056, 8).map(([x, y]) => [x, y + 0.555]), F, 0.022); noPeito(c, '#fff2b8', roda(0.028, 0.028, 5).map(([x, y]) => [x, y + 0.555]), F, 0.03); })]),
  peca('extra', 'apito', 'Apito', { Apito: '#ff7a1f', Cordão: '#20222c' }, [noTronco((c) => { cordaoNoPescoco(c, 2, 0.6); c.por(aneis([[-0.02, 0.034, 0.034], [0.02, 0.034, 0.034]], 6, { baixo: true, cima: true }), 1, { x: 0, y: 0.575, z: peito(0.575, F) + 0.02, rz: Math.PI / 2 }); c.caixa(1, 0.03, 0.022, 0.06, { x: 0, y: 0.594, z: peito(0.58, F) + 0.052 }); })]),
  peca('extra', 'estetoscopio', 'Estetoscópio', { Tubo: '#2b4a86', Metal: '#d5dde2' }, [noTronco((c) => { cordaoNoPescoco(c, 1, 0.655, 0.09, 0.014); c.por(cordao([[0, 0.655, peito(0.65, F) + 0.006], [0.02, 0.57, peito(0.57, F) + 0.012], [0.055, 0.52, peito(0.52, F) + 0.006]], 0.014, 3), 1); noPeito(c, 2, roda(0.036, 0.036, 6).map(([x, y]) => [x + 0.058, y + 0.5]), F, 0.022); })]),
  peca('extra', 'mochila', 'Mochila', { Mochila: '#e0483a', Bolso: '#ffcf3f' }, [noTronco((c) => {
    c.por(aneis([[0.375, 0.13, 0.055], [0.41, 0.168, 0.085], [0.6, 0.168, 0.085], [0.685, 0.12, 0.055]], 6, { baixo: true, cima: true }), 1, { z: -0.33 }); c.caixa(2, 0.19, 0.12, 0.05, { y: 0.47, z: -0.412 });
    for (const l of [-1, 1]) c.por(cordao([[l * 0.125, 0.67, -0.27], [l * 0.14, 0.785, -0.13], [l * 0.13, 0.785, 0.1], [l * 0.115, 0.69, 0.262], [l * 0.13, 0.52, 0.268], [l * 0.235, 0.43, 0.13], [l * 0.17, 0.41, -0.25]], 0.022), 2);
  })]),
  peca('extra', 'bolsa', 'Bolsa de carteiro', { Bolsa: '#a8622d', Aba: '#7a431c' }, [noTronco((c) => {
    alca(c, 2); c.por(placa([[-0.13, 0.36], [0.13, 0.36], [0.14, 0.53], [-0.14, 0.53]], () => 0.05, 0.1, true), 1, { ry: Math.PI / 2, x: 0.335 }); c.por(placa([[-0.146, 0.45], [0, 0.415], [0.146, 0.45], [0.146, 0.54], [-0.146, 0.54]], () => 0.058, 0.115, true), 2, { ry: Math.PI / 2, x: 0.335 });
  })]),
  peca('extra', 'violao', 'Violão nas costas', { Tampo: '#e09a3f', Braço: '#5a3420' }, [noTronco((c) => {
    const P = { rz: -0.62, y: 0.52, z: -0.3, x: 0.03 }, g: Ponto[] = [[0, -0.21], [0.11, -0.19], [0.155, -0.1], [0.12, -0.01], [0.09, 0.03], [0.115, 0.09], [0.08, 0.16], [0, 0.18]];
    c.por(placa([...g, ...g.slice(1, -1).reverse().map(([x, y]): Ponto => [-x, y])], () => 0, 0.085, true), 1, P); c.por(aneis([[0, 0.045, 0.045], [0.004, 0.044, 0.044]], 7, { cima: true }).rotateX(-Math.PI / 2).translate(0, 0.04, -0.086), '#3a2418', P);
    c.por(placa(retangulo(0, 0.36, 0.045, 0.42), () => -0.06, 0.045, true), 2, P); c.por(placa(retangulo(0, 0.6, 0.075, 0.1), () => -0.055, 0.045, true), 2, P); alca(c, 2, 0.016);
  })]),
  peca('extra', 'boia', 'Boia de piscina', { Boia: '#36c3d9', Listras: '#fff8ea' }, [noTronco((c) => {
    const r = 0.072, R = 0.325, voltas: [number, number, number][] = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI + (i / 6) * Math.PI * 2; voltas.push([Math.sin(a) * r, R - Math.cos(a) * r, R - Math.cos(a) * r]); }
    c.por(aneis(voltas.reverse(), 12), porAnel(12, (_a, l) => (Math.floor(l / 2) % 2 ? 2 : 1)), { y: 0.415, sy: -1 });
  })]),
  peca('extra', 'asas', 'Asas de procissão', { Penas: '#fdfbf4', Pontas: '#ffd45e' }, [noTronco((c) => {
    for (const l of [-1, 1]) {
      c.por(placa(([[0.03, 0.02], [0.14, 0.13], [0.3, 0.17], [0.4, 0.1], [0.42, -0.04], [0.3, -0.13], [0.15, -0.16], [0.03, -0.1]] as Ponto[]).map(([x, y]): Ponto => [l * x, y]), (x) => 0.02 - Math.abs(x) * 0.42, 0.035, true), 1, { y: 0.56, z: -0.265 });
      for (const [x, y] of [[0.385, -0.12], [0.26, -0.2], [0.13, -0.215]]) c.por(placa(roda(0.05, 0.085, 5).map(([a, b]): Ponto => [l * x + a, y + b]), (xx) => 0.012 - Math.abs(xx) * 0.42, 0.024, true), 2, { y: 0.56, z: -0.265 });
    }
  })]),
];
