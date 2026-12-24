import type { Caneta } from '../base/caneta.ts';

const PRETO = '#23262c', ACO = '#c3cad0';
/** Cachorro em pé, de frente para +Z, com 55 cm de altura. */
export function cachorro(c: Caneta, cor: string, orelha: string, coleira: string, y = 0): void {
  c.objeto('cachorro', 'detalhe', () => c.em(0, 0, 0, () => {
    for (const x of [-1, 1]) for (const z of [-0.15, 0.13]) c.p(orelha, 0.075, 0.05, 0.09, x * 0.075, 0, z + 0.006).p(cor, 0.068, 0.12, 0.075, x * 0.075, 0.05, z);
    c.p(cor, 0.24, 0.2, 0.46, 0, 0.16, -0.01).p(orelha, 0.25, 0.09, 0.16, 0, 0.28, -0.08).p(coleira, 0.27, 0.05, 0.12, 0, 0.32, 0.17).p(cor, 0.29, 0.24, 0.24, 0, 0.36, 0.25);
    c.p('#fff3dc', 0.15, 0.11, 0.1, 0, 0.37, 0.41).p(PRETO, 0.07, 0.05, 0.03, 0, 0.44, 0.465).p(cor, 0.055, 0.17, 0.055, 0, 0.32, -0.25);
    for (const k of [-1, 1]) c.p(orelha, 0.06, 0.2, 0.13, k * 0.17, 0.41, 0.24).p(PRETO, 0.04, 0.05, 0.02, k * 0.085, 0.5, 0.375);
  }, y));
}
/** Gato sentado com o rabo em pé. */
export function gato(c: Caneta, cor: string, listra: string, y = 0): void {
  c.objeto('gato', 'detalhe', () => c.em(0, 0, 0, () => {
    c.p(cor, 0.2, 0.22, 0.26, 0, 0, 0).p(listra, 0.21, 0.05, 0.1, 0, 0.13, -0.05).p('#fffdf4', 0.12, 0.14, 0.02, 0, 0.02, 0.135).p(cor, 0.24, 0.19, 0.2, 0, 0.22, 0.07).p(cor, 0.05, 0.3, 0.05, 0.07, 0.02, -0.16).p(listra, 0.06, 0.07, 0.06, 0.07, 0.32, -0.16);
    for (const k of [-1, 1]) c.p(listra, 0.07, 0.08, 0.05, k * 0.08, 0.41, 0.05).p('#2f9d50', 0.035, 0.045, 0.02, k * 0.06, 0.3, 0.175).p(cor, 0.07, 0.05, 0.1, k * 0.06, 0, 0.17);
    c.p('#ff8aa0', 0.03, 0.02, 0.02, 0, 0.27, 0.176);
  }, y));
}
/** Parede de aquários acesos em dois andares, com peixe, areia e planta. */
export function aquarios(c: Caneta, n: number, cor: string): void {
  const l = 0.86, w = n * l + 0.1, PEIXES = ['#ff7a2e', '#ffd23f', '#e8408a', '#7a4fd0', '#f4f1e6', '#d8352a'];
  c.objeto('aquarios', 'mobiliario', () => {
    c.s(cor, w, 0.4, 0.52, 0, 0.06, 0).p(PRETO, w - 0.08, 0.06, 0.44, 0, 0, 0).s(cor, w, 1.18, 0.06, 0, 0.46, -0.23).p(cor, w, 0.07, 0.52, 0, 1.6, 0);
    for (let i = 0; i <= n; i++) c.p(cor, 0.07, 1.14, 0.5, -w / 2 + 0.05 + i * l + (i === 0 ? -0.014 : i === n ? 0.014 : 0), 0.46, 0);
    for (let j = 0; j < 2; j++) {
      const y = 0.46 + j * 0.57; if (j) c.p(cor, w - 0.02, 0.07, 0.49, 0, y - 0.03, 0);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.05 + (i + 0.5) * l, a = PEIXES[(i * 2 + j) % 6], b = PEIXES[(i + j * 3 + 1) % 6];
        c.p(['#2f9fd0', '#2fb8b0', '#3f7fe0'][(i + j) % 3], 0.78, 0.44, 0.02, x, y + 0.045, -0.18).p('#f2dc9a', 0.78, 0.06, 0.38, x, y + 0.045, 0.03).p('#46ad5c', 0.06, 0.24, 0.06, x + 0.28, y + 0.1, -0.05).p('#2f8f4e', 0.05, 0.16, 0.05, x + 0.2, y + 0.1, 0.06);
        c.p(a, 0.17, 0.1, 0.05, x - 0.18, y + 0.2, 0.08).p(a, 0.05, 0.14, 0.04, x - 0.285, y + 0.18, 0.08).p(PRETO, 0.022, 0.022, 0.056, x - 0.13, y + 0.25, 0.08);
        c.p(b, 0.12, 0.08, 0.045, x + 0.06, y + 0.32, 0.02).p(b, 0.045, 0.11, 0.035, x + 0.14, y + 0.305, 0.02).vidro(0.78, 0.38, 0.015, x, y + 0.05, 0.235);
      }
    }
  });
}
/** Gaiola em pé com um passarinho. */
export function gaiola(c: Caneta, cor: string, ave: string): void {
  c.objeto('gaiola-de-passarinho', 'mobiliario', () => {
    c.disco(PRETO, 0.2, 0.05, 0, 0, 0).s(cor, 0.06, 0.8, 0.06, 0, 0.05, 0).p(cor, 0.5, 0.06, 0.5, 0, 0.85, 0).p(cor, 0.5, 0.05, 0.5, 0, 1.36, 0).p(cor, 0.3, 0.06, 0.3, 0, 1.41, 0).p(cor, 0.06, 0.08, 0.06, 0, 1.47, 0);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const p = -0.225 + i * 0.15; c.p(cor, 0.018, 0.45, 0.018, p, 0.91, k * 0.225); if (i === 1 || i === 2) c.p(cor, 0.018, 0.45, 0.018, k * 0.225, 0.91, p); }
    c.p('#a9683a', 0.44, 0.025, 0.025, 0, 1.0, 0).p(ave, 0.11, 0.13, 0.16, 0, 1.025, 0).p(ave, 0.1, 0.09, 0.09, 0, 1.15, 0.04).p('#ff9a2e', 0.035, 0.03, 0.04, 0, 1.17, 0.1).p('#fffdf4', 0.05, 0.03, 0.13, 0, 1.06, -0.13);
  });
}
/** Casinha com telhado em degraus e osso na porta. */
export function casinha(c: Caneta, parede: string, telhado: string): void {
  c.objeto('casinha-de-cachorro', 'mobiliario', () => {
    c.s(parede, 0.8, 0.49, 0.8, 0, 0.05, 0).p('#6b3a22', 0.84, 0.052, 0.84, 0, 0, 0).p('#2a1712', 0.36, 0.33, 0.02, 0, 0.06, 0.405).p('#2a1712', 0.24, 0.07, 0.02, 0, 0.39, 0.405);
    ([[1.0, 0.54], [0.78, 0.64], [0.54, 0.74], [0.28, 0.84]] as const).forEach(([w, y], i) => c.p(telhado, w, 0.1, 0.96 - i * 0.012, 0, y, 0));
    c.p('#fffdf4', 0.18, 0.05, 0.02, 0, 0.66, 0.48).p('#fffdf4', 0.05, 0.09, 0.02, -0.1, 0.64, 0.48).p('#fffdf4', 0.05, 0.09, 0.02, 0.1, 0.64, 0.48);
  });
}
/** Sacos de ração em pé, com pata no rótulo. */
export function racao(c: Caneta, n: number, cores: readonly string[]): void {
  c.objeto('sacos-de-racao', 'mobiliario', () => { for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.5, z = (i % 2) * 0.03, q = cores[i % cores.length], h = 0.62 + (i % 3) * 0.06; c.s(q, 0.44, h, 0.26, x, 0, z).p('#fff3dc', 0.45, 0.06, 0.2, x, h, z).p('#fff3dc', 0.28, 0.28, 0.02, x, 0.16, z + 0.135);
    c.p(PRETO, 0.11, 0.08, 0.015, x, 0.2, z + 0.15); for (const k of [-1, 0, 1]) c.p(PRETO, 0.04, 0.045, 0.015, x + k * 0.06, 0.31 + (k ? 0 : 0.025), z + 0.15);
  } });
}
/** Cercado de filhotes com grama e potes. O portão fica aberto na frente. */
export function cercadinho(c: Caneta, w: number, d: number, cor: string): void {
  c.objeto('cercadinho', 'mobiliario', () => {
    c.p('#7ccf6a', w - 0.08, 0.012, d - 0.08, 0, 0.04, 0); const vao = 1.0, l = (w - vao) / 2;
    const lado = (x: number, z: number, k: number, giro: number) => c.em(x, z, giro, () => { c.s(cor, k, 0.06, 0.06, 0, 0.44, 0).p(cor, k, 0.05, 0.045, 0, 0.12, 0); const n = Math.max(2, Math.round(k / 0.24)); for (let i = 0; i < n; i++) c.p('#fffdf4', 0.07, 0.42, 0.03, -k / 2 + (i + 0.5) * (k / n), 0.05, 0); });
    lado(0, -d / 2, w - 0.12, 0); for (const k of [-1, 1]) { lado(k * w / 2, 0, d - 0.12, 1); lado(k * (vao / 2 + l / 2), d / 2, l - 0.12, 0); for (const z of [-1, 1]) c.p(cor, 0.1, 0.6, 0.1, k * w / 2, 0, z * d / 2); c.p(cor, 0.1, 0.6, 0.1, k * vao / 2, 0, d / 2); }
  });
}
export const pote = (c: Caneta, cor: string, dentro: string, x: number, z: number, y = 0.052) => c.disco(cor, 0.13, 0.07, x, y, z).p(dentro, 0.17, 0.012, 0.17, x, y + 0.07, z);
/** Mesa de tosa com braço e guia. O cliente vai em cima. */
export function mesaDeTosa(c: Caneta, cor: string, emCima?: () => void): void {
  c.objeto('mesa-de-tosa', 'mobiliario', () => {
    c.s(cor, 1.0, 0.07, 0.6, 0, 0.68, 0).p(PRETO, 0.94, 0.012, 0.54, 0, 0.75, 0).p(ACO, 0.1, 0.6, 0.1, 0, 0.08, 0).p(ACO, 0.8, 0.08, 0.5, 0, 0, 0).p(ACO, 0.04, 0.75, 0.04, -0.46, 0.75, -0.24).p(ACO, 0.36, 0.04, 0.04, -0.28, 1.48, -0.24).p('#d8352a', 0.02, 0.36, 0.02, -0.12, 1.12, -0.24);
    if (emCima) c.em(0.08, 0, 1, emCima, 0.762);
  });
}
/** Banheira de banho com água, espuma e chuveirinho. */
export function banheiraDePet(c: Caneta, cor: string, dentro?: () => void): void {
  c.objeto('banheira-de-pet', 'mobiliario', () => {
    c.s(cor, 1.3, 0.62, 0.74, 0, 0.06, 0).p(PRETO, 1.2, 0.06, 0.64, 0, 0, 0).p('#ffffff', 1.36, 0.07, 0.8, 0, 0.68, 0).p('#8fd8f0', 1.16, 0.01, 0.6, 0, 0.75, 0).p('#ffffff', 1.36, 0.6, 0.06, 0, 0.75, -0.37).p(cor, 1.2, 0.2, 0.02, 0, 1.05, -0.335);
    c.p(ACO, 0.05, 0.5, 0.05, 0.5, 0.75, -0.3).p(ACO, 0.05, 0.05, 0.22, 0.5, 1.25, -0.22).p(ACO, 0.14, 0.05, 0.12, 0.5, 1.21, -0.1);
    for (const [x, z, r] of [[-0.42, 0.14, 0.2], [-0.26, 0.2, 0.14], [0.3, 0.17, 0.18], [0.46, 0.05, 0.13], [-0.48, -0.12, 0.15]]) c.p('#f4fcff', r, r * 0.6, r, x, 0.76, z); if (dentro) c.em(0, 0, 0, dentro, 0.6);
  });
}
/** Arranhador de três andares com corda e toca. */
export function arranhador(c: Caneta, cor: string): void {
  c.objeto('arranhador', 'mobiliario', () => {
    c.s(cor, 0.8, 0.08, 0.6, 0, 0, 0); for (const [x, z, h] of [[-0.24, -0.1, 0.9], [0.24, 0.1, 0.52]]) { c.p('#d9b98a', 0.11, h, 0.11, x, 0.08, z); for (let y = 0.16; y < h; y += 0.16) c.p('#b98f58', 0.12, 0.04, 0.12, x, y, z); }
    c.p(cor, 0.44, 0.06, 0.44, 0.2, 0.6, 0.04).p(cor, 0.48, 0.06, 0.46, -0.2, 0.98, -0.06).p('#fffdf4', 0.36, 0.02, 0.34, 0.2, 0.66, 0.04).p('#fffdf4', 0.4, 0.02, 0.36, -0.2, 1.04, -0.06).p('#e8415a', 0.09, 0.09, 0.09, 0.36, 0.42, 0.22).p('#fffdf4', 0.012, 0.1, 0.012, 0.36, 0.51, 0.22);
  });
}
