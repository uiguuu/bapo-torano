import type { Caneta } from '../base/caneta.ts';

const PNEU = '#26272d', FERRO = '#3b414b';
/** Elevador de duas colunas. O vão entre elas é livre no chão. */
export function elevador(c: Caneta, cor: string, altura: number): void {
  c.objeto('elevador', 'mobiliario', () => {
    for (const k of [-1, 1]) {
      c.s(cor, 0.34, 2.5, 0.26, 0, 0.05, k * 1.2).s(FERRO, 0.7, 0.05, 0.5, 0, 0, k * 1.2).p('#23262c', 0.12, 2.3, 0.02, 0, 0.15, k * 1.06).p('#f2c230', 0.36, 0.12, 0.28, 0, 1.0, k * 1.2);
      for (const x of [-1, 1]) c.p(FERRO, 0.8, 0.09, 0.1, x * 0.44, altura + 0.08, k * 0.92).p('#d8352a', 0.16, 0.05, 0.16, x * 0.8, altura + 0.14, k * 0.88);
    }
    c.p(cor, 0.2, 0.12, 2.6, 0, 2.55, 0);
  });
}
export function pilhaDePneus(c: Caneta, n: number): void {
  c.objeto('pneus', 'mobiliario', () => { for (let i = 0; i < n; i++) c.disco(PNEU, 0.34, 0.17, 0, i * 0.2, 0, 4, i === 0); c.disco('#3a3c44', 0.29, n * 0.2 - 0.05, 0, 0.01, 0, 4).disco('#50535c', 0.21, 0.008, 0, n * 0.2 - 0.03, 0, 4).disco('#0f1013', 0.15, 0.008, 0, n * 0.2 - 0.022, 0, 3); });
}
/** Bancada com morsa e ferramentas. */
export function bancada(c: Caneta, w: number, cor: string, tampo: string): void {
  c.objeto('bancada', 'mobiliario', () => {
    c.s(tampo, w, 0.08, 0.66, 0, 0.82, 0).p(cor, w - 0.2, 0.05, 0.54, 0, 0.22, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) c.p(cor, 0.08, 0.82, 0.08, x * (w / 2 - 0.08), 0, z * 0.26);
    c.p(cor, 0.6, 0.46, 0.56, w / 2 - 0.44, 0.34, 0); for (let i = 0; i < 3; i++) c.p('#e9edef', 0.3, 0.03, 0.02, w / 2 - 0.44, 0.42 + i * 0.14, 0.29);
    c.p('#2f6fb3', 0.2, 0.12, 0.26, -w / 2 + 0.3, 0.9, 0.08).p('#2f6fb3', 0.2, 0.14, 0.07, -w / 2 + 0.3, 1.02, 0.15).p('#2f6fb3', 0.2, 0.14, 0.07, -w / 2 + 0.3, 1.02, -0.0).p('#c3cad0', 0.03, 0.03, 0.26, -w / 2 + 0.3, 0.96, 0.32);
    c.p('#d8432f', 0.44, 0.18, 0.22, 0.1, 0.9, -0.06).p('#23262c', 0.24, 0.05, 0.04, 0.1, 1.08, -0.06).p('#c3cad0', 0.36, 0.025, 0.05, -0.35, 0.9, 0.16).p('#e9b44c', 0.16, 0.05, 0.08, 0.5, 0.9, 0.16);
    c.p('#7a4a26', 0.5, 0.2, 0.36, -w / 2 + 0.55, 0.27, 0).p('#46505c', 0.3, 0.26, 0.3, 0.1, 0.27, 0);
  });
}
/** Painel com o contorno das ferramentas. */
export function painelDeFerramentas(c: Caneta, w: number, y: number, cor: string): void {
  c.objeto('painel-de-ferramentas', 'mobiliario', () => c.naParede('fundo', () => {
    c.p(cor, w, 0.9, 0.05, 0, y, 0);
    const n = Math.floor(w / 0.27), aco = ['#d5dbdf', '#c3cad0'];
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.16 + (i * (w - 0.32)) / (n - 1), q = i % 4, a = aco[i % 2];
      if (q === 0) c.p(a, 0.05, 0.42, 0.03, x, y + 0.24, 0.04).p(a, 0.13, 0.09, 0.03, x, y + 0.66, 0.04).p(a, 0.13, 0.07, 0.03, x, y + 0.17, 0.04);
      if (q === 1) c.p('#8a4f2a', 0.05, 0.4, 0.03, x, y + 0.2, 0.04).p('#5a626c', 0.2, 0.1, 0.05, x, y + 0.6, 0.05);
      if (q === 2) c.p('#d8432f', 0.06, 0.2, 0.04, x, y + 0.56, 0.045).p(a, 0.03, 0.32, 0.025, x, y + 0.24, 0.04);
      if (q === 3) c.p(a, 0.1, 0.18, 0.03, x, y + 0.6, 0.04).p('#2f6fb3', 0.04, 0.34, 0.035, x - 0.04, y + 0.26, 0.043).p('#2f6fb3', 0.04, 0.34, 0.035, x + 0.04, y + 0.26, 0.043);
    }
  }));
}
export function carrinhoDeFerramentas(c: Caneta, cor: string): void {
  c.objeto('carrinho-de-ferramentas', 'mobiliario', () => {
    c.s(cor, 0.72, 0.76, 0.46, 0, 0.12, 0).p('#23262c', 0.76, 0.04, 0.5, 0, 0.88, 0); for (const x of [-0.28, 0.28]) c.p('#17181c', 0.1, 0.12, 0.4, x, 0, 0);
    for (let i = 0; i < 4; i++) c.p('#f4f1e6', 0.6, 0.025, 0.02, 0, 0.26 + i * 0.16, 0.24).p('#8f2a1f', 0.68, 0.012, 0.01, 0, 0.2 + i * 0.16, 0.233);
    c.p('#c3cad0', 0.3, 0.03, 0.05, -0.1, 0.92, 0.08).p('#2f6fb3', 0.12, 0.07, 0.2, 0.2, 0.92, 0);
  });
}
export function compressor(c: Caneta, cor: string): void {
  c.objeto('compressor', 'mobiliario', () => { c.s(cor, 1.1, 0.4, 0.36, 0, 0.18, 0).p(cor, 0.94, 0.48, 0.28, 0, 0.14, 0).p('#23262c', 0.4, 0.22, 0.28, -0.12, 0.62, 0).p('#5a626c', 0.22, 0.3, 0.24, 0.28, 0.62, 0).p('#e9edef', 0.12, 0.12, 0.03, 0.28, 0.72, 0.13).roda('#17181c', 0.14, 0.08, -0.38, 0.14, 0.2, 'z', 2).roda('#17181c', 0.14, 0.08, -0.38, 0.14, -0.2, 'z', 2).p('#17181c', 0.08, 0.18, 0.3, 0.4, 0, 0); });
}
export function tambor(c: Caneta, cor: string): void {
  c.objeto('tambor', 'mobiliario', () => { c.disco(cor, 0.29, 0.86, 0, 0, 0, 4, true); for (const y of [0.26, 0.56]) c.disco('#f4f1e6', 0.302, 0.03, 0, y, 0, 4); c.disco('#23262c', 0.2, 0.01, 0, 0.86, 0).p('#c3cad0', 0.07, 0.03, 0.07, 0.1, 0.87, 0.04); });
}
/** Guincho hidráulico de motor. */
export function guincho(c: Caneta, cor: string): void {
  c.objeto('guincho', 'mobiliario', () => { for (const k of [-1, 1]) c.s(cor, 1.3, 0.1, 0.1, 0.1, 0.06, k * 0.34); c.s(cor, 0.14, 0.1, 0.78, -0.5, 0.06, 0).p(cor, 0.14, 1.5, 0.14, -0.5, 0.16, 0).p(cor, 1.2, 0.13, 0.12, 0.03, 1.62, 0).p('#c3cad0', 0.07, 0.8, 0.07, -0.26, 0.8, 0).p('#23262c', 0.04, 0.42, 0.04, 0.5, 1.2, 0).p('#8d949a', 0.5, 0.34, 0.4, 0.5, 0.72, 0).p('#5a626c', 0.4, 0.14, 0.3, 0.5, 1.06, 0).p('#d8352a', 0.2, 0.1, 0.42, 0.42, 0.8, 0); });
}
/** Balanceadora com uma roda no eixo. */
export function balanceadora(c: Caneta, cor: string): void {
  c.objeto('balanceadora', 'mobiliario', () => { c.s(cor, 0.8, 0.86, 0.56, 0, 0, 0).p('#23262c', 0.84, 0.05, 0.6, 0, 0.86, 0).p('#23262c', 0.4, 0.3, 0.06, -0.14, 0.94, -0.2).p('#7fe0d0', 0.32, 0.2, 0.02, -0.14, 0.99, -0.16).roda(PNEU, 0.31, 0.2, 0.56, 0.72, 0, 'x').roda('#d5dbdf', 0.17, 0.22, 0.565, 0.72, 0, 'x', 2); });
}
