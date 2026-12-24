import type { Caneta } from '../base/caneta.ts';
import { escrever } from '../estrutura/letras.ts';

const PRETO = '#23262c', ACO = '#c3cad0', VIDRO = '#a9d6df';
export interface Onibus { cor: string; escura: string; faixa: string; destino: string; numero: string }
/** Ônibus de bairro de frente para +X, 5,6 × 2 m, com as portas no lado +Z. */
export function onibus(c: Caneta, o: Onibus): void {
  c.objeto('onibus', 'mobiliario', () => {
    c.s(o.cor, 5.6, 0.85, 1.9, 0, 0.3, 0).p(PRETO, 5.4, 0.14, 1.78, 0, 0.17, 0).p(o.faixa, 5.63, 0.2, 1.93, 0, 0.66, 0).p(o.escura, 5.62, 0.1, 1.92, 0, 0.36, 0).p(VIDRO, 5.5, 0.56, 1.8, 0, 1.15, 0).p(o.cor, 5.6, 0.32, 1.9, 0, 1.71, 0).p('#f7f5ec', 5.2, 0.06, 1.6, 0, 2.03, 0).p('#dfe4e6', 1.3, 0.14, 1.0, -0.9, 2.09, 0).p('#8d949a', 1.0, 0.02, 0.7, -0.9, 2.23, 0);
    for (const x of [-2.74, -1.85, -1.0, -0.15, 0.7, 1.55, 2.74]) c.p(o.cor, x === 2.74 ? 0.1 : 0.12, 0.56, 1.88, x + (Math.abs(x) > 2.7 ? 0 : 0), 1.15, 0);
    for (const x of [-0.6, 2.12]) { c.p(PRETO, 0.84, 1.42, 0.03, x, 0.3, 0.965); for (const k of [-1, 1]) c.p(VIDRO, 0.33, 1.2, 0.02, x + k * 0.2, 0.42, 0.985); }
    for (const x of [-1.75, 1.15]) for (const k of [-1, 1]) c.p(PRETO, 0.86, 0.5, 0.02, x, 0.2, k * 0.963).roda('#2b2d33', 0.33, 0.12, x, 0.33, k * 0.96, 'z', 5).roda('#dfe4e6', 0.18, 0.02, x, 0.33, k * 1.03, 'z', 3);
    for (const k of [-1, 1]) c.p('#fff3c4', 0.03, 0.15, 0.3, 2.825, 0.42, k * 0.66).p('#d8352a', 0.03, 0.2, 0.18, -2.825, 0.42, k * 0.72).p(PRETO, 0.16, 0.26, 0.1, 2.84, 1.35, k * 1.01).p(ACO, 0.1, 0.12, 0.7, k * 2.83, 0.2, 0.2 * k);
    c.p(PRETO, 0.03, 0.24, 1.5, 2.81, 1.75, 0); c.em(0, 0, 1, () => escrever(c, o.destino, '#ffd23f', 0.15, 0, 1.79, 2.83, 0.012)); c.p(PRETO, 1.6, 0.2, 0.02, 0.76, 1.76, 0.955); escrever(c, o.destino, '#ffd23f', 0.13, 0.76, 1.795, 0.968, 0.012); escrever(c, o.numero, '#fffdf4', 0.2, -1.9, 0.9, 0.955, 0.015);
  });
}
/** Catraca de três braços. Passa-se pelo lado +X. */
export function catraca(c: Caneta, cor: string): void { c.objeto('catraca', 'mobiliario', () => { c.s(cor, 0.3, 0.92, 0.7, 0, 0, 0).p(ACO, 0.34, 0.05, 0.74, 0, 0.92, 0).p('#7dff9a', 0.14, 0.012, 0.14, 0, 0.97, 0.2).p(PRETO, 0.12, 0.16, 0.16, 0.2, 0.66, 0).p(ACO, 0.42, 0.045, 0.045, 0.44, 0.74, 0).p(ACO, 0.045, 0.3, 0.045, 0.26, 0.42, 0.1).p(ACO, 0.045, 0.3, 0.045, 0.26, 0.42, -0.1); }); }
/** Longarina de assentos de plástico, com um ponto por lugar pedido. */
export function assentos(c: Caneta, n: number, cor: string, outra: string, ocupados: readonly number[]): void {
  const x0 = -(n - 1) * 0.29; c.objeto('assentos-de-espera', 'mobiliario', () => { c.p(PRETO, n * 0.58, 0.05, 0.08, 0, 0.32, 0); for (const k of [-1, 1]) c.p(PRETO, 0.06, 0.34, 0.06, k * (n * 0.29 - 0.3), 0, 0).p(PRETO, 0.08, 0.04, 0.5, k * (n * 0.29 - 0.3), 0, 0); for (let i = 0; i < n; i++) { const q = i % 2 ? outra : cor, x = x0 + i * 0.58; c.s(q, 0.5, 0.07, 0.46, x, 0.38, 0.02).p(q, 0.5, 0.42, 0.06, x, 0.44, -0.22); } });
  for (const i of ocupados) c.ponto(x0 + i * 0.58, 0.62, 'esperar', 'Esperar o ônibus', 0, [x0 + i * 0.58, 0.45, 0.04]);
}
/** Painel de partidas na parede do fundo: linha, destino e hora. */
export function painelDePartidas(c: Caneta, linhas: readonly (readonly [string, string])[], x: number, y: number, P: number): void {
  c.objeto('painel-de-partidas', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.22, h = linhas.length * 0.28 + 0.2, w = 3.2; c.p('#8d949a', w + 0.1, h + 0.1, 0.06, x, y - 0.05, z).p('#17181c', w, h, 0.04, x, y, z + 0.03); linhas.forEach(([a, b], i) => { const py = y + h - 0.32 - i * 0.28; c.p('#2b2f38', w - 0.12, 0.23, 0.02, x, py - 0.04, z + 0.045); escrever(c, a, '#ffd23f', 0.15, x - 0.55, py, z + 0.057, 0.012); escrever(c, b, '#7dff9a', 0.15, x + 1.05, py, z + 0.057, 0.012); }); }));
}
/** Totem redondo com a letra da plataforma. */
export function totemDePlataforma(c: Caneta, letra: string, cor: string): void { c.objeto('totem-de-plataforma', 'mobiliario', () => { c.disco(PRETO, 0.2, 0.05, 0, 0, 0).s(ACO, 0.08, 1.0, 0.08, 0, 0.05, 0).p(cor, 0.52, 0.52, 0.1, 0, 1.0, 0).p('#fffdf4', 0.4, 0.4, 0.11, 0, 1.06, 0); escrever(c, letra, cor, 0.28, 0, 1.12, 0.06, 0.015); }); }
/** Bagageiro com malas, mochila e caixa amarrada. */
export function guardaVolumes(c: Caneta, n: number, cores: readonly string[]): void { const l = 0.56, w = n * l + 0.08; c.objeto('guarda-volumes', 'mobiliario', () => { c.s('#46505c', w, 1.3, 0.5, 0, 0, 0).p('#2b2f38', w + 0.04, 0.05, 0.54, 0, 1.3, 0); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + 0.04 + (i + 0.5) * l, y = 0.08 + j * 0.61; c.p(cores[(i + j * 2) % cores.length], l - 0.06, 0.54, 0.03, x, y, 0.26).p('#fffdf4', 0.16, 0.1, 0.012, x, y + 0.38, 0.28).p('#17181c', 0.05, 0.08, 0.03, x + 0.17, y + 0.2, 0.285); } }); }
