import type { Caneta } from '../base/caneta.ts';

export interface Carro { cor: string; escura: string; vidro?: string; taxi?: boolean; capo?: boolean; semRoda?: number; altura?: number; bagageiro?: boolean }
const PNEU = '#23242a', CALOTA = '#d5dbdf', CROMO = '#c9d0d6';
/** Carro popular quadradinho, 3,5 × 1,6 m, frente para +X. Erguido por altura, deixa passar por baixo. */
export function carro(c: Caneta, o: Carro): void {
  const y = o.altura ?? 0, v = o.vidro ?? '#a9d6df', no = y >= 1.4 ? 'p' : 's';
  c.objeto('carro', 'mobiliario', () => {
    c[no](o.cor, 3.5, 0.42, 1.5, 0, y + 0.28, 0).p(o.escura, 3.3, 0.12, 1.42, 0, y + 0.18, 0).p(o.cor, 3.3, 0.07, 1.44, 0, y + 0.7, 0).p(CROMO, 3.52, 0.04, 1.53, 0, y + 0.52, 0);
    // cabine em dois degraus, com vidros nos quatro lados
    c.p(v, 1.9, 0.36, 1.36, -0.25, y + 0.77, 0).p(o.cor, 1.62, 0.07, 1.32, -0.25, y + 1.13, 0).p(o.cor, 1.4, 0.03, 1.16, -0.25, y + 1.2, 0);
    for (const x of [-1.17, -0.27, 0.67]) for (const k of [-1, 1]) c.p(o.cor, 0.08, 0.35, 0.05, x, y + 0.77, k * 0.665);
    for (const k of [-1, 1]) {
      c.p('#fff3c4', 0.03, 0.14, 0.26, 1.755, y + 0.5, k * 0.52).p('#d8352a', 0.03, 0.14, 0.22, -1.755, y + 0.5, k * 0.56);
      c.p(CROMO, 0.14, 0.03, 0.03, -0.5, y + 0.62, k * 0.76).p(CROMO, 0.14, 0.03, 0.03, 0.42, y + 0.62, k * 0.76).p(o.cor, 0.07, 0.1, 0.14, 0.62, y + 0.78, k * 0.8);
    }
    for (const [x, n] of [[1.77, 1], [-1.77, 2]] as const) c.p(CROMO, 0.08, 0.12, 1.46, x, y + 0.26, 0).p('#f4f1e6', 0.02, 0.09, 0.36, x + (n === 1 ? 0.05 : -0.05), y + 0.28, 0);
    c.p('#2b2f38', 0.02, 0.11, 0.7, 1.755, y + 0.52, 0);
    let i = 0;
    for (const x of [-1.08, 1.08]) for (const k of [-1, 1]) { if (++i === o.semRoda) { c.p(CROMO, 0.2, 0.2, 0.08, x, y + 0.2, k * 0.72); continue; } c.roda(PNEU, 0.3, 0.2, x, y + 0.3, k * 0.72, 'z', 6).roda(CALOTA, 0.17, 0.02, x, y + 0.3, k * 0.83, 'z', 4); }
    if (o.taxi) c.p('#fff6dd', 0.24, 0.13, 0.5, -0.25, y + 1.23, 0).p('#2b2f38', 0.25, 0.04, 0.36, -0.25, y + 1.27, 0);
    if (o.bagageiro) { for (const x of [-0.75, 0.25]) c.p(FERRO, 0.05, 0.05, 1.2, x, y + 1.23, 0); c.p('#c98248', 0.9, 0.2, 0.7, -0.25, y + 1.28, 0).p('#2f6fb3', 0.5, 0.14, 0.5, -0.35, y + 1.48, 0.02); }
    if (o.capo) c.p('#2b2f38', 0.86, 0.02, 1.2, 1.22, y + 0.77, 0).p('#8d949a', 0.44, 0.13, 0.5, 1.2, y + 0.79, 0).p('#d8352a', 0.2, 0.1, 0.26, 1.42, y + 0.79, 0.42).p('#e9b44c', 0.1, 0.1, 0.16, 1.0, y + 0.79, -0.44).p(o.cor, 0.05, 0.86, 1.32, 0.74, y + 0.77, 0).p(o.escura, 0.02, 0.7, 1.1, 0.775, y + 0.85, 0);
  });
}
const FERRO = '#2b2f38';
/** Moto de frente para +X. */
export function moto(c: Caneta, cor: string, bau?: string): void {
  c.objeto('moto', 'mobiliario', () => {
    for (const x of [-0.56, 0.56]) c.roda(PNEU, 0.26, 0.1, x, 0.26, 0, 'z').roda(CALOTA, 0.13, 0.12, x, 0.26, 0, 'z', 2);
    c.s('#4a4f57', 0.66, 0.26, 0.24, 0, 0.2, 0).p(cor, 0.42, 0.18, 0.26, 0.12, 0.56, 0).p('#1d1f25', 0.62, 0.09, 0.24, -0.36, 0.6, 0).p(cor, 0.36, 0.06, 0.16, -0.64, 0.53, 0).p(cor, 0.3, 0.05, 0.14, 0.58, 0.53, 0);
    for (const k of [-1, 1]) c.p(CROMO, 0.045, 0.62, 0.035, 0.46, 0.26, k * 0.085).p(CROMO, 0.5, 0.06, 0.06, -0.36, 0.2, k * 0.16);
    c.p('#1d1f25', 0.05, 0.05, 0.66, 0.38, 0.88, 0).p(cor, 0.16, 0.2, 0.22, 0.5, 0.72, 0).p('#fff3c4', 0.02, 0.12, 0.14, 0.59, 0.76, 0);
    if (bau) c.p(bau, 0.46, 0.42, 0.46, -0.66, 0.69, 0).p('#fff3d0', 0.3, 0.16, 0.48, -0.66, 0.82, 0).p('#2b2f38', 0.48, 0.03, 0.48, -0.66, 1.11, 0);
  });
}
