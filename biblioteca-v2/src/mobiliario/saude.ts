import type { Caneta } from '../base/caneta.ts';

const ACO = '#c3cad0', BRANCO = '#f7f9f9', BORRACHA = '#2b2f38';
/** Leito com a cabeceira em -Z. Quem deita entra pelo lado direito. */
export function leito(c: Caneta, manta: string, uso = 'deitar', nome = 'Deitar no leito'): void {
  c.objeto('leito', 'mobiliario', () => {
    c.s(ACO, 0.86, 0.12, 1.9, 0, 0.3, 0).p(BRANCO, 0.82, 0.14, 1.84, 0, 0.42, 0).p(manta, 0.88, 0.1, 1.1, 0, 0.485, 0.36).p('#ffffff', 0.89, 0.106, 0.16, 0, 0.485, -0.17).p('#ffffff', 0.58, 0.1, 0.34, 0, 0.56, -0.68);
    c.p('#6fa8b8', 0.9, 0.56, 0.06, 0, 0.36, -0.96).p(BRANCO, 0.6, 0.2, 0.02, 0, 0.62, -0.925).p('#6fa8b8', 0.9, 0.4, 0.06, 0, 0.26, 0.96).p('#fffdf4', 0.24, 0.26, 0.02, 0, 0.34, 0.995).p('#8d949a', 0.16, 0.02, 0.01, 0, 0.5, 1.006);
    for (const k of [-1, 1]) { c.p(ACO, 0.03, 0.04, 0.8, k * 0.45, 0.72, -0.4); for (const z of [-0.78, -0.02]) c.p(ACO, 0.03, 0.34, 0.03, k * 0.45, 0.4, z); for (const z of [-0.8, 0.8]) c.p(ACO, 0.05, 0.22, 0.05, k * 0.34, 0.1, z).p(BORRACHA, 0.07, 0.12, 0.12, k * 0.34, 0, z); }
  });
  c.ponto(0.74, 0.45, uso, nome, 270, [0, 0.58, 0]);
}
/** Maca de rodas para corredor ou ambulância. */
export function maca(c: Caneta, cor: string): void {
  c.objeto('maca', 'mobiliario', () => { c.s(cor, 0.6, 0.12, 1.8, 0, 0.62, 0).p('#ffffff', 0.46, 0.08, 0.3, 0, 0.74, -0.68).p('#d8352a', 0.62, 0.02, 0.09, 0, 0.735, 0.1).p('#d8352a', 0.62, 0.02, 0.09, 0, 0.735, 0.55); for (const k of [-1, 1]) { c.p(ACO, 0.04, 0.05, 1.86, k * 0.31, 0.58, 0); for (const z of [-1, 1]) c.p(ACO, 0.045, 0.5, 0.045, k * 0.24, 0.12, z * 0.62).p(BORRACHA, 0.07, 0.13, 0.13, k * 0.24, 0, z * 0.62); c.p(ACO, 0.04, 0.04, 1.2, k * 0.24, 0.2, 0); } });
}
export function soro(c: Caneta): void {
  c.objeto('suporte-de-soro', 'mobiliario', () => c.p(BORRACHA, 0.4, 0.04, 0.06, 0, 0, 0).p(BORRACHA, 0.06, 0.035, 0.4, 0, 0, 0).p(ACO, 0.035, 1.5, 0.035, 0, 0.03, 0).p(ACO, 0.34, 0.03, 0.03, 0, 1.52, 0).p('#d9f0f6', 0.13, 0.22, 0.06, -0.14, 1.28, 0).p('#6fc0e6', 0.1, 0.1, 0.07, -0.14, 1.29, 0).p('#d9f0f6', 0.13, 0.22, 0.06, 0.14, 1.28, 0).p('#e8a0a0', 0.1, 0.12, 0.07, 0.14, 1.29, 0));
}
/** Monitor cardíaco sobre rodinhas. */
export function monitorCardiaco(c: Caneta): void {
  c.objeto('monitor-cardiaco', 'mobiliario', () => { c.s('#dfe6e8', 0.4, 0.1, 0.36, 0, 0.04, 0).p(ACO, 0.06, 0.74, 0.06, 0, 0.14, 0).p('#dfe6e8', 0.44, 0.34, 0.2, 0, 0.86, 0).p('#0f2a30', 0.36, 0.25, 0.02, 0, 0.91, 0.105); ([[-0.14, 0], [-0.08, 0], [-0.03, 0.06], [0.02, -0.05], [0.07, 0.02], [0.13, 0]] as const).forEach(([x, y]) => c.p('#5ff08a', 0.045, 0.025, 0.01, x, 1.04 + y, 0.118)); c.p('#d8352a', 0.05, 0.05, 0.03, 0.14, 0.93, 0.115); });
}
export function cadeiraDeRodas(c: Caneta, cor: string): void {
  c.objeto('cadeira-de-rodas', 'mobiliario', () => { c.s(cor, 0.42, 0.06, 0.42, 0, 0.42, 0).p(cor, 0.42, 0.4, 0.05, 0, 0.48, -0.2); for (const k of [-1, 1]) c.roda(BORRACHA, 0.29, 0.05, k * 0.27, 0.29, -0.08, 'x').roda(ACO, 0.22, 0.062, k * 0.27, 0.29, -0.08, 'x', 2).p(BORRACHA, 0.05, 0.12, 0.12, k * 0.19, 0, 0.36).p(ACO, 0.035, 0.36, 0.035, k * 0.19, 0.1, 0.3).p(ACO, 0.04, 0.04, 0.34, k * 0.215, 0.68, 0.0).p(BORRACHA, 0.05, 0.04, 0.16, k * 0.18, 0.86, -0.27).p('#8d949a', 0.14, 0.03, 0.18, k * 0.1, 0.1, 0.46); });
}
/** Biombo de pano em três folhas. */
export function biombo(c: Caneta, w: number, pano: string): void {
  c.objeto('biombo', 'mobiliario', () => { c.s(ACO, w, 0.05, 0.05, 0, 0.12, 0).p(ACO, w, 0.04, 0.04, 0, 1.14, 0); const n = Math.max(2, Math.round(w / 0.62)), l = w / n; for (let i = 0; i <= n; i++) c.p(ACO, 0.04, 1.18, 0.06, -w / 2 + 0.02 + (i * (w - 0.04)) / n, 0, 0); for (let i = 0; i < n; i++) { c.p(pano, l - 0.08, 0.95, 0.03, -w / 2 + (i + 0.5) * l, 0.18, 0); for (const k of [-1, 1]) c.p('#ffffff', 0.04, 0.942, 0.042, -w / 2 + (i + 0.5) * l + k * l * 0.2, 0.18, 0); } });
}
export function armarioDeRemedios(c: Caneta, w: number, cruz = '#d8352a'): void {
  c.objeto('armario-de-remedios', 'mobiliario', () => { c.s(BRANCO, w, 1.4, 0.42, 0, 0.05, 0).p('#9fb1b8', w - 0.06, 0.05, 0.36, 0, 0, 0).p('#9fd3e0', w - 0.12, 0.72, 0.02, 0, 0.66, 0.21); const q = ['#ff9da8', '#7fc8e8', '#f6d060', '#a8e0b8', '#ffffff', '#c8b0e8'], n = Math.round((w - 0.2) / 0.16); for (let j = 0; j < 2; j++) { c.p('#ffffff', w - 0.14, 0.02, 0.05, 0, 0.7 + j * 0.34, 0.235); for (let i = 0; i < n; i++) c.p(q[(i * 5 + j * 2) % 6], 0.11, 0.14 + ((i + j) % 3) * 0.04, 0.05, -w / 2 + 0.1 + ((i + 0.5) * (w - 0.2)) / n, 0.72 + j * 0.34, 0.235); } c.p('#dfe8ea', w - 0.12, 0.5, 0.02, 0, 0.1, 0.21).p('#9fb1b8', 0.02, 0.5, 0.012, 0, 0.1, 0.225).p(cruz, 0.26, 0.09, 0.02, -w / 4, 0.31, 0.228).p(cruz, 0.09, 0.26, 0.024, -w / 4, 0.225, 0.228); });
}
/** Aparelho de raio X: coluna, braço e mesa. */
export function raioX(c: Caneta): void {
  c.objeto('raio-x', 'mobiliario', () => { c.s('#dfe6e8', 0.8, 0.5, 1.8, 0, 0.1, 0.1).p('#46505c', 0.6, 0.1, 1.5, 0, 0, 0.1).p('#46505c', 0.7, 0.03, 1.7, 0, 0.6, 0.1).p('#dfe6e8', 0.24, 1.8, 0.2, 0.5, 0, -0.62).p('#dfe6e8', 0.56, 0.12, 0.16, 0.14, 1.56, -0.62).p('#2f8fa8', 0.36, 0.26, 0.4, -0.02, 1.34, -0.44).p('#ffd45e', 0.16, 0.06, 0.16, -0.02, 1.28, -0.4); });
  c.ponto(-0.78, 0.2, 'deitar', 'Tirar radiografia', 90, [0, 0.62, 0.1]);
}
/** Chapa de raio X acesa na parede: costelas ou osso. */
export function chapa(c: Caneta, x: number, y: number, P: number): void {
  c.objeto('chapa-de-raio-x', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.2; c.p('#dfe6e8', 1.3, 0.8, 0.06, x, y, z + 0.01); for (const k of [-1, 1]) { const px = x + k * 0.31; c.p('#1d4a66', 0.54, 0.66, 0.02, px, y + 0.07, z + 0.045); if (k < 0) { c.p('#dff4ff', 0.05, 0.5, 0.012, px, y + 0.14, z + 0.06); for (let i = 0; i < 4; i++) c.p('#a9dcf2', 0.36 - i * 0.03, 0.035, 0.01, px, y + 0.24 + i * 0.1, z + 0.058); } else c.p('#dff4ff', 0.07, 0.36, 0.012, px, y + 0.22, z + 0.06).p('#dff4ff', 0.18, 0.09, 0.012, px, y + 0.55, z + 0.06).p('#dff4ff', 0.18, 0.09, 0.012, px, y + 0.15, z + 0.06); } }));
}
export function pia(c: Caneta, w: number, cor = '#dfe8ea', louca = '#ffffff'): void {
  c.objeto('pia', 'mobiliario', () => { c.s(cor, w, 0.74, 0.5, 0, 0.06, 0).p('#46505c', w - 0.08, 0.06, 0.42, 0, 0, 0).p(louca, w + 0.04, 0.07, 0.56, 0, 0.8, 0).p('#8fd0f0', Math.min(0.46, w - 0.12), 0.008, 0.3, 0, 0.87, 0.04).p(ACO, 0.05, 0.2, 0.05, 0, 0.87, -0.2).p(ACO, 0.05, 0.04, 0.16, 0, 1.05, -0.13); });
}
/** Ambulância de frente para +X, 4,2 × 1,7 m. */
export function ambulancia(c: Caneta): void {
  c.objeto('ambulancia', 'mobiliario', () => {
    const B = '#fbfbf6', V = '#d8352a'; c.s(B, 4.1, 0.5, 1.6, 0, 0.28, 0).p(B, 2.7, 0.86, 1.58, -0.68, 0.78, 0).p('#a9d6df', 0.72, 0.42, 1.44, 0.98, 0.78, 0).p(B, 0.7, 0.07, 1.48, 0.96, 1.2, 0).p(V, 4.12, 0.12, 1.62, 0, 0.56, 0).p('#2b2f38', 3.9, 0.1, 1.5, 0, 0.18, 0);
    for (const k of [-1, 1]) { c.p(V, 0.5, 0.16, 0.02, -0.7, 1.12, k * 0.8).p(V, 0.16, 0.5, 0.024, -0.7, 0.95, k * 0.8).p('#a9d6df', 0.5, 0.26, 0.02, 0.2, 1.2, k * 0.795).p('#fff3c4', 0.03, 0.14, 0.26, 2.06, 0.7, k * 0.56); for (const x of [-1.25, 1.25]) c.roda('#23242a', 0.32, 0.2, x, 0.32, k * 0.76, 'z', 5).roda('#d5dbdf', 0.17, 0.02, x, 0.32, k * 0.87, 'z', 3); }
    c.p('#d8352a', 0.24, 0.14, 0.5, 0.42, 1.64, -0.3).p('#2f63c9', 0.24, 0.14, 0.5, 0.42, 1.64, 0.3).p('#c9d0d6', 0.1, 0.14, 1.56, 2.07, 0.26, 0).p('#a9d6df', 0.03, 0.34, 1.1, -2.04, 1.16, 0).p('#8d949a', 0.03, 0.66, 0.03, -2.07, 0.8, 0);
  });
}
