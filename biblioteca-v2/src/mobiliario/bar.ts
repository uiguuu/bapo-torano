import type { Caneta } from '../base/caneta.ts';

/** Mesa de sinuca ao longo de X, com dois pontos de jogo. */
export function sinuca(c: Caneta, madeira: string, pano: string, tabela: string): void {
  c.objeto('mesa-de-sinuca', 'mobiliario', () => {
    c.s(madeira, 2.3, 0.24, 1.3, 0, 0.5, 0).p(pano, 2.0, 0.02, 1.0, 0, 0.74, 0);
    for (const k of [-1, 1]) { c.p(tabela, 2.36, 0.09, 0.15, 0, 0.72, k * 0.6).p(tabela, 0.15, 0.09, 1.06, k * 1.105, 0.72, 0); for (const z of [-1, 1]) c.p(madeira, 0.18, 0.5, 0.18, k * 0.95, 0, z * 0.48).p('#e9b44c', 0.2, 0.05, 0.2, k * 0.95, 0.06, z * 0.48); }
    for (const x of [-1.03, 0, 1.03]) for (const z of [-0.53, 0.53]) c.p('#14110f', 0.13, 0.02, 0.13, x, 0.795, z);
    const bolas = ['#e0433a', '#f2c230', '#2f63c9', '#f08a2a', '#7a3fb0', '#1d1d22', '#3bb067', '#a82c2c', '#f7d768'];
    let i = 0; for (let l = 0; l < 3; l++) for (let j = 0; j <= l; j++) c.p(bolas[i++], 0.075, 0.075, 0.075, 0.42 + l * 0.085, 0.76, (j - l / 2) * 0.09);
    c.p('#fffdf4', 0.075, 0.075, 0.075, -0.55, 0.76, 0.12).p('#f2c230', 0.075, 0.075, 0.075, -0.2, 0.76, -0.3).p('#2f63c9', 0.075, 0.075, 0.075, 0.12, 0.76, 0.34);
    c.p('#d9a35c', 1.1, 0.025, 0.025, -0.75, 0.83, 0.42).p('#2f63c9', 0.05, 0.05, 0.05, 0.9, 0.81, -0.6);
  });
  c.ponto(-1.5, 0.12, 'jogar', 'Dar a tacada', 90).ponto(0.5, 1.0, 'jogar', 'Esperar a vez', 180);
}
export function tacos(c: Caneta, w: number, y: number, madeira: string): void {
  c.objeto('porta-tacos', 'mobiliario', () => c.naParede('fundo', () => {
    c.p(madeira, w, 0.1, 0.1, 0, y, 0).p(madeira, w, 0.08, 0.08, 0, y + 0.86, 0); const n = Math.round(w / 0.17);
    for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; c.p('#2a1712', 0.045, 0.4, 0.045, x, y + 0.1, 0.03).p('#d9a35c', 0.03, 0.72, 0.03, x, y + 0.5, 0.055).p('#2f63c9', 0.032, 0.025, 0.032, x, y + 1.22, 0.055); }
  }));
}
export function jukebox(c: Caneta): void {
  c.objeto('jukebox', 'mobiliario', () => {
    c.s('#7c2f8f', 0.86, 1.18, 0.56, 0, 0.06, 0).p('#7c2f8f', 0.7, 0.14, 0.56, 0, 1.24, 0).p('#7c2f8f', 0.46, 0.09, 0.56, 0, 1.38, 0).p('#2a1a2e', 0.8, 0.06, 0.5, 0, 0, 0);
    c.p('#ffd45e', 0.07, 1.06, 0.03, -0.35, 0.12, 0.29).p('#ffd45e', 0.07, 1.06, 0.03, 0.35, 0.12, 0.29).p('#e8415a', 0.56, 0.05, 0.03, 0, 1.24, 0.29).p('#7fe0d0', 0.36, 0.05, 0.03, 0, 1.33, 0.29);
    c.p('#2a1a2e', 0.56, 0.4, 0.03, 0, 0.16, 0.29); for (let i = 0; i < 4; i++) c.p('#f08a2a', 0.48, 0.03, 0.02, 0, 0.22 + i * 0.085, 0.31);
    c.p('#fff3d0', 0.54, 0.24, 0.03, 0, 0.88, 0.29); for (let i = 0; i < 4; i++) c.p(['#d8352a', '#2f6fb3', '#2f9d50', '#7c2f8f'][i], 0.1, 0.16, 0.02, -0.195 + i * 0.13, 0.92, 0.31); c.p('#ffd45e', 0.5, 0.05, 0.08, 0, 0.66, 0.31);
  });
  c.ponto(0, 0.7, 'musica', 'Escolher uma música', 180);
}
/** Fliperama de rua. */
export function fliperama(c: Caneta, cor: string, lateral: string, tela: string): void {
  c.objeto('fliperama', 'mobiliario', () => { c.s(cor, 0.66, 0.84, 0.7, 0, 0, 0).p(lateral, 0.7, 1.5, 0.4, 0, 0.02, -0.16).p('#17181c', 0.56, 0.46, 0.03, 0, 0.96, 0.05).p(tela, 0.44, 0.32, 0.01, 0, 1.03, 0.07).p('#fff3c4', 0.08, 0.08, 0.01, -0.08, 1.16, 0.08).p('#d8352a', 0.12, 0.06, 0.01, 0.08, 1.07, 0.08).p('#ffd45e', 0.6, 0.14, 0.05, 0, 1.38, 0.065).p('#23262c', 0.62, 0.05, 0.34, 0, 0.84, 0.17).p('#d8352a', 0.05, 0.12, 0.05, -0.17, 0.89, 0.18); for (let i = 0; i < 3; i++) c.p(['#f2c230', '#2f9d50', '#2f6fb3'][i], 0.05, 0.025, 0.05, 0.04 + i * 0.09, 0.89, 0.18); });
  c.ponto(0, 0.72, 'jogar', 'Jogar fliperama', 180);
}
export const garrafasNaPrateleira = (c: Caneta, w: number, cores: readonly string[]) => { const n = Math.round(w / 0.16); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n, cor = cores[(i * 7 + 3) % cores.length], h = 0.17 + ((i * 5) % 4) * 0.02; c.p(cor, 0.09, h, 0.09, x, 0, 0).p(cor, 0.04, 0.09, 0.04, x, h, 0); if (i % 2) c.p('#fff1c9', 0.102, 0.07, 0.102, x, 0.04, 0); } };
export function barril(c: Caneta, madeira: string, aro: string): void { c.objeto('barril', 'mobiliario', () => { c.disco(madeira, 0.27, 0.8, 0, 0, 0, 4, true).disco(madeira, 0.31, 0.44, 0, 0.18, 0, 4); for (const y of [0.08, 0.68]) c.disco(aro, 0.285, 0.05, 0, y, 0, 4); c.disco('#a9683a', 0.23, 0.012, 0, 0.8, 0, 4); }); }
export function engradado(c: Caneta, cor: string, n: number): void { c.objeto('engradado', 'mobiliario', () => { for (let i = 0; i < n; i++) { if (i) c.p(cor, 0.52, 0.27, 0.38, 0, i * 0.3, 0); else c.s(cor, 0.52, 0.27, 0.38, 0, 0, 0); c.p('#2a1712', 0.2, 0.06, 0.4, 0, i * 0.3 + 0.17, 0).p('#23150f', 0.5, 0.03, 0.36, 0, i * 0.3 + 0.27, 0); } for (let i = 0; i < 6; i++) c.p('#7a4318', 0.06, 0.1, 0.06, -0.16 + (i % 3) * 0.16, n * 0.3, i < 3 ? -0.09 : 0.09); }); }
export function televisao(c: Caneta, w: number, y: number): void { c.objeto('televisao', 'detalhe', () => c.naParede('fundo', () => { const h = w * 0.58; c.p('#1d1f25', w, h, 0.09, 0, y, 0).p('#2f9d50', w - 0.12, h - 0.12, 0.02, 0, y + 0.06, 0.05).p('#38b05c', (w - 0.12) / 3, h - 0.12, 0.004, 0, y + 0.06, 0.062).p('#eafbe9', 0.02, h - 0.12, 0.004, 0, y + 0.06, 0.066).p('#fff', w * 0.2, 0.07, 0.006, -w * 0.3, y + h - 0.17, 0.062); [['#e0433a', -0.2, 0.3], ['#2f63c9', 0.16, 0.45], ['#e0433a', 0.3, 0.25], ['#2f63c9', -0.34, 0.5], ['#fff', 0.05, 0.36]].forEach(([q, x, v]) => c.p(q as string, 0.05, 0.08, 0.006, (x as number) * w, y + (v as number) * h, 0.067)); })); }
