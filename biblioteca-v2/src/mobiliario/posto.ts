import type { Caneta } from '../base/caneta.ts';

/** Bomba dupla: bicos e visores nas faces +Z e -Z. */
export function bomba(c: Caneta, cor: string, faixa: string): void {
  c.objeto('bomba', 'mobiliario', () => {
    c.s('#f4f1e6', 0.86, 1.34, 0.46, 0, 0, 0).p(cor, 0.9, 0.3, 0.5, 0, 1.34, 0).p(faixa, 0.92, 0.07, 0.52, 0, 1.36, 0).p(cor, 0.9, 0.24, 0.5, 0, 0, 0);
    for (const k of [-1, 1]) {
      c.p('#1f2a33', 0.5, 0.26, 0.02, -0.12, 0.98, k * 0.235).p('#b9f2c8', 0.4, 0.07, 0.01, -0.12, 1.13, k * 0.25).p('#b9f2c8', 0.28, 0.06, 0.01, -0.12, 1.02, k * 0.25);
      [['#2f9d50', -0.26], ['#f2c230', 0], ['#d8352a', 0.26]].forEach(([q, x]) => c.p('#3a4049', 0.17, 0.32, 0.03, x as number, 0.56, k * 0.24).p(q as string, 0.09, 0.2, 0.07, x as number, 0.64, k * 0.28).p('#17181c', 0.035, 0.42, 0.035, (x as number) + 0.055, 0.26, k * 0.265));
    }
  });
}
/** Cobertura em esqueleto: a testeira e as vigas contam que há teto, e o pátio continua à vista. */
export function cobertura(c: Caneta, w: number, d: number, y: number, cor: string, faixa: string, viga: string): void {
  c.objeto('cobertura', 'estrutura', () => {
    for (const k of [-1, 1]) {
      c.p(cor, w, 0.44, 0.12, 0, y, k * (d / 2 - 0.06)).p(faixa, w + 0.02, 0.07, 0.14, 0, y + 0.03, k * (d / 2 - 0.06));
      c.p(cor, 0.12, 0.44, d - 0.24, k * (w / 2 - 0.06), y, 0).p(faixa, 0.14, 0.07, d - 0.26, k * (w / 2 - 0.06), y + 0.03, 0);
    }
    c.p(viga, w - 0.24, 0.12, 0.16, 0, y + 0.1, 0);
    for (const x of [-0.2, 0.2]) c.p('#fff6d8', 0.9, 0.05, 0.3, x * w, y + 0.05, 0);
  });
}
export function coluna(c: Caneta, cor: string, faixa: string, h: number): void {
  c.objeto('coluna', 'estrutura', () => { c.s(cor, 0.3, h, 0.3, 0, 0, 0).p(faixa, 0.33, 0.5, 0.33, 0, 0.16, 0).p('#2b2f38', 0.34, 0.09, 0.34, 0, 0.28, 0).p('#2b2f38', 0.34, 0.09, 0.34, 0, 0.46, 0); });
}
export function calibrador(c: Caneta): void {
  c.objeto('calibrador', 'mobiliario', () => { c.s('#d8352a', 0.4, 1.1, 0.34, 0, 0, 0).p('#fff3d0', 0.3, 0.3, 0.02, 0, 0.72, 0.18).p('#1f2a33', 0.22, 0.1, 0.01, 0, 0.86, 0.195).roda('#23262c', 0.17, 0.06, 0, 0.42, 0.2, 'z').roda('#d8352a', 0.07, 0.08, 0, 0.42, 0.2, 'z', 2).p('#2b2f38', 0.44, 0.06, 0.38, 0, 1.1, 0); });
  c.ponto(0, 0.6, 'calibrar', 'Calibrar pneu', 180);
}
export function cone(c: Caneta): void { c.objeto('cone', 'detalhe', () => c.s('#ef6a2a', 0.32, 0.04, 0.32, 0, 0.03, 0).p('#ef6a2a', 0.2, 0.16, 0.2, 0, 0.07, 0).p('#fff6ea', 0.15, 0.1, 0.15, 0, 0.23, 0).p('#ef6a2a', 0.1, 0.16, 0.1, 0, 0.33, 0)); }
/** Lavagem: escova rolo de pé. */
export function escova(c: Caneta, a: string, b: string): void { c.objeto('escova-de-lavagem', 'mobiliario', () => { c.s('#2b2f38', 0.5, 0.08, 0.5, 0, 0, 0); for (let i = 0; i < 6; i++) c.disco(i % 2 ? a : b, 0.3, 0.27, 0, 0.08 + i * 0.27, 0, 3); c.p('#c3cad0', 0.12, 0.2, 0.12, 0, 1.7, 0); }); }
