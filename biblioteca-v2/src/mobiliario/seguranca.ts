import type { Caneta } from '../base/caneta.ts';
import { escrever } from '../estrutura/letras.ts';
import { carro } from './veiculos.ts';

const FERRO = '#3a434a', ACO = '#c3cad0', PNEU = '#23242a', VERMELHO = '#d8352a', AMARELO = '#ffd23f';
/** Grade de cela ao longo de X. */
export function grade(c: Caneta, w: number, alto = 1.6): void {
  c.objeto('grade', 'estrutura', () => { c.s(FERRO, w, 0.06, 0.08, 0, 0.16, 0).p(FERRO, w, 0.06, 0.08, 0, alto - 0.06, 0).p(FERRO, w, 0.05, 0.07, 0, alto * 0.55, 0); const n = Math.max(1, Math.round(w / 0.22)); for (let i = 0; i <= n; i++) c.p('#5a6570', 0.04, alto - 0.02, 0.04, -w / 2 + 0.03 + (i * (w - 0.06)) / n, 0, 0); });
}
/** Banco de concreto com colchonete e travesseiro fino. */
export function catre(c: Caneta, w: number): void {
  c.objeto('catre', 'mobiliario', () => c.s('#a9b0b2', w, 0.38, 0.66, 0, 0, 0).p('#5d86a8', w - 0.1, 0.08, 0.58, 0, 0.38, 0).p('#e8ecec', 0.32, 0.07, 0.44, -w / 2 + 0.26, 0.46, 0));
}
export function viatura(c: Caneta): void {
  c.objeto('viatura', 'mobiliario', () => { carro(c, { cor: '#f4f6f6', escura: '#1f3d63' }); for (const k of [-1, 1]) { c.p('#1f3d63', 1.5, 0.3, 0.03, -0.2, 0.36, k * 0.765).p(AMARELO, 0.26, 0.09, 0.02, -0.2, 0.47, k * 0.78).p(AMARELO, 0.09, 0.22, 0.024, -0.2, 0.4, k * 0.78); } c.p(FERRO, 0.3, 0.05, 1.1, -0.25, 1.23, 0).p(VERMELHO, 0.24, 0.14, 0.44, -0.25, 1.28, -0.28).p('#2f63c9', 0.24, 0.14, 0.44, -0.25, 1.28, 0.28); });
}
/** Mapa do bairro com ruas, rio e alfinetes. */
export function mapaDoBairro(c: Caneta, w: number, h: number, x: number, y: number, P: number): void {
  c.objeto('mapa-do-bairro', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.2; c.p('#7a4a26', w, h, 0.05, x, y, z + 0.01).p('#cfe3b4', w - 0.1, h - 0.1, 0.02, x, y + 0.05, z + 0.04); for (const k of [-0.3, 0.02, 0.3]) c.p('#fffdf4', 0.05, h - 0.1, 0.008, x + k * w, y + 0.05, z + 0.054); for (const k of [0.3, 0.66]) c.p('#fffdf4', w - 0.1, 0.05, 0.012, x, y + k * h, z + 0.054); c.p('#6fb6d6', w - 0.1, 0.1, 0.016, x, y + 0.12, z + 0.054).p('#f08a2a', 0.2, 0.14, 0.012, x - w * 0.15, y + h * 0.42, z + 0.054).p('#7c4fb0', 0.18, 0.14, 0.012, x + w * 0.16, y + h * 0.76, z + 0.054); for (const [a, b] of [[-0.35, 0.55], [0.1, 0.5], [0.36, 0.8]]) c.p(VERMELHO, 0.06, 0.06, 0.04, x + a * w, y + b * h, z + 0.07); }));
}
/** Cartazes de procurado com silhuetas genéricas. */
export function procurados(c: Caneta, n: number, x: number, y: number, P: number): void {
  c.objeto('cartaz-de-procurado', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.2; for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 0.6, q = ['#e59a6a', '#8fbf7a', '#d88ab0'][i % 3]; c.p('#f1dfae', 0.5, 0.74, 0.03, px, y, z).p('#8c2f22', 0.4, 0.07, 0.012, px, y + 0.62, z + 0.02).p('#cdb684', 0.36, 0.36, 0.012, px, y + 0.2, z + 0.02).p(q, 0.17, 0.17, 0.012, px, y + 0.33, z + 0.031).p(['#2f63c9', '#5b3f2a', '#2b2f38'][i % 3], 0.27, 0.12, 0.012, px, y + 0.205, z + 0.031).p('#2a1712', 0.19, 0.05, 0.012, px, y + 0.48, z + 0.034).p('#2a1712', 0.15, 0.03, 0.01, px, y + 0.42, z + 0.04).p('#8c2f22', 0.3, 0.04, 0.012, px, y + 0.09, z + 0.02); } }));
}
export const luminariaDeMesa = (c: Caneta, x: number, z: number, y = 0) => c.p('#2b2f38', 0.16, 0.03, 0.16, x, y, z).p('#2b2f38', 0.035, 0.34, 0.035, x, y + 0.03, z).p('#2b2f38', 0.035, 0.035, 0.22, x, y + 0.36, z + 0.09).p('#2f8f63', 0.2, 0.1, 0.18, x, y + 0.29, z + 0.22).p('#fff3c4', 0.16, 0.02, 0.14, x, y + 0.27, z + 0.22);
/** Caminhão de bombeiros de frente para +X, 5,6 × 1,9 m. */
export function caminhaoDeBombeiros(c: Caneta): void {
  c.objeto('caminhao-de-bombeiros', 'mobiliario', () => {
    c.s(VERMELHO, 5.5, 0.62, 1.8, 0, 0.36, 0).p('#2b2f38', 5.2, 0.14, 1.6, 0, 0.22, 0).p(VERMELHO, 3.5, 0.66, 1.76, -0.98, 0.98, 0).p(VERMELHO, 1.6, 0.3, 1.76, 1.9, 0.98, 0).p('#a9d6df', 1.5, 0.46, 1.66, 1.9, 1.28, 0).p(VERMELHO, 1.6, 0.09, 1.74, 1.88, 1.74, 0).p('#fffdf4', 5.52, 0.1, 1.82, 0, 0.7, 0).p('#fffdf4', 3.52, 0.05, 1.78, -0.98, 1.6, 0);
    for (const x of [1.18, 1.9, 2.64]) for (const k of [-1, 1]) c.p(VERMELHO, 0.09, 0.46, 0.05, x, 1.28, k * 0.82);
    for (const k of [-1, 1]) {
      for (const [i, x] of [-2.2, -1.35, -0.5].entries()) { c.p(ACO, 0.74, 0.56, 0.02, x, 1.02, k * 0.885); if (i === 1) c.roda('#f2e6c8', 0.22, 0.03, x, 1.3, k * 0.905, 'z', 3).roda('#e9b44c', 0.08, 0.04, x, 1.3, k * 0.905, 'z', 2); else for (let j = 0; j < 4; j++) c.p('#8d949a', 0.66, 0.03, 0.012, x, 1.1 + j * 0.12, k * 0.9); }
      for (const x of [-1.75, 1.75]) c.roda(PNEU, 0.38, 0.24, x, 0.38, k * 0.84, 'z', 6).roda('#d5dbdf', 0.2, 0.02, x, 0.38, k * 0.97, 'z', 4);
      c.p('#fff3c4', 0.03, 0.16, 0.3, 2.77, 0.76, k * 0.6).p('#ffb02e', 0.03, 0.12, 0.16, -2.77, 0.8, k * 0.72);
      c.p('#e4e8ea', 3.9, 0.07, 0.06, -0.8, 1.84, k * 0.22);
    }
    for (let i = 0; i < 11; i++) c.p('#e4e8ea', 0.05, 0.05, 0.4, -2.6 + i * 0.36, 1.85, 0);
    c.p('#2b2f38', 0.34, 0.2, 0.6, -2.1, 1.65, 0).p(ACO, 0.12, 0.2, 1.84, 2.78, 0.3, 0).p('#2b2f38', 0.02, 0.2, 0.7, 2.775, 0.98, 0).p('#d8352a', 0.26, 0.15, 0.5, 1.9, 1.83, -0.5).p('#ffb02e', 0.26, 0.15, 0.5, 1.9, 1.83, 0.5);
  });
}
/** Poste de latão para descer correndo. */
export function posteDeDescida(c: Caneta): void { c.objeto('poste-de-descida', 'mobiliario', () => { c.disco('#8d949a', 0.5, 0.03, 0, 0.04, 0, 4).disco('#c8362a', 0.42, 0.04, 0, 0.04, 0, 4); c.s('#e9b44c', 0.1, 2.5, 0.1, 0, 0.05, 0); c.p('#c9942e', 0.2, 0.06, 0.2, 0, 2.5, 0); }); c.ponto(0, 0.6, 'treinar', 'Descer pelo poste', 180); }
/** Uniformes pendurados: capacete, casaco e botas. */
export function uniformes(c: Caneta, n: number, passo = 0.62): void {
  c.objeto('uniformes-de-bombeiro', 'mobiliario', () => { const w = n * passo; c.s('#7a4a26', w, 0.36, 0.4, 0, 0, 0.02).p('#a9683a', w + 0.04, 0.05, 0.44, 0, 0.36, 0.02).p('#7a4a26', w, 0.08, 0.08, 0, 1.42, -0.1); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * passo; c.p('#d9a035', 0.42, 0.56, 0.16, x, 0.84, -0.02).p('#fff3a0', 0.43, 0.06, 0.17, x, 0.98, -0.02).p('#fff3a0', 0.43, 0.06, 0.17, x, 1.2, -0.02).p('#4a3a2a', 0.03, 0.54, 0.18, x, 0.85, -0.02).p('#d9a035', 0.12, 0.44, 0.14, x - 0.24, 0.94, -0.02).p('#d9a035', 0.12, 0.44, 0.14, x + 0.24, 0.94, -0.02).p(VERMELHO, 0.36, 0.07, 0.34, x, 1.52, 0).p(VERMELHO, 0.25, 0.14, 0.24, x, 1.59, -0.01).p(AMARELO, 0.1, 0.12, 0.03, x, 1.6, 0.12); for (const k of [-1, 1]) c.p('#23262c', 0.11, 0.24, 0.12, x + k * 0.09, 0.41, 0.02).p('#23262c', 0.11, 0.08, 0.12, x + k * 0.09, 0.41, 0.12); } });
}
/** Mangueiras enroladas na parede. */
export function mangueiras(c: Caneta, n: number, x: number, y: number, P: number): void { c.objeto('mangueira-enrolada', 'detalhe', () => c.naParede('fundo', () => { for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 0.86, z = -P / 2 + 0.26; c.roda(VERMELHO, 0.36, 0.08, px, y, z, 'z', 4).roda('#f2e6c8', 0.3, 0.05, px, y, z + 0.03, 'z', 4).roda('#d8c79a', 0.2, 0.03, px, y, z + 0.05, 'z', 3).roda('#e9b44c', 0.09, 0.05, px, y, z + 0.055, 'z', 2).p('#e9b44c', 0.08, 0.24, 0.07, px + 0.24, y - 0.52, z + 0.05); } })); }
export function hidrante(c: Caneta): void { c.objeto('hidrante', 'detalhe', () => { c.disco(VERMELHO, 0.2, 0.08, 0, 0, 0, 3, true).disco(VERMELHO, 0.14, 0.5, 0, 0.08, 0, 3).disco('#a82a20', 0.18, 0.06, 0, 0.56, 0, 3).disco(VERMELHO, 0.12, 0.12, 0, 0.62, 0).p('#e9b44c', 0.07, 0.06, 0.07, 0, 0.74, 0).p('#e9b44c', 0.42, 0.1, 0.1, 0, 0.34, 0).p('#e9b44c', 0.12, 0.12, 0.38, 0, 0.32, 0); }); }
export function sino(c: Caneta, x: number, y: number, P: number): void { c.objeto('sino', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.4; c.p('#7a4a26', 0.12, 0.3, 0.1, x, y + 0.3, z - 0.14).p('#7a4a26', 0.1, 0.08, 0.36, x, y + 0.5, z - 0.02).disco('#e9b44c', 0.1, 0.12, x, y + 0.38, z).disco('#e9b44c', 0.16, 0.18, x, y + 0.2, z).disco('#c9942e', 0.21, 0.05, x, y + 0.15, z).p('#7a4a26', 0.03, 0.5, 0.03, x, y - 0.34, z); })); }
/** Texto em pé numa plaquinha com pezinho, virado para +Z. */
export function plaquinha(c: Caneta, t: string, fundo: string, letra: string, w = 0.8, alto = 0.9): void { c.objeto('plaquinha', 'detalhe', () => { c.p('#8d949a', 0.05, alto - 0.3, 0.05, 0, 0.03, 0).p('#8d949a', 0.3, 0.045, 0.3, 0, 0, 0).p(fundo, w, 0.32, 0.06, 0, alto - 0.3, 0); escrever(c, t, letra, 0.16, 0, alto - 0.22, 0.035, 0.02); }); }
