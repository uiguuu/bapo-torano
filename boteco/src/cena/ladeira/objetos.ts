import * as T from 'three';
import type { Pintor } from '../quarteirao/objetos.ts';

/** Móveis que só existem na ladeira. O resto está em quarteirao/. */

const LONAS = [['#d8432f', '#f5f0e2'], ['#2f9d63', '#f5f0e2'], ['#3f7fd0', '#ffe28a'], ['#e0a02c', '#f5f0e2'], ['#7a3fb0', '#f5e2f0']] as const;
const FRUTAS = [['#d8432f', '#f08a2a'], ['#8fbf4a', '#ffd45e'], ['#e0a02c', '#c67c33'], ['#7a3fb0', '#e6a5b8']] as const;

export const DA_LADEIRA: Record<string, Pintor> = {
  /** Barraca de feira: tabuleiro cheio na frente e toldo listrado alto e curto, para não esconder quem vende. */
  barraca: (m, x, z, w, d, h) => {
    const k = Math.abs(Math.round(x * 3 + z)) % LONAS.length, [a, b] = LONAS[k], frutas = FRUTAS[k % FRUTAS.length];
    m.caixa('#8c5a34', w, 0.08, d, x, h - 0.2, z).caixa(a, w + 0.02, 0.34, d + 0.02, x, h - 0.4, z);
    for (const i of [-1, 1]) for (const j of [-1, 1]) m.caixa('#7a4a2a', 0.07, h + 0.1, 0.07, x + i * w * 0.46, (h - 0.6) / 2, z + j * d * 0.42);
    for (let i = 0; i < 4; i++) { const cx = x + (i - 1.5) * w * 0.235; m.caixa('#b98550', w * 0.21, 0.12, d * 0.8, cx, h - 0.1, z); for (let j = 0; j < 6; j++) m.por(new T.IcosahedronGeometry(0.085, 0), frutas[(i + j) % 2], cx + ((j % 2) - 0.5) * 0.2, h, z + ((j >> 1) - 1) * 0.22); }
    for (const i of [-1, 1]) m.tubo('#6a6f78', 0.03, 0.03, 2.2, x + i * w * 0.48, 1.1, z + d * 0.02, 0, 0, 0, 6);
    for (let i = 0; i < 8; i++) m.caixa(i % 2 ? b : a, w / 8 + 0.005, 0.04, 0.6, x + (i - 3.5) * (w / 8), 2.24, z + d * 0.06, 0.3);
  },
  bancada: (m, x, z, w, d, h) => {
    m.caixa('#6b4a30', w, 0.08, d, x, h, z).caixa('#4d5a66', w * 0.96, h * 0.8, d * 0.86, x, h * 0.42, z); const aoLongo = w > d, c = aoLongo ? w : d;
    for (let i = 0; i < 6; i++) { const u = ((i + 0.5) / 6 - 0.5) * c * 0.9; m.caixa(['#d8432f', '#d8dde2', '#e0a02c', '#3f7fd0', '#26262c', '#d8dde2'][i], 0.16 + (i % 3) * 0.05, 0.12 + (i % 2) * 0.1, 0.16, x + (aoLongo ? u : 0), h + 0.1, z + (aoLongo ? 0 : u)); }
  },
  pneus: (m, x, z, w, _d, h) => { const n = Math.max(2, Math.round(h / 0.24)); for (let i = 0; i < n; i++) m.tubo(i % 2 ? '#2f2f36' : '#26262c', w * 0.46, w * 0.46, 0.22, x + (i % 2) * 0.05, 0.12 + i * 0.24, z, 0, 0, 0, 14); m.tubo('#15151a', w * 0.24, w * 0.24, 0.02, x, n * 0.24 + 0.01, z, 0, 0, 0, 12); },
};
