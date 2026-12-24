import type { Caneta } from '../base/caneta.ts';

const ACO = '#c3cad0', MASSA = '#e0a24e', RISCO = '#b97a2f';
/** Bola de sorvete de pé em y, em três fatias. */
export const bola = (c: Caneta, cor: string, r: number, x: number, y: number, z: number) => c.p(cor, r * 1.5, r * 1.8, r * 1.5, x, y, z).p(cor, r * 2, r * 1.15, r * 1.3, x, y + r * 0.28, z).p(cor, r * 1.3, r * 1.16, r * 2, x, y + r * 0.27, z);
/** Vitrine de sorvete com duas fileiras de cubas cheias. */
export function vitrineDeSorvete(c: Caneta, w: number, cor: string, friso: string, sabores: readonly string[]): void {
  c.objeto('vitrine-de-sorvete', 'mobiliario', () => {
    c.s(cor, w, 0.66, 0.84, 0, 0.08, 0).p('#46505c', w - 0.08, 0.08, 0.72, 0, 0, 0).p(friso, w + 0.03, 0.06, 0.88, 0, 0.74, 0).p(friso, w - 0.2, 0.1, 0.02, 0, 0.3, 0.425).p('#eef5f7', w - 0.06, 0.02, 0.8, 0, 0.8, 0);
    const n = Math.floor((w - 0.1) / 0.36), l = (w - 0.1) / n;
    for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.05 + (i + 0.5) * l, z = 0.2 - j * 0.38, q = sabores[(i + j * n) % sabores.length]; c.p(ACO, l - 0.04, 0.05, 0.34, x, 0.82, z).p(q, l - 0.09, 0.07 + (i % 2) * 0.02, 0.29, x, 0.85, z).p(q, l * 0.48, 0.07, 0.17, x - 0.02, 0.92 + (i % 2) * 0.02, z - 0.02).p('#fffdf4', 0.025, 0.1, 0.025, x + 0.09, 0.93, z - 0.1);
    }
    for (const k of [-1, 1]) c.p(friso, 0.04, 0.42, 0.84, k * (w / 2 - 0.01), 0.8, 0); c.vidro(w - 0.06, 0.34, 0.02, 0, 0.82, 0.41).p(friso, w, 0.05, 0.24, 0, 1.2, -0.3);
  });
}
/** Casquinha de quase dois metros para a porta da loja. */
export function casquinhaGigante(c: Caneta, bolas: readonly [string, string]): void {
  c.objeto('casquinha-gigante', 'mobiliario', () => {
    c.s('#fffdf4', 0.7, 0.12, 0.7, 0, 0, 0); for (let i = 0; i < 7; i++) c.disco(i % 2 ? MASSA : RISCO, 0.1 + i * 0.035, 0.13, 0, 0.12 + i * 0.13, 0, 2, i > 2); c.disco('#f2bf6a', 0.37, 0.1, 0, 1.03, 0, 3);
    c.disco(bolas[0], 0.35, 0.3, 0, 1.13, 0, 4).disco(bolas[1], 0.27, 0.24, 0, 1.43, 0, 4).disco(bolas[1], 0.16, 0.08, 0, 1.67, 0).p('#d8203a', 0.14, 0.13, 0.14, 0, 1.75, 0).p('#2f8f4e', 0.02, 0.1, 0.02, 0.02, 1.88, 0);
    for (const [x, y, z] of [[0.36, 1.05, 0.1], [-0.2, 0.99, 0.355], [0.12, 1.0, 0.36]]) c.p(bolas[0], 0.08, 0.16, 0.08, x, y, z); for (const [i, a] of [0, 1, 2, 3].entries()) c.p(['#ffd23f', '#2f9fd0', '#fffdf4', '#7a4fd0'][i], 0.06, 0.03, 0.02, -0.12 + a * 0.08, 1.5 + (a % 2) * 0.08, 0.267);
  });
}
/** Máquina de sorvete expresso com três bicos. */
export function maquinaDeExpresso(c: Caneta, cor: string): void {
  c.objeto('maquina-de-sorvete', 'mobiliario', () => {
    c.s(cor, 0.76, 0.82, 0.6, 0, 0.06, 0).p('#46505c', 0.66, 0.06, 0.5, 0, 0, 0).p(ACO, 0.7, 0.05, 0.6, 0, 0.88, 0.02).p(cor, 0.76, 0.62, 0.36, 0, 0.93, -0.12).p('#fffdf4', 0.6, 0.14, 0.02, 0, 1.36, 0.065).p(ACO, 0.76, 0.06, 0.4, 0, 1.55, -0.11);
    ['#fff3c4', '#ff9dba', '#6b3a1e'].forEach((q, i) => { const x = -0.22 + i * 0.22; c.p(ACO, 0.08, 0.14, 0.12, x, 1.16, 0.12).p('#23262c', 0.03, 0.12, 0.03, x, 1.26, 0.2).p(q, 0.05, 0.08, 0.05, x, 1.08, 0.13); }); c.p(MASSA, 0.07, 0.09, 0.07, 0, 0.94, 0.13).p('#ff9dba', 0.1, 0.07, 0.1, 0, 1.03, 0.13);
  });
}
/** Taça de vidro com duas bolas, calda e biscoito. */
export const taca = (c: Caneta, a: string, b: string, x: number, z: number, y = 0) => { c.p('#dff1f5', 0.13, 0.02, 0.13, x, y, z).p('#dff1f5', 0.03, 0.06, 0.03, x, y + 0.02, z).p('#dff1f5', 0.19, 0.05, 0.19, x, y + 0.08, z).p(a, 0.12, 0.11, 0.13, x - 0.045, y + 0.12, z).p(b, 0.11, 0.1, 0.12, x + 0.055, y + 0.125, z + 0.012).p(RISCO, 0.025, 0.15, 0.05, x + 0.02, y + 0.17, z - 0.045).p('#d8203a', 0.045, 0.045, 0.045, x - 0.03, y + 0.23, z + 0.01); };
/** Copo alto com chantili e canudo. */
export const milkShake = (c: Caneta, cor: string, x: number, z: number, y = 0) => c.p(cor, 0.1, 0.18, 0.1, x, y, z).p('#fffdf4', 0.12, 0.05, 0.12, x, y + 0.18, z).p('#fffdf4', 0.07, 0.04, 0.07, x, y + 0.23, z).p('#d8203a', 0.018, 0.16, 0.018, x + 0.03, y + 0.2, z - 0.01);
export const casquinhas = (c: Caneta, n: number, x: number, z: number, y = 0) => { c.p(ACO, n * 0.13 + 0.05, 0.05, 0.16, x, y, z); for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 0.13; c.p(MASSA, 0.05, 0.08, 0.05, px, y + 0.05, z).p(RISCO, 0.075, 0.05, 0.075, px, y + 0.13, z).p(MASSA, 0.1, 0.05, 0.1, px, y + 0.18, z); } };
/** Potes de cobertura: granulado, castanha, bala e calda. */
export const coberturas = (c: Caneta, cores: readonly string[], x: number, z: number, y = 0) => cores.forEach((q, i) => { const px = x + (i - (cores.length - 1) / 2) * 0.17; c.p('#dff1f5', 0.14, 0.09, 0.14, px, y, z).p(q, 0.12, 0.04, 0.12, px, y + 0.075, z).p('#fffdf4', 0.02, 0.09, 0.02, px + 0.03, y + 0.1, z - 0.02); });
/** Picolé mordido, pendurado na parede do fundo. */
export function picoleDeParede(c: Caneta, cor: string, calda: string, x: number, y: number, P: number): void {
  c.objeto('picole-de-parede', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.26; c.p('#e0b87a', 0.11, 0.3, 0.05, x, y, z).p(cor, 0.44, 0.62, 0.1, x, y + 0.26, z).p(cor, 0.34, 0.1, 0.1, x, y + 0.88, z).p(calda, 0.46, 0.3, 0.12, x, y + 0.6, z).p(calda, 0.36, 0.09, 0.12, x, y + 0.9, z).p(calda, 0.1, 0.13, 0.12, x - 0.14, y + 0.47, z).p(calda, 0.1, 0.08, 0.12, x + 0.1, y + 0.52, z); for (const [a, b] of [[-0.1, 0.7], [0.08, 0.8], [0.13, 0.65]]) c.p('#fffdf4', 0.06, 0.025, 0.02, x + a, y + b, z + 0.065); }));
}
/** Guarda-sol de listras sobre mesinha redonda. */
export function mesinhaComGuardaSol(c: Caneta, a: string, b: string, cadeiras: string, desenharCadeira: (cor: string) => void, emCima?: () => void): void {
  c.objeto('mesa-com-guarda-sol', 'mobiliario', () => {
    c.disco('#fffdf4', 0.46, 0.06, 0, 0.68, 0, 3, true).disco('#46505c', 0.2, 0.05, 0, 0, 0).p('#dfe4e6', 0.06, 1.75, 0.06, 0, 0.05, 0); for (const [i, [r, y]] of ([[0.86, 1.78], [0.6, 1.87], [0.34, 1.96]] as const).entries()) c.disco(i % 2 ? b : a, r, 0.09, 0, y, 0, 3); c.p(b, 0.1, 0.1, 0.1, 0, 2.05, 0); if (emCima) c.em(0, 0, 0, emCima, 0.742);
  });
  for (const k of [1, 3]) c.em(0, 0, k, () => { c.em(0, -0.76, 0, () => desenharCadeira(cadeiras)); c.ponto(0.56, -0.86, 'comer', 'Tomar sorvete na sombra', 0, [0, 0.45, -0.76]); });
}
