import type { Caneta } from '../base/caneta.ts';

const FERRO = '#2b2f38', ACO = '#c3cad0';
/** Esteira: a pessoa corre olhando para -Z, para o painel. */
export function esteira(c: Caneta, cor: string): void {
  c.objeto('esteira', 'mobiliario', () => {
    c.s(FERRO, 0.78, 0.14, 1.6, 0, 0, 0).p('#14171c', 0.54, 0.02, 1.4, 0, 0.14, 0.05);
    for (const k of [-1, 1]) c.p(cor, 0.1, 0.05, 1.56, k * 0.33, 0.14, 0).p(ACO, 0.05, 0.9, 0.07, k * 0.35, 0.14, -0.66).p(ACO, 0.05, 0.05, 0.6, k * 0.35, 0.86, -0.36);
    c.p(cor, 0.82, 0.2, 0.12, 0, 1.0, -0.68).p('#7fe0d0', 0.34, 0.11, 0.02, 0, 1.05, -0.61);
    for (let i = 0; i < 3; i++) c.p('#3a4049', 0.5, 0.004, 0.03, 0, 0.16, -0.35 + i * 0.42);
  });
  c.ponto(0, 1.16, 'treinar', 'Correr na esteira', 180, [0, 0.16, 0.05]);
}
export function bicicleta(c: Caneta, cor: string): void {
  c.objeto('bicicleta-ergometrica', 'mobiliario', () => {
    c.s(FERRO, 0.5, 0.06, 0.14, 0, 0, 0.42).s(FERRO, 0.5, 0.06, 0.14, 0, 0, -0.47).s(FERRO, 0.12, 0.1, 0.9, 0, 0.05, 0);
    c.roda(cor, 0.24, 0.1, 0, 0.36, -0.28, 'x').roda(ACO, 0.1, 0.13, 0, 0.36, -0.28, 'x', 2);
    c.p(FERRO, 0.08, 0.6, 0.08, 0, 0.12, 0.24).p('#14171c', 0.24, 0.08, 0.3, 0, 0.72, 0.26).p(FERRO, 0.07, 0.95, 0.07, 0, 0.12, -0.49).p(cor, 0.5, 0.06, 0.08, 0, 1.03, -0.42).p('#7fe0d0', 0.2, 0.13, 0.03, 0, 1.09, -0.48);
    for (const k of [-1, 1]) c.p('#14171c', 0.055, 0.04, 0.2, k * 0.23, 1.04, -0.32).p('#14171c', 0.14, 0.03, 0.12, k * 0.16, 0.24 + k * 0.08, -0.06);
  });
  c.ponto(0.62, 0.3, 'treinar', 'Pedalar', 180, [0, 0.8, 0.26]);
}
export const anilhas = (c: Caneta, cor: string, x: number, y: number, z: number, r = 0.2) => { for (const k of [-1, 1]) c.roda(cor, r, 0.07, x + k * 0.72, y, z, 'x').roda(FERRO, r * 0.7, 0.05, x + k * 0.8, y, z, 'x', 2); };
/** Supino: deita com a cabeça para -Z. */
export function supino(c: Caneta, estofado: string, peso: string): void {
  c.objeto('supino', 'mobiliario', () => {
    c.s(estofado, 0.36, 0.09, 1.3, 0, 0.4, 0.08).p(FERRO, 0.1, 0.4, 0.1, 0, 0, 0.6).p(FERRO, 0.5, 0.06, 0.1, 0, 0, 0.6).s(FERRO, 1.1, 0.07, 0.12, 0, 0, -0.52);
    for (const k of [-1, 1]) c.p(FERRO, 0.08, 1.0, 0.08, k * 0.5, 0.05, -0.52).p(peso, 0.09, 0.06, 0.1, k * 0.5, 1.03, -0.5);
    c.p(ACO, 1.84, 0.04, 0.04, 0, 1.0, -0.44); anilhas(c, peso, 0, 1.02, -0.44);
  });
  c.ponto(0.62, 0.42, 'treinar', 'Deitar no supino', 270, [0, 0.49, 0.08]);
}
/** Gaiola de agachamento. */
export function gaiola(c: Caneta, cor: string, peso: string): void {
  c.objeto('gaiola', 'mobiliario', () => {
    for (const x of [-1, 1]) { c.s(cor, 0.09, 0.09, 1.1, x * 0.6, 0, 0); for (const z of [-1, 1]) c.p(cor, 0.09, 1.96, 0.09, x * 0.6, 0.09, z * 0.5); c.p(cor, 0.09, 0.09, 1.09, x * 0.6, 2.05, 0).p(ACO, 0.05, 0.05, 0.9, x * 0.6, 0.62, 0); }
    c.p(cor, 1.11, 0.09, 0.09, 0, 2.05, -0.5).p(ACO, 1.11, 0.05, 0.05, 0, 2.07, 0.5).p('#14171c', 1.0, 0.03, 0.9, 0, 0.04, 0);
    c.p(ACO, 1.9, 0.045, 0.045, 0, 1.16, 0.56); anilhas(c, peso, 0, 1.18, 0.56, 0.24);
  });
  c.ponto(0, 1.12, 'treinar', 'Agachar com a barra', 180);
}
export function estanteDeHalteres(c: Caneta, w: number, cor: string, pesos: readonly string[]): void {
  c.objeto('halteres', 'mobiliario', () => {
    c.s(FERRO, w, 0.08, 0.5, 0, 0, 0);
    for (const k of [-1, 1]) c.p(FERRO, 0.07, 0.95, 0.3, k * (w / 2 - 0.04), 0.08, -0.08);
    for (let n = 0; n < 3; n++) {
      const y = 0.2 + n * 0.32, z = 0.12 - n * 0.12, q = Math.round(w / 0.32);
      c.p(cor, w - 0.14, 0.04, 0.26, 0, y, z);
      for (let i = 0; i < q; i++) { const x = -w / 2 + 0.07 + ((i + 0.5) * (w - 0.14)) / q, t = 0.1 + i * 0.006; c.p(ACO, 0.05, 0.04, 0.24, x, y + 0.08, z); for (const k of [-1, 1]) c.p(pesos[(i + n) % pesos.length], t + 0.06, t + 0.03, 0.08, x, y + 0.04, z + k * 0.09); }
    }
  });
}
/** Saco de pancada no próprio pedestal. */
export function sacoDePancada(c: Caneta, cor: string, faixa: string): void {
  c.objeto('saco-de-pancada', 'mobiliario', () => {
    c.s(FERRO, 0.9, 0.1, 0.9, 0, 0, -0.2).p(FERRO, 0.12, 2.1, 0.12, 0, 0.1, -0.56).p(FERRO, 0.1, 0.1, 0.7, 0, 2.2, -0.27).p(ACO, 0.03, 0.26, 0.03, 0, 1.94, 0.02);
    c.disco(cor, 0.2, 1.16, 0, 0.74, 0.02, 3).disco(faixa, 0.214, 0.12, 0, 1.52, 0.02, 3).disco(faixa, 0.214, 0.08, 0, 0.98, 0.02, 3);
  });
  c.ponto(0, 0.72, 'treinar', 'Bater no saco', 180);
}
export function bebedouro(c: Caneta): void {
  c.objeto('bebedouro', 'mobiliario', () => { c.s('#e7ecee', 0.36, 0.9, 0.36, 0, 0, 0).p('#9fb1b8', 0.24, 0.22, 0.02, 0, 0.55, 0.19).p('#2f6fb3', 0.05, 0.05, 0.05, -0.06, 0.7, 0.2).p('#d8352a', 0.05, 0.05, 0.05, 0.06, 0.7, 0.2).disco('#6fc0e6', 0.15, 0.34, 0, 0.94, 0).disco('#a9def4', 0.12, 0.06, 0, 1.28, 0).p('#2f6fb3', 0.14, 0.04, 0.14, 0, 0.9, 0); });
  c.ponto(0, 0.55, 'agua', 'Beber água', 180);
}
export function armarios(c: Caneta, w: number, cores: readonly string[]): void {
  c.objeto('armarios', 'mobiliario', () => {
    const n = Math.round(w / 0.42), l = w / n; c.s('#4a5160', w, 1.7, 0.42, 0, 0.06, 0).p('#23282f', w - 0.06, 0.06, 0.36, 0, 0, 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + (i + 0.5) * l, y = 0.12 + j * 0.82; c.p(cores[(i + j) % cores.length], l - 0.04, 0.78, 0.02, x, y, 0.22).p('#23282f', l * 0.5, 0.02, 0.01, x, y + 0.64, 0.234).p('#23282f', l * 0.5, 0.02, 0.01, x, y + 0.58, 0.234).p('#f2f2ea', 0.03, 0.09, 0.02, x + l / 2 - 0.08, y + 0.34, 0.235); }
  });
}
/** Catraca: o braço fecha o meio, a passagem livre fica ao lado. */
export function catraca(c: Caneta, cor: string): void {
  c.objeto('catraca', 'mobiliario', () => { c.s(cor, 0.24, 0.92, 0.8, 0, 0, 0).p('#e7ecee', 0.28, 0.05, 0.84, 0, 0.92, 0).p('#6fe08a', 0.12, 0.01, 0.18, 0, 0.97, 0.22).p('#d8dde2', 0.34, 0.045, 0.045, 0.28, 0.74, 0).p('#d8dde2', 0.045, 0.3, 0.045, 0.14, 0.46, 0); });
}
export function kettlebell(c: Caneta, cor: string, x: number, z: number): void { c.objeto('kettlebell', 'detalhe', () => c.p(cor, 0.2, 0.18, 0.2, x, 0.04, z).p(FERRO, 0.16, 0.04, 0.05, x, 0.31, z).p(FERRO, 0.04, 0.1, 0.05, x - 0.06, 0.22, z).p(FERRO, 0.04, 0.1, 0.05, x + 0.06, 0.22, z)); }
