import type { Caneta } from '../base/caneta.ts';

/** Cadeira de barbeiro de frente para +Z. */
export function cadeiraDeBarbeiro(c: Caneta, estofado: string, claro: string): void {
  c.objeto('cadeira-de-barbeiro', 'mobiliario', () => {
    c.disco('#c3cad0', 0.33, 0.06, 0, 0, 0, 3, true).disco('#8d949a', 0.09, 0.32, 0, 0.06, 0).s(estofado, 0.6, 0.16, 0.58, 0, 0.4, 0).p(claro, 0.5, 0.03, 0.48, 0, 0.56, 0.02);
    c.p(estofado, 0.56, 0.62, 0.14, 0, 0.56, -0.27).p(claro, 0.4, 0.44, 0.03, 0, 0.64, -0.19).p(estofado, 0.3, 0.17, 0.12, 0, 1.2, -0.27).p('#c3cad0', 0.06, 0.04, 0.06, 0, 1.17, -0.27);
    for (const k of [-1, 1]) c.p('#c3cad0', 0.06, 0.2, 0.36, k * 0.31, 0.56, 0).p(estofado, 0.1, 0.06, 0.42, k * 0.31, 0.76, 0.01);
    c.p('#c3cad0', 0.4, 0.04, 0.2, 0, 0.16, 0.44).p('#c3cad0', 0.06, 0.26, 0.06, 0, 0.18, 0.34);
  });
}
/** Poste de barbeiro: listras em anéis. */
export function poste(c: Caneta): void {
  c.objeto('poste-de-barbeiro', 'detalhe', () => { c.disco('#c3cad0', 0.17, 0.18, 0, 0, 0, 3, true); const q = ['#d8352a', '#fffdf4', '#2f63c9', '#fffdf4']; for (let i = 0; i < 9; i++) c.disco(q[i % 4], 0.11, 0.11, 0, 0.18 + i * 0.11, 0, 3); c.disco('#c3cad0', 0.15, 0.08, 0, 1.17, 0, 3).disco('#fff3c4', 0.1, 0.12, 0, 1.25, 0); });
}
/** Espelho de parede com luzes. */
export function espelho(c: Caneta, w: number, h: number, y: number, moldura: string, luz = '#fff3c4'): void {
  c.objeto('espelho', 'mobiliario', () => c.naParede('fundo', () => { c.p(moldura, w, h, 0.05, 0, y, 0).p('#bfe0e8', w - 0.14, h - 0.14, 0.02, 0, y + 0.07, 0.03).p('#dff2f5', 0.1, h - 0.3, 0.004, -w * 0.2, y + 0.15, 0.042).p('#dff2f5', 0.04, h - 0.3, 0.004, -w * 0.2 + 0.12, y + 0.15, 0.042); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) c.p(luz, 0.055, 0.055, 0.05, k * (w / 2 - 0.035), y + 0.12 + (i * (h - 0.3)) / 2, 0.045); }));
}
export function lavatorio(c: Caneta, louca: string, estofado: string): void {
  c.objeto('lavatorio', 'mobiliario', () => { c.s('#3a3d45', 0.6, 0.62, 0.46, 0, 0, -0.42).p(louca, 0.66, 0.2, 0.52, 0, 0.62, -0.42).p('#8fd0f0', 0.44, 0.01, 0.32, 0, 0.82, -0.42).p('#c3cad0', 0.05, 0.22, 0.05, 0, 0.82, -0.63).p('#c3cad0', 0.05, 0.04, 0.2, 0, 1.0, -0.55).s(estofado, 0.56, 0.16, 0.66, 0, 0.32, 0.2).p('#c3cad0', 0.3, 0.32, 0.3, 0, 0, 0.2).p(estofado, 0.56, 0.3, 0.12, 0, 0.48, -0.08); });
}
