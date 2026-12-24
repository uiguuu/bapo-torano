import type { Caneta } from '../base/caneta.ts';

/** Checkout de mercado: esteira, caixa e sacolas. O caixa fica em -X e o cliente passa em +X. */
export function checkout(c: Caneta, cor: string, numero: string): void {
  c.objeto('checkout', 'mobiliario', () => {
    c.s(cor, 0.6, 0.76, 2.0, 0, 0.04, 0).p('#23262c', 0.52, 0.04, 1.9, 0, 0, 0).p('#eef0ea', 0.66, 0.05, 2.06, 0, 0.8, 0).p('#23262c', 0.44, 0.012, 1.0, 0.03, 0.85, -0.42).p('#c3cad0', 0.44, 0.015, 0.34, 0.03, 0.85, 0.3);
    c.p('#2b2f38', 0.05, 0.2, 0.05, -0.2, 0.85, 0.34).p('#2b2f38', 0.06, 0.26, 0.36, -0.2, 1.03, 0.34).p('#7fd0e6', 0.01, 0.2, 0.3, -0.235, 1.06, 0.34);
    c.p('#fff', 0.26, 0.22, 0.18, 0.05, 0.85, 0.74).p('#2f9d50', 0.274, 0.07, 0.194, 0.05, 0.92, 0.74).p('#d8352a', 0.12, 0.14, 0.14, 0.05, 0.862, -0.2).p('#f2c230', 0.16, 0.1, 0.1, 0.05, 0.862, -0.45).p('#6fb0d8', 0.1, 0.2, 0.1, 0.02, 0.862, -0.7);
    c.p('#c3cad0', 0.04, 0.8, 0.04, -0.26, 0.85, 0.96).p(numero, 0.26, 0.24, 0.08, -0.2, 1.6, 0.96).p('#fffdf4', 0.12, 0.12, 0.09, -0.2, 1.66, 0.96);
  });
}
export function carrinhoDeCompras(c: Caneta, cor: string, cheio?: readonly string[]): void {
  c.objeto('carrinho-de-compras', 'mobiliario', () => {
    const a = '#b9c2c9'; c.s(a, 0.46, 0.04, 0.72, 0, 0.42, 0);
    for (const k of [-1, 1]) { c.p(a, 0.025, 0.04, 0.76, k * 0.23, 0.78, 0).p(a, 0.025, 0.04, 0.74, k * 0.23, 0.6, 0).p(a, 0.44, 0.04, 0.025, 0, 0.78, k * 0.37).p(a, 0.44, 0.04, 0.025, 0, 0.6, k * 0.36); for (const z of [-1, 1]) c.p(a, 0.03, 0.36, 0.03, k * 0.22, 0.42, z * 0.36).p('#23262c', 0.05, 0.1, 0.1, k * 0.2, 0, z * 0.28).p(a, 0.03, 0.34, 0.03, k * 0.2, 0.1, z * 0.28); }
    c.p(cor, 0.54, 0.05, 0.05, 0, 0.84, 0.46).p(a, 0.03, 0.05, 0.14, -0.21, 0.8, 0.41).p(a, 0.03, 0.05, 0.14, 0.21, 0.8, 0.41);
    if (cheio) for (let i = 0; i < 5; i++) c.p(cheio[i % cheio.length], 0.16, 0.16 + (i % 3) * 0.08, 0.17, i % 2 ? 0.1 : -0.1, 0.46, -0.24 + Math.floor(i / 2) * 0.22);
  });
}
/** Banca inclinada de hortifruti: dois degraus de caixotes. */
export function banca(c: Caneta, w: number, madeira: string, itens: readonly string[]): void {
  c.objeto('banca-de-frutas', 'mobiliario', () => {
    c.s(madeira, w, 0.5, 0.95, 0, 0, 0).p(madeira, w, 0.24, 0.46, 0, 0.5, -0.24).p('#5b8f3c', w + 0.04, 0.09, 0.02, 0, 0.36, 0.485);
    const n = Math.round(w / 0.6), l = w / n;
    for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) {
      const cor = itens[(i + f * n) % itens.length], y = f ? 0.74 : 0.5, z = f ? -0.24 : 0.235, x0 = -w / 2 + i * l;
      c.p('#f0dcb0', l - 0.04, 0.1, 0.42, x0 + l / 2, y, z).p(cor, l - 0.1, 0.05, 0.36, x0 + l / 2, y + 0.1, z);
      for (let k = 0; k < 4; k++) c.p(cor, 0.16, 0.05 + (k % 3) * 0.015, 0.13, x0 + 0.05 + ((k % 2) + 0.5) * ((l - 0.1) / 2), y + 0.15, z + (k < 2 ? -0.09 : 0.09));
    }
  });
}
export function cordaDeFila(c: Caneta, w: number, corda: string): void {
  c.objeto('pedestal-de-fila', 'mobiliario', () => { const n = Math.max(1, Math.round(w / 1.1)); for (let i = 0; i <= n; i++) { const x = -w / 2 + (i * w) / n; c.disco('#3a3d45', 0.13, 0.03, x, 0.03, 0).p('#c9a24a', 0.05, 0.84, 0.05, x, 0.06, 0).p('#e9b44c', 0.08, 0.06, 0.08, x, 0.9, 0); } c.s(corda, w, 0.06, 0.03, 0, 0.78, 0); });
}
export function extintor(c: Caneta, P: number, x: number): void { c.objeto('extintor', 'detalhe', () => c.naParede('fundo', () => c.p('#d8352a', 0.15, 0.42, 0.13, x, 0.5, -P / 2 + 0.28).p('#17181c', 0.07, 0.08, 0.07, x, 0.92, -P / 2 + 0.28).p('#d8352a', 0.24, 0.24, 0.02, x, 1.12, -P / 2 + 0.215).p('#fffdf4', 0.1, 0.14, 0.01, x, 1.17, -P / 2 + 0.23))); }
/** Porta fechada pintada na parede do fundo: banheiro, estoque. Não é passagem. */
export function portaFalsa(c: Caneta, x: number, P: number, cor: string, moldura: string, placa?: string): void { c.objeto('porta-interna', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.215; c.p(moldura, 0.94, 1.76, 0.05, x, 0.04, z).p(cor, 0.78, 1.66, 0.03, x, 0.04, z + 0.03).p('#e9b44c', 0.06, 0.06, 0.06, x + 0.29, 0.82, z + 0.06); if (placa) c.p(placa, 0.22, 0.22, 0.02, x, 1.28, z + 0.05).p('#fffdf4', 0.05, 0.12, 0.01, x, 1.32, z + 0.065); })); }
/** Forno a lenha: base de tijolo, câmara rebocada e coifa até a chaminé. */
export function fornoALenha(c: Caneta): void {
  c.objeto('forno-a-lenha', 'mobiliario', () => {
    const T = '#b5532f', T2 = '#c9683f', R = '#e7d2b0';
    c.s(T, 2.1, 0.86, 1.6, 0, 0, 0).p('#d8c3a0', 2.2, 0.08, 1.7, 0, 0.86, 0);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 5; i++) if ((i + l) % 2) c.p(T2, 0.34, 0.16, 0.02, -0.76 + i * 0.38 + (l % 2) * 0.06, 0.16 + l * 0.22, 0.81);
    c.p('#2a1712', 0.8, 0.5, 0.03, 0, 0.1, 0.815); for (let i = 0; i < 5; i++) c.p(['#8a5a30', '#a56b3a'][i % 2], 0.13, 0.11, 0.08, -0.28 + i * 0.14, 0.12 + (i % 2) * 0.12, 0.84);
    c.p(R, 1.86, 0.66, 1.3, 0, 0.94, -0.1).p('#d8c3a0', 1.94, 0.07, 1.38, 0, 1.6, -0.1).p(R, 1.3, 0.3, 0.86, 0, 1.67, -0.22).p('#d8c3a0', 1.36, 0.05, 0.92, 0, 1.97, -0.22);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) c.p(T2, 0.02, 0.1, 0.26, k * 0.935, 1.02 + i * 0.19, -0.45 + ((i * 0.37) % 0.7));
    c.p(T, 0.98, 0.62, 0.3, 0, 0.94, 0.7).p(T2, 1.06, 0.09, 0.34, 0, 1.56, 0.7).p('#2a1410', 0.7, 0.42, 0.02, 0, 0.94, 0.855).p('#ff8a1f', 0.6, 0.2, 0.02, 0, 0.94, 0.87).p('#ffd23f', 0.12, 0.3, 0.02, -0.12, 0.94, 0.885).p('#ffd23f', 0.1, 0.24, 0.02, 0.1, 0.94, 0.885).p('#ffd23f', 0.08, 0.16, 0.02, 0.22, 0.94, 0.885);
    c.naParede('fundo', () => c.p(T, 0.44, 0.7, 0.4, 0, 2.02, -0.42).p('#d8c3a0', 0.54, 0.08, 0.5, 0, 2.7, -0.42));
  });
}
export const pizza = (c: Caneta, x: number, z: number, y = 0, r = 0.2, tipo = 0) => {
  c.disco('#d99a45', r, 0.03, x, y, z, 4).disco(['#f2c24a', '#f6dfa0', '#e8a23a'][tipo], r * 0.84, 0.012, x, y + 0.03, z, 4);
  ([[-0.4, -0.35], [0.35, -0.4], [0.05, 0.05], [-0.4, 0.35], [0.4, 0.38]] as const).forEach(([a, b], i) => c.p([['#c8362a', '#c8362a'], ['#2f8f4e', '#d8352a'], ['#5a2f1c', '#fff3d0']][tipo][i % 2], r * 0.3, 0.014, r * 0.3, x + a * r, y + 0.042, z + b * r));
};
