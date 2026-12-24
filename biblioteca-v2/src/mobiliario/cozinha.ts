import type { Caneta } from '../base/caneta.ts';

const ACO = '#c3cad0', CLARO = '#e4e8ea', ESCURO = '#2b2f38';
export const panela = (c: Caneta, x: number, z: number, y: number, cor: string, caldo: string, r = 0.15) => c.disco(cor, r, r * 1.1, x, y, z).disco(caldo, r * 0.82, 0.014, x, y + r * 1.1, z).p(cor, r * 2.5, 0.03, 0.06, x, y + r * 0.8, z);
/** Fogão industrial com bocas acesas e panelas. */
export function fogao(c: Caneta, w: number): void {
  c.objeto('fogao', 'mobiliario', () => {
    c.s(CLARO, w, 0.74, 0.66, 0, 0.08, 0).p(ESCURO, w - 0.08, 0.08, 0.56, 0, 0, 0).p(ESCURO, w + 0.02, 0.05, 0.7, 0, 0.82, 0).p(CLARO, w, 0.3, 0.05, 0, 0.87, -0.32); const n = Math.round(w / 0.42), l = w / n;
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * l; c.p('#d8352a', 0.06, 0.06, 0.03, x, 0.72, 0.34); for (const [j, z] of [-0.16, 0.16].entries()) { c.p('#4aa3ff', 0.2, 0.02, 0.2, x, 0.87, z); if ((i + j) % 2 === 0) panela(c, x, z, 0.89, ['#c8362a', '#8d949a', '#2f6fb3'][(i + j) % 3], ['#5a2f1c', '#f2c24a', '#d8602a', '#f4f1e6'][(i * 2 + j) % 4]); else c.p('#17181c', 0.28, 0.02, 0.04, x, 0.89, z).p('#17181c', 0.04, 0.02, 0.28, x, 0.892, z); } }
    for (let i = 0; i < Math.max(1, Math.round(w / 0.8)); i++) { const q = Math.max(1, Math.round(w / 0.8)), x = -w / 2 + ((i + 0.5) * w) / q; c.p('#3a434a', w / q - 0.14, 0.42, 0.02, x, 0.16, 0.335).p('#ff9d2e', w / q - 0.34, 0.2, 0.01, x, 0.24, 0.35).p(ACO, w / q - 0.24, 0.035, 0.04, x, 0.6, 0.35); }
  });
}
/** Churrasqueira de tijolo com espetos e brasa. */
export function churrasqueira(c: Caneta, w: number): void {
  c.objeto('churrasqueira', 'mobiliario', () => {
    const T = '#b5532f', T2 = '#cd7048'; c.s(T, w, 0.8, 0.78, 0, 0, 0).p('#d8c3a0', w + 0.06, 0.06, 0.84, 0, 0.8, 0); const n = Math.round(w / 0.36); for (let l = 0; l < 3; l++) for (let i = 0; i < n; i++) if ((i + l) % 2) c.p(T2, 0.3, 0.15, 0.02, -w / 2 + ((i + 0.5) * w) / n, 0.14 + l * 0.22, 0.395);
    c.p('#2a1410', w - 0.2, 0.05, 0.56, 0, 0.85, 0).p('#ff7a1f', w - 0.3, 0.03, 0.44, 0, 0.885, 0); for (let i = 0; i < Math.round(w / 0.24); i++) c.p(['#3a2018', '#ffd23f'][i % 2], 0.1, 0.05, 0.12, -w / 2 + 0.25 + i * 0.22, 0.89, (i % 3 - 1) * 0.13);
    for (const k of [-1, 1]) c.p(T, 0.1, 0.24, 0.6, k * (w / 2 - 0.05), 0.86, 0); const e = Math.floor((w - 0.3) / 0.24); for (let i = 0; i < e; i++) { const x = -w / 2 + 0.27 + (i * (w - 0.54)) / Math.max(1, e - 1); c.p(ACO, 0.025, 0.025, 0.98, x, 1.12, 0.08).p('#8c4f2b', 0.045, 0.045, 0.16, x, 1.11, 0.62); for (let j = 0; j < 3; j++) c.p(['#8a3b22', '#b5532f', '#6b2a18'][(i + j) % 3], 0.12, 0.1, 0.13, x, 1.08, -0.2 + j * 0.17); }
    c.naParede('fundo', () => c.p(T, w, 0.5, 0.36, 0, 1.62, -0.2).p('#d8c3a0', w + 0.06, 0.06, 0.42, 0, 1.58, -0.2).p(T, w * 0.44, 0.44, 0.3, 0, 2.12, -0.23).p('#d8c3a0', w * 0.5, 0.06, 0.36, 0, 2.56, -0.2));
  });
}
export const COMIDAS = [['#5a2f1c', '#7a4326'], ['#fffdf4', '#f1e8d0'], ['#e8a23a', '#f6c85a'], ['#5fae3f', '#d8352a'], ['#c8562a', '#e88a4a'], ['#f2d060', '#fff3c4'], ['#8a3b22', '#c9683f'], ['#2f8f4e', '#a8d86a']] as const;
/** Bufê de cubas nos dois lados, com vidro baixo. frio: usa gelo no lugar do aço. */
export function bufe(c: Caneta, w: number, cor: string, friso: string, comidas: readonly (readonly [string, string])[] = COMIDAS): void {
  c.objeto('bufe', 'mobiliario', () => {
    c.s(cor, w, 0.74, 1.1, 0, 0.08, 0).p(ESCURO, w - 0.1, 0.08, 1.0, 0, 0, 0).p(friso, w + 0.06, 0.06, 1.2, 0, 0.8, 0); const n = Math.round(w / 0.55), l = (w - 0.12) / n;
    for (let i = 0; i < n; i++) for (const [j, z] of [-0.27, 0.27].entries()) { const [a, b] = comidas[(i + j * 3) % comidas.length], x = -w / 2 + 0.06 + (i + 0.5) * l; c.p(ACO, l - 0.05, 0.03, 0.46, x, 0.86, z).p(a, l - 0.12, 0.035, 0.38, x, 0.88, z); for (let q = 0; q < 4; q++) c.p(b, 0.09, 0.03, 0.08, x + (q % 2 ? 0.09 : -0.09), 0.915, z + (q < 2 ? -0.09 : 0.09)); c.p(CLARO, 0.03, 0.03, 0.28, x + l * 0.3, 0.92, z + (j ? 0.16 : -0.16)); }
    for (const k of [-1, 1]) c.p(ACO, 0.04, 0.32, 0.04, k * (w / 2 - 0.05), 0.86, 0); c.p(ACO, w - 0.06, 0.04, 0.06, 0, 1.18, 0).vidro(w - 0.14, 0.015, 0.6, 0, 1.225, 0);
  });
}
export const pilhaDePratos = (c: Caneta, n: number, x: number, z: number, y = 0) => { for (let i = 0; i < n; i++) c.p(i % 2 ? '#dfe4e4' : '#ffffff', 0.24, 0.025, 0.24, x, y + i * 0.025, z); };
/** Balança de prato com visor de preço. */
export const balancaDePrato = (c: Caneta, x: number, z: number, y = 0) => c.p(CLARO, 0.36, 0.07, 0.34, x, y, z).p(ACO, 0.3, 0.02, 0.26, x, y + 0.07, z + 0.02).disco('#ffffff', 0.11, 0.015, x, y + 0.09, z + 0.02).p('#5a2f1c', 0.1, 0.05, 0.08, x - 0.02, y + 0.105, z).p('#5fae3f', 0.08, 0.04, 0.08, x + 0.04, y + 0.105, z + 0.06).p(ESCURO, 0.04, 0.22, 0.04, x, y + 0.07, z - 0.16).p(ESCURO, 0.3, 0.13, 0.05, x, y + 0.27, z - 0.16).p('#7dff9a', 0.22, 0.07, 0.06, x, y + 0.3, z - 0.16);
/** Refresqueira de dois ou três sucos. */
export const refresqueira = (c: Caneta, sucos: readonly string[], x: number, z: number, y = 0) => { const w = sucos.length * 0.26; c.p(CLARO, w + 0.04, 0.16, 0.34, x, y, z).p(ACO, w - 0.06, 0.02, 0.14, x, y + 0.02, z + 0.2); sucos.forEach((s, i) => { const px = x - w / 2 + (i + 0.5) * 0.26; c.p(s, 0.21, 0.26, 0.26, px, y + 0.16, z).p('#ffffff', 0.225, 0.05, 0.275, px, y + 0.42, z).p(ESCURO, 0.05, 0.07, 0.05, px, y + 0.13, z + 0.19); }); };
export function piaIndustrial(c: Caneta, w: number): void { c.objeto('pia-industrial', 'mobiliario', () => { c.s(CLARO, w, 0.16, 0.6, 0, 0.7, 0).p(ACO, w - 0.1, 0.04, 0.5, 0, 0.22, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) c.p(ACO, 0.05, 0.7, 0.05, x * (w / 2 - 0.05), 0, z * 0.25); const n = Math.max(1, Math.round(w / 0.8)); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; c.p('#7f8b92', w / n - 0.22, 0.012, 0.36, x, 0.86, 0.04).p('#8fd0f0', w / n - 0.32, 0.012, 0.26, x, 0.866, 0.04).p('#ffffff', 0.12, 0.05, 0.1, x - 0.06, 0.876, 0.04).p(ACO, 0.04, 0.26, 0.04, x, 0.86, -0.24).p(ACO, 0.04, 0.04, 0.2, x, 1.1, -0.16); } c.p(CLARO, w, 0.24, 0.04, 0, 0.86, -0.29).p('#f2c230', 0.16, 0.2, 0.16, 0, 0.26, 0.08).p('#2f9d50', 0.14, 0.16, 0.14, w * 0.25, 0.26, 0); }); }
/** Cardápio de lousa na parede: linhas de giz e preço. */
export function lousa(c: Caneta, w: number, h: number, x: number, y: number, P: number, cores: readonly string[] = ['#fffdf4', '#ffd45e', '#ff9da8']): void { c.objeto('lousa', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.2; c.p('#a9683a', w, h, 0.05, x, y, z + 0.01).p('#24342e', w - 0.1, h - 0.1, 0.02, x, y + 0.05, z + 0.04); const n = Math.floor((h - 0.28) / 0.13); c.p(cores[1], w * 0.5, 0.07, 0.01, x, y + h - 0.2, z + 0.055); for (let i = 0; i < n; i++) c.p(cores[i % 3 ? 0 : 2], w * (0.36 + ((i * 7) % 4) * 0.05), 0.035, 0.01, x - w * 0.18, y + 0.11 + i * 0.13, z + 0.055).p(cores[1], w * 0.14, 0.035, 0.01, x + w * 0.33, y + 0.11 + i * 0.13, z + 0.055); })); }
