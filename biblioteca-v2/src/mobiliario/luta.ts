import type { Caneta } from '../base/caneta.ts';

/** Ringue com lona baixa, que se sobe andando. A entrada é um vão no lado direito, perto da frente. */
export function ringue(c: Caneta, w: number, lona: string, borda: string, a: string, b: string): void {
  c.objeto('lona-do-ringue', 'estrutura', () => { c.p(borda, w + 0.5, 0.09, w + 0.5, 0, 0.03, 0).p(lona, w, 0.02, w, 0, 0.12, 0).p(a, 1.7, 0.008, 1.7, 0, 0.14, 0).p(lona, 1.4, 0.012, 1.4, 0, 0.14, 0).p(a, 1.0, 0.016, 0.26, 0, 0.14, 0).p(a, 0.26, 0.02, 1.0, 0, 0.14, 0); for (let i = 0; i < 9; i++) c.p(i % 2 ? '#fffdf4' : a, 0.36, 0.05, 0.02, -w / 2 + 0.3 + (i * (w - 0.6)) / 8, 0.05, w / 2 + 0.26); });
  c.objeto('cordas-do-ringue', 'mobiliario', () => {
    const r = w / 2 - 0.12, vao = 1.5, cores = [a, '#fffdf4', b];
    for (const x of [-1, 1]) for (const z of [-1, 1]) c.s('#3a3d45', 0.16, 1.1, 0.16, x * r, 0.12, z * r).p(x === z ? a : b, 0.24, 0.66, 0.24, x * r, 0.44, z * r);
    c.s('#3a3d45', 0.12, 0.98, 0.12, r, 0.12, r - vao); [0.42, 0.68, 0.94].forEach((y, i) => { const s = i ? 'p' : 's'; for (const k of [-1, 1]) c[s](cores[i], 2 * r - 0.24, 0.045, 0.045, 0, y, k * r); c[s](cores[i], 0.045, 0.045, 2 * r - 0.24, -r, y, 0); c[s](cores[i], 0.045, 0.045, 2 * r - vao - 0.18, r, y, -vao / 2 + 0.03); });
  });
}
/** Arquibancada de degraus. A plateia olha para +Z. */
export function arquibancada(c: Caneta, w: number, niveis: number, cor: string, assento: string, nome = 'Torcer na arquibancada'): void {
  const fundo = 0.62; c.objeto('arquibancada', 'mobiliario', () => { for (let i = 0; i < niveis; i++) { const z = (niveis - 1 - 2 * i) * (fundo / 2), h = 0.4 + i * 0.22; c.s(cor, w, h - 0.06, fundo, 0, 0, z).p(assento, w, 0.06, 0.4, 0, h - 0.06, z + 0.06).p('#fffdf4', w - 0.04, 0.03, 0.02, 0, h - 0.13, z + fundo / 2 + 0.005); } });
  const n = Math.floor(w / 0.95), zf = (niveis * fundo) / 2; for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n, f = i % niveis; c.ponto(x, zf + 0.36, 'assistir', nome, 0, [x, 0.4 + f * 0.22, (niveis - 1 - 2 * f) * (fundo / 2) + 0.06]); }
}
export function gongo(c: Caneta): void { c.objeto('gongo', 'mobiliario', () => { for (const k of [-1, 1]) c.s('#6b3a22', 0.1, 1.2, 0.34, k * 0.44, 0, 0); c.p('#6b3a22', 1.1, 0.1, 0.14, 0, 1.2, 0).roda('#c9942e', 0.33, 0.05, 0, 0.78, 0, 'z', 4).roda('#e9b44c', 0.27, 0.07, 0, 0.78, 0, 'z', 4).roda('#ffd98a', 0.1, 0.1, 0, 0.78, 0, 'z', 2); }); }
/** Cinturão de campeão numa vitrine de acrílico. */
export function cinturao(c: Caneta): void { c.objeto('cinturao-de-campeao', 'mobiliario', () => { c.s('#2a1a2e', 1.0, 0.7, 0.5, 0, 0, 0).p('#e9b44c', 1.06, 0.05, 0.56, 0, 0.7, 0).p('#8c2f3a', 0.84, 0.05, 0.34, 0, 0.75, 0).p('#17181c', 0.8, 0.2, 0.05, 0, 0.84, 0).roda('#ffd45e', 0.17, 0.05, 0, 0.95, 0.035, 'z', 4).p('#d8352a', 0.1, 0.1, 0.02, 0, 0.9, 0.07); for (const k of [-1, 1]) c.p('#ffd45e', 0.15, 0.16, 0.03, k * 0.28, 0.86, 0.03); c.vidro(0.96, 0.4, 0.02, 0, 0.76, 0.24); }); }
/** Tamborete do canto com toalha e balde. */
export function canto(c: Caneta, cor: string): void { c.objeto('canto-do-lutador', 'mobiliario', () => c.s(cor, 0.4, 0.06, 0.4, 0, 0.4, 0).p('#8d949a', 0.28, 0.4, 0.28, 0, 0, 0).p('#fffdf4', 0.24, 0.02, 0.42, 0.04, 0.46, 0).disco('#8fd0e8', 0.13, 0.24, 0.42, 0, 0.08)); }
