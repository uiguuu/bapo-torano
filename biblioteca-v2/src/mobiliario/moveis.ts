import type { Caneta } from '../base/caneta.ts';
import { escrever } from '../estrutura/letras.ts';
import { cadeira } from './mesas.ts';

const ESCURO = '#2a1712';
/** Luminária de pé com cúpula. */
export function luminariaDePe(c: Caneta, cupula: string, pe = '#3a3d45', alto = 1.5): void { c.objeto('luminaria-de-pe', 'mobiliario', () => c.disco(pe, 0.17, 0.05, 0, 0, 0).s(pe, 0.05, alto - 0.2, 0.05, 0, 0.05, 0).p(cupula, 0.44, 0.12, 0.44, 0, alto - 0.2, 0).p(cupula, 0.34, 0.12, 0.34, 0, alto - 0.08, 0).p('#fff3c4', 0.22, 0.03, 0.22, 0, alto + 0.04, 0)); }
/** Preço num pezinho, para a frente de cada ambiente. */
export function etiqueta(c: Caneta, preco: string, cor = '#d8352a'): void { c.objeto('etiqueta-de-preco', 'detalhe', () => { c.p('#8d949a', 0.26, 0.05, 0.2, 0, 0, 0).p('#8d949a', 0.04, 0.35, 0.04, 0, 0.05, 0).p('#fffdf4', 0.56, 0.3, 0.05, 0, 0.4, 0).p(cor, 0.572, 0.07, 0.062, 0, 0.67, 0); escrever(c, preco, cor, 0.16, 0, 0.46, 0.03, 0.015); }); }
/** Mesa de jantar com cadeiras dos dois lados. */
export function mesaDeJantar(c: Caneta, w: number, madeira: string, caminho: string, estofado: string, emCima?: () => void): void {
  c.objeto('mesa-de-jantar', 'mobiliario', () => { c.s(madeira, w, 0.07, 0.95, 0, 0.67, 0).p(caminho, w * 0.86, 0.01, 0.32, 0, 0.74, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) c.p(madeira, 0.08, 0.67, 0.08, x * (w / 2 - 0.1), 0, z * 0.38); if (emCima) c.em(0, 0, 0, emCima, 0.752); });
  const n = Math.floor(w / 0.75); for (const k of [0, 2]) c.em(0, 0, k, () => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.75; c.em(x, -0.7, 0, () => cadeira(c, estofado)); if (i === 0) c.ponto(x, -1.32, 'sentar', 'Provar a cadeira', 0, [x, 0.45, -0.7]); } });
}
/** Colchões empilhados, cada um com seu debrum. */
export function colchoes(c: Caneta, n: number, w = 1.3): void { c.objeto('colchoes', 'mobiliario', () => { c.s('#a9683a', w + 0.04, 0.1, 1.84, 0, 0, 0); for (let i = 0; i < n; i++) { const y = 0.1 + i * 0.22, a = ['#fffdf6', '#dff1ff', '#fff0dc'][i % 3], b = ['#2f63c9', '#2fb8b0', '#e8743a'][i % 3]; c.s(a, w - (i % 2) * 0.05, 0.2, 1.8 - (i % 2) * 0.04, (i % 2) * 0.02, y, 0).p(b, w + 0.012 - (i % 2) * 0.05, 0.05, 1.812 - (i % 2) * 0.04, (i % 2) * 0.02, y + 0.08, 0); } }); }
/** Tapetes enrolados em pé, dentro de um caixote. */
export function tapetesEnrolados(c: Caneta, cores: readonly string[]): void { c.objeto('tapetes-enrolados', 'mobiliario', () => { const n = cores.length, w = n * 0.3 + 0.1; c.s('#8c4f2b', w, 0.42, 0.5, 0, 0, 0).p('#c98248', w - 0.1, 0.06, 0.52, 0, 0.18, 0); cores.forEach((q, i) => { const x = -w / 2 + 0.2 + i * 0.3, h = 0.8 + (i % 3) * 0.14; c.disco(q, 0.12, h, x, 0.42, (i % 2) * 0.08 - 0.04, 2).p('#fffdf4', 0.12, 0.012, 0.12, x, 0.42 + h, (i % 2) * 0.08 - 0.04).disco('#fffdf4', 0.125, 0.05, x, 0.42 + h * 0.7, (i % 2) * 0.08 - 0.04, 2); }); }); }
/** Berço com móbile. */
export function berco(c: Caneta, cor: string, manta: string): void { c.objeto('berco', 'mobiliario', () => { c.s('#fffdf6', 1.14, 0.12, 0.64, 0, 0.34, 0).p(manta, 0.6, 0.05, 0.66, 0.24, 0.44, 0).p('#ffffff', 0.26, 0.08, 0.4, -0.38, 0.46, 0); for (const z of [-1, 1]) { c.p(cor, 1.2, 0.06, 0.05, 0, 0.84, z * 0.36).p(cor, 1.2, 0.05, 0.05, 0, 0.27, z * 0.36); for (let i = 0; i < 7; i++) c.p(cor, 0.035, 0.52, 0.03, -0.48 + i * 0.16, 0.32, z * 0.36); } for (const k of [-1, 1]) c.p(cor, 0.06, 0.94, 0.78, k * 0.61, 0, 0); c.p(cor, 0.04, 0.6, 0.04, -0.62, 0.94, 0).p(cor, 0.5, 0.04, 0.04, -0.4, 1.54, 0); ['#ffd23f', '#ff8ac0', '#4fd8ff'].forEach((q, i) => c.p(q, 0.08, 0.08, 0.08, -0.5 + i * 0.16, 1.3 + (i % 2) * 0.08, 0).p('#fffdf4', 0.012, 0.18, 0.012, -0.5 + i * 0.16, 1.37 + (i % 2) * 0.08, 0)); }); }
/** Espelho de corpo inteiro, inclinado no próprio pé. */
export function espelho(c: Caneta, moldura: string): void { c.objeto('espelho', 'mobiliario', () => c.s(moldura, 0.7, 1.55, 0.08, 0, 0.06, 0).p('#bfe3ea', 0.56, 1.38, 0.02, 0, 0.14, 0.045).p('#eefaff', 0.08, 0.9, 0.012, -0.14, 0.4, 0.058).p('#eefaff', 0.04, 0.6, 0.012, -0.02, 0.6, 0.058).p(moldura, 0.8, 0.06, 0.36, 0, 0, 0)); }
/** Beliche de criança com escada. */
export function beliche(c: Caneta, madeira: string, a: string, b: string): void {
  c.objeto('beliche', 'mobiliario', () => { for (const [i, q] of [a, b].entries()) { const y = 0.26 + i * 0.86; c.s(madeira, 0.96, 0.12, 1.9, 0, y, 0).p('#fffdf6', 0.86, 0.12, 1.8, 0, y + 0.12, 0).p(q, 0.88, 0.1, 1.2, 0, y + 0.16, 0.29).p('#ffffff', 0.6, 0.08, 0.3, 0, y + 0.24, -0.68); } for (const x of [-1, 1]) for (const z of [-1, 1]) c.p(madeira, 0.09, 1.62, 0.09, x * 0.46, 0, z * 0.93); c.p(madeira, 0.05, 0.08, 1.8, -0.48, 1.46, 0); for (let i = 0; i < 5; i++) c.p(ESCURO, 0.04, 0.05, 0.36, 0.5, 0.24 + i * 0.24, 0.55); for (const z of [0.37, 0.73]) c.p(ESCURO, 0.05, 1.4, 0.05, 0.505, 0, z); });
  c.ponto(0.95, -0.3, 'olhar', 'Testar o beliche', 270);
}
