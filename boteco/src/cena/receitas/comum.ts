import * as T from 'three';
import type { Cores } from '../../sim/receitas/tipos.ts';
import type { Molde } from '../malha.ts';

/** Desenha uma peça com o meio na origem e a frente para +z, dentro do retângulo que a simulação usa. k varia detalhes entre peças iguais. */
export type Desenho = (m: Molde, w: number, d: number, h: number, c: Cores, k: number) => void;

export const VIVAS = ['#d8432f', '#f3b92f', '#2f9d63', '#3f7fd0', '#f08a2a', '#f5f0e2', '#7a3fb0'], MADEIRA = '#8c5a34', ESCURA = '#5f3a22', INOX = '#c3ccd2', FERRO = '#4a5260', BRANCO = '#f6f3ea', VIDRO = '#bfe6ee', PRETO = '#26262c';

/** Fileira de coisinhas coloridas em cima de uma prateleira. */
export function fila(m: Molde, w: number, d: number, y: number, z: number, k: number, { passo = 0.24, h = 0.24, cores = VIVAS as readonly string[], x = 0 } = {}): void {
  const n = Math.max(1, Math.floor(w / passo)); for (let i = 0; i < n; i++) { const a = h * (0.72 + ((i * 3 + k) % 4) * 0.11); m.caixa(cores[(i * 5 + k) % cores.length], (w / n) * 0.78, a, d, x + ((i + 0.5) / n - 0.5) * w, y + a / 2, z); }
}
/** Móvel de prateleiras aberto na frente. */
export function estante(m: Molde, w: number, d: number, h: number, cor: string, k: number, o: { andar?: number; cores?: readonly string[]; topo?: string; coisa?: number } = {}): void {
  const { andar = 0.46, cores, topo = cor, coisa = 0.26 } = o, n = Math.max(1, Math.floor((h - 0.1) / andar)); m.caixa(cor, w, h, 0.06, 0, h / 2, -d / 2 + 0.03); for (const s of [-1, 1]) m.caixa(cor, 0.06, h, d, s * (w / 2 - 0.03), h / 2, 0); m.caixa(topo, w + 0.04, 0.09, d + 0.04, 0, h - 0.02, 0);
  for (let i = 0; i < n; i++) { const y = 0.1 + i * andar; m.caixa(cor, w - 0.08, 0.05, d - 0.04, 0, y, 0.01); if (y + coisa < h - 0.05) fila(m, w - 0.18, d * 0.55, y + 0.025, d * 0.08, k + i * 3, { h: coisa, cores }); }
}
/** Balcão com rodapé, corpo, faixa e tampo. */
export function balcao(m: Molde, w: number, d: number, h: number, corpo: string, faixa: string, tampo: string): void {
  m.caixa(corpo, w, h - 0.06, d, 0, (h - 0.06) / 2, 0).caixa(faixa, w + 0.02, 0.2, d + 0.02, 0, h * 0.62, 0).caixa(ESCURA, w + 0.01, 0.1, d + 0.01, 0, 0.05, 0).caixa(tampo, w + 0.08, 0.08, d + 0.08, 0, h - 0.02, 0);
  const n = Math.round(w / 0.7); for (let i = 1; i < n; i++) m.caixa(faixa, 0.04, h * 0.44, 0.03, (i / n - 0.5) * w, h * 0.32, d / 2 + 0.005);
}
export const maquina = (m: Molde, x: number, y: number, z: number): void => { m.caixa('#3b4252', 0.36, 0.14, 0.3, x, y + 0.07, z).caixa('#22262e', 0.32, 0.24, 0.05, x, y + 0.26, z - 0.06, -0.25).caixa('#8fd3e4', 0.25, 0.16, 0.02, x, y + 0.265, z - 0.025, -0.25); };
/** Porta de vidro de geladeira, com produtos aparecendo. */
export function porta(m: Molde, x: number, w: number, h: number, z: number, k: number, cores?: readonly string[]): void { m.caixa('#2b4a58', w, h, 0.03, x, h / 2 + 0.22, z).caixa(VIDRO, w * 0.86, h * 0.92, 0.04, x, h / 2 + 0.22, z); for (let y = 0.32; y < h; y += 0.36) fila(m, w * 0.78, 0.05, y, z + 0.03, k + Math.round(y * 9), { passo: 0.15, h: 0.24, cores, x }); }
export const planta = (m: Molde, y: number, r: number): void => { for (let i = 0; i < 6; i++) { const a = i * 1.05; m.por(new T.IcosahedronGeometry(r, 0), i % 2 ? '#2f8f4e' : '#46ad5c', Math.cos(a) * r * 0.8, y + (i % 3) * r * 0.55, Math.sin(a) * r * 0.8); } };
/** Listras de toldo. */
export const listras = (m: Molde, w: number, d: number, y: number, z: number, a: string, b: string, cai = 0.3): void => { const n = Math.max(4, Math.round(w / 0.32)); for (let i = 0; i < n; i++) m.caixa(i % 2 ? a : b, w / n + 0.004, 0.05, d, ((i + 0.5) / n - 0.5) * w, y, z, cai); };
