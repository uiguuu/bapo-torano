import type { Caneta } from '../base/caneta.ts';

const PAO = ['#d99a45', '#c98234', '#e4b060', '#b86f2a'];
/** Forno de lastro com três bocas acesas. */
export function fornoDePao(c: Caneta): void {
  c.objeto('forno', 'mobiliario', () => {
    c.s('#b9bec2', 1.7, 1.62, 0.8, 0, 0.1, 0).p('#4a4f57', 1.6, 0.1, 0.7, 0, 0, 0).p('#8d949a', 1.76, 0.07, 0.86, 0, 1.72, 0);
    for (let i = 0; i < 3; i++) {
      const y = 0.26 + i * 0.46;
      c.p('#3a3d45', 1.24, 0.34, 0.03, -0.14, y, 0.41).p('#ff9d2e', 1.08, 0.18, 0.02, -0.14, y + 0.08, 0.43).p('#ffd76a', 1.0, 0.05, 0.02, -0.14, y + 0.09, 0.44).p('#e9edef', 0.9, 0.035, 0.04, -0.14, y + 0.29, 0.445);
      c.p('#d8432f', 0.09, 0.09, 0.03, 0.66, y + 0.2, 0.41).p('#2f3640', 0.09, 0.09, 0.03, 0.66, y + 0.06, 0.41);
    }
    c.naParede('fundo', () => c.p('#9aa1a7', 0.34, 0.75, 0.34, 0.3, 1.79, -0.15).p('#7d848b', 0.42, 0.06, 0.42, 0.3, 2.54, -0.13));
  });
}
export const paes = (c: Caneta, n: number, w: number, y: number, z: number, comprido = false) => {
  for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n, cor = PAO[(i * 5 + Math.round(y * 10)) % 4]; if (comprido) c.p(cor, 0.1, 0.42 + (i % 3) * 0.05, 0.12, x, y, z); else c.p(cor, w / n - 0.05, 0.1, 0.2, x, y, z).p('#f0cf8e', (w / n - 0.05) * 0.6, 0.02, 0.05, x, y + 0.1, z); }
};
export const doces = (c: Caneta, w: number, y: number, z: number, fundo: number) => {
  const tipos = [['#6b3a1e', '#f4e3c4'], ['#f08ab0', '#fff'], ['#f7e6b8', '#d8352a'], ['#e9b44c', '#6b3a1e'], ['#8a4a2a', '#e8415a']], n = Math.round(w / 0.32);
  for (let i = 0; i < n; i++) { const [a, b] = tipos[(i + Math.round(y * 7)) % 5], x = -w / 2 + ((i + 0.5) * w) / n; c.p(a, 0.23, 0.08, fundo, x, y, z).p(b, 0.19, 0.03, fundo - 0.04, x, y + 0.08, z); }
};
/** Coxinhas, esfihas e pastéis. */
export const salgados = (c: Caneta, w: number, y: number, z: number, fundo: number) => {
  const n = Math.round(w / 0.17); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; c.p(['#d98a34', '#c9742a', '#e6a950'][i % 3], 0.12, 0.08, fundo * 0.8, x, y, z).p(['#e7a552', '#d98a34', '#8a3b22'][i % 3], 0.06, 0.05, fundo * 0.45, x, y + 0.08, z); }
};
export const cafeteira = (c: Caneta, x: number, z: number, y = 0) => c.p('#c8362a', 0.62, 0.1, 0.42, x, y, z).p('#d8dde2', 0.58, 0.16, 0.2, x, y + 0.1, z - 0.09).p('#c8362a', 0.66, 0.14, 0.44, x, y + 0.26, z).p('#ffffff', 0.4, 0.06, 0.24, x, y + 0.4, z).p('#23282f', 0.05, 0.05, 0.16, x - 0.15, y + 0.19, z + 0.08).p('#23282f', 0.05, 0.05, 0.16, x + 0.15, y + 0.19, z + 0.08).p('#ffffff', 0.06, 0.05, 0.06, x - 0.15, y + 0.1, z + 0.1).p('#ffffff', 0.06, 0.05, 0.06, x + 0.15, y + 0.1, z + 0.1);
export const boleira = (c: Caneta, cor: string, cobertura: string, x: number, z: number, y = 0) => c.disco('#e9edef', 0.06, 0.1, x, y, z, 1).disco('#fbf7ec', 0.21, 0.02, x, y + 0.1, z).disco(cor, 0.17, 0.12, x, y + 0.12, z, 3).disco(cobertura, 0.17, 0.035, x, y + 0.24, z, 3).p('#d8352a', 0.05, 0.05, 0.05, x, y + 0.275, z);
