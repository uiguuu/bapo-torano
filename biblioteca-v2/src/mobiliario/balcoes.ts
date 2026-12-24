import type { Caneta } from '../base/caneta.ts';

export interface Balcao { corpo: string; tampo: string; painel: string; pe?: string; prof?: number; alto?: number; nome?: string }
export const ALTURA_BALCAO = 0.94;

/** Balcão reto com almofadas na frente. O cliente fica do lado +Z. */
export function balcao(c: Caneta, w: number, o: Balcao, emCima?: () => void): void {
  const h = o.alto ?? ALTURA_BALCAO, d = o.prof ?? 0.6;
  c.objeto(o.nome ?? 'balcao', 'mobiliario', () => {
    c.s(o.corpo, w, h - 0.14, d, 0, 0.08, 0).p(o.pe ?? '#3a2a24', w - 0.06, 0.08, d - 0.1, 0, 0, 0).p(o.tampo, w + 0.06, 0.06, d + 0.1, 0, h - 0.06, 0);
    const n = Math.max(1, Math.round(w / 0.8)), l = w / n;
    for (let i = 0; i < n; i++) c.p(o.painel, l - 0.14, h - 0.36, 0.02, -w / 2 + (i + 0.5) * l, 0.19, d / 2 + 0.01);
    if (emCima) c.em(0, 0, 0, emCima, h);
  });
}
/** Balcão refrigerado aberto em dois degraus. O vidro baixo da frente não esconde a comida. */
export function vitrineBaixa(c: Caneta, w: number, cor: string, friso: string, comida: (nivel: number, y: number, z: number) => void): void {
  c.objeto('vitrine-balcao', 'mobiliario', () => {
    c.s(cor, w, 0.44, 0.7, 0, 0.08, 0).p('#2f3640', w - 0.06, 0.08, 0.6, 0, 0, 0).p(friso, w + 0.02, 0.05, 0.72, 0, 0.52, 0);
    c.p('#f4f7f7', w - 0.08, 0.02, 0.34, 0, 0.57, 0.15).p('#dfe8ea', w - 0.08, 0.27, 0.3, 0, 0.57, -0.17).p('#f4f7f7', w - 0.08, 0.02, 0.3, 0, 0.84, -0.17);
    comida(0, 0.59, 0.15); comida(1, 0.86, -0.17);
    c.p(friso, w, 0.05, 0.06, 0, 1.12, -0.32).p(cor, w - 0.1, 0.55, 0.04, 0, 0.57, -0.33);
    for (const k of [-1, 1]) c.p(friso, 0.04, 0.4, 0.68, k * (w / 2 - 0.02), 0.57, 0);
    c.vidro(w - 0.08, 0.22, 0.02, 0, 0.57, 0.335);
  });
}
export const registradora = (c: Caneta, x: number, z: number, y = 0, cor = '#3b4252') => c.p(cor, 0.36, 0.1, 0.34, x, y, z).p('#2a2f3a', 0.3, 0.2, 0.05, x, y + 0.1, z - 0.1).p('#9fe3c0', 0.24, 0.12, 0.01, x, y + 0.14, z - 0.07).p('#eef0ea', 0.26, 0.015, 0.14, x, y + 0.1, z + 0.06);
/** Monitor visto de quem atende: a tela dá para -Z. */
export const computador = (c: Caneta, x: number, z: number, y = 0) => c.p('#2b2f38', 0.18, 0.02, 0.14, x, y, z).p('#2b2f38', 0.04, 0.12, 0.04, x, y + 0.02, z).p('#2b2f38', 0.42, 0.28, 0.035, x, y + 0.12, z).p('#7fd0e6', 0.37, 0.23, 0.01, x, y + 0.145, z - 0.022).p('#dfe3e6', 0.34, 0.02, 0.12, x, y, z - 0.2);
export const maquininha = (c: Caneta, x: number, z: number, y = 0, cor = '#f2c230') => c.p(cor, 0.09, 0.04, 0.17, x, y, z).p('#1d2a33', 0.065, 0.005, 0.06, x, y + 0.04, z - 0.04);

/** Fileira de produtos: larguras iguais, alturas e cores variadas. */
export function fileira(c: Caneta, cores: readonly string[], n: number, w: number, x: number, y: number, z: number, alto: number, fundo: number, vao = 0.03): void {
  const l = w / n;
  for (let i = 0; i < n; i++) c.p(c.escolher(cores), l - vao, alto * (0.72 + c.sorte() * 0.28), fundo, x - w / 2 + (i + 0.5) * l, y, z);
}
/** Expositor de bebidas em pé. O interior é aberto para a cor dos produtos aparecer. */
export function geladeira(c: Caneta, cor: string, faixa: string, portas: number, bebidas: readonly string[]): void {
  const w = 0.72 * portas + 0.12;
  c.objeto('geladeira', 'mobiliario', () => {
    c.s(cor, w, 1.86, 0.56, 0, 0.04, -0.03).p('#23282f', w - 0.06, 0.04, 0.5, 0, 0, -0.03).p('#17303a', w - 0.12, 1.36, 0.02, 0, 0.26, 0.255);
    for (let n = 0; n < 4; n++) {
      const y = 0.3 + n * 0.33;
      c.p('#cfdde0', w - 0.12, 0.02, 0.08, 0, y - 0.02, 0.29);
      for (let p = 0; p < portas; p++) fileira(c, bebidas, 5, 0.62, -w / 2 + 0.06 + (p + 0.5) * 0.72, y, 0.29, 0.25, 0.07);
    }
    for (let p = 0; p <= portas; p++) c.p(cor, 0.05, 1.4, 0.1, -w / 2 + 0.06 + p * 0.72 + (p === 0 ? -0.025 : p === portas ? 0.025 : 0), 0.24, 0.3);
    for (let p = 0; p < portas; p++) c.p('#eef3f3', 0.025, 0.4, 0.03, -w / 2 + 0.06 + (p + 1) * 0.72 - 0.06, 0.75, 0.355);
    c.p(faixa, w - 0.08, 0.17, 0.02, 0, 1.69, 0.26).p(cor, w - 0.4, 0.04, 0.02, 0, 1.755, 0.275);
  });
}
/** Freezer horizontal de sorvete. */
export function freezer(c: Caneta, w: number, cor: string, faixa: string, sorvetes: readonly string[]): void {
  c.objeto('freezer', 'mobiliario', () => {
    c.s(cor, w, 0.74, 0.7, 0, 0.06, 0).p('#2b333b', w - 0.1, 0.06, 0.6, 0, 0, 0).p(faixa, w - 0.1, 0.3, 0.02, 0, 0.3, 0.355).p('#eaf3f5', w + 0.04, 0.05, 0.74, 0, 0.8, 0).p('#20434f', w - 0.12, 0.01, 0.56, 0, 0.85, 0);
    for (const z of [-0.14, 0.14]) fileira(c, sorvetes, Math.round(w / 0.22), w - 0.18, 0, 0.86, z, 0.05, 0.22);
    c.p('#eaf3f5', 0.05, 0.06, 0.6, 0, 0.86, 0);
  });
}
/** Gôndola de duas faces ao longo de X. */
export function gondola(c: Caneta, w: number, cor: string, produtos: readonly string[], alto = 1.2): void {
  c.objeto('gondola', 'mobiliario', () => {
    const niveis = Math.round((alto - 0.12) / 0.36), n = Math.round(w / 0.52);
    c.s(cor, w, 0.12, 0.8, 0, 0, 0).p('#e9e4d8', w - 0.06, alto - 0.12, 0.06, 0, 0.12, 0);
    for (const k of [-1, 1]) c.p(cor, 0.05, alto, 0.5, k * (w / 2 - 0.025), 0.02, 0);
    for (let y = 0; y < niveis; y++) for (const k of [-1, 1]) {
      const h = 0.12 + y * 0.36, fundo = 0.32 - y * 0.05;
      if (y) c.p('#f4f1e8', w - 0.1, 0.025, fundo, 0, h, k * (0.03 + fundo / 2));
      if (y) c.p(cor, w - 0.1, 0.045, 0.015, 0, h - 0.01, k * (0.03 + fundo + 0.007));
      fileira(c, produtos, n, w - 0.14, 0, h + (y ? 0.025 : 0), k * (0.04 + (fundo - 0.04) / 2), 0.27, fundo - 0.06);
    }
    c.p(cor, w, 0.04, 0.2, 0, alto, 0);
  });
}
/** Estante encostada na parede, de frente para +Z. */
export function estante(c: Caneta, w: number, alto: number, cor: string, fundo: string, niveis: number, encher: (y: number, nivel: number) => void, prof = 0.36): void {
  c.objeto('estante', 'mobiliario', () => {
    c.s(fundo, w - 0.08, alto - 0.04, 0.05, 0, 0.02, -prof / 2 + 0.035).s(cor, w, 0.1, prof, 0, 0, 0).p(cor, w, 0.05, prof, 0, alto - 0.05, 0);
    for (const k of [-1, 1]) c.p(cor, 0.05, alto - 0.05, prof, k * (w / 2 - 0.025), 0, 0);
    const passo = (alto - 0.15) / niveis;
    for (let i = 0; i < niveis; i++) { const y = 0.1 + i * passo; if (i) c.p(cor, w - 0.1, 0.04, prof - 0.03, 0, y, 0.01); encher(y + (i ? 0.04 : 0), i); }
  });
}
/** Prateleira de parede alta, com o que vai em cima. */
export function prateleira(c: Caneta, w: number, cor: string, y: number, encher?: () => void): void {
  c.objeto('prateleira', 'mobiliario', () => c.naParede('fundo', () => {
    c.p(cor, w, 0.05, 0.26, 0, y, 0);
    for (const k of [-1, 1]) c.p(cor, 0.05, 0.14, 0.2, k * (w / 2 - 0.2), y - 0.14, -0.02);
    if (encher) c.em(0, 0, 0, encher, y + 0.05);
  }));
}
/** Cesto de vime com mercadoria empilhada. */
export function cesto(c: Caneta, cor: string, itens: readonly string[], alto = 0.6): void {
  c.objeto('cesto', 'mobiliario', () => {
    c.s(cor, 0.62, 0.25, 0.5, 0, alto - 0.26, 0).p('#8a5a30', 0.66, 0.05, 0.54, 0, alto - 0.05, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) c.p('#7a4a26', 0.05, alto - 0.26, 0.05, x * 0.25, 0, z * 0.19);
    for (let i = 0; i < 4; i++) c.p(itens[i % itens.length], 0.12, 0.1 + (i % 2) * 0.05, 0.44, -0.225 + i * 0.15, alto, 0);
  });
}
export function caixote(c: Caneta, cor: string, itens: readonly string[], w = 0.6, d = 0.42): void {
  c.objeto('caixote', 'mobiliario', () => {
    c.s(cor, w, 0.22, d, 0, 0, 0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) c.p(itens[(i + j) % itens.length], w / 4 - 0.035, 0.05 + ((i * 3 + j) % 3) * 0.018, d / 2 - 0.05, -w / 2 + 0.02 + (i + 0.5) * (w - 0.04) / 4, 0.22, (j - 0.5) * (d / 2 - 0.01));
  });
}
