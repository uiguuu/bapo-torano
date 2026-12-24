import * as T from 'three';
import type { Pintor } from '../quarteirao/objetos.ts';

/** O que só a vila tem ao ar livre. O resto vem do quarteirão e da ladeira. */
const TINTAS = ['#e88f6a', '#8fc4b0', '#f2c86a', '#9db9e0', '#e6a5b8', '#d9d2c0', '#c98a6a'];
const LONAS = [['#d8432f', '#f5f0e2'], ['#2f9d63', '#f5f0e2'], ['#3f7fd0', '#ffe28a'], ['#e0a02c', '#f5f0e2'], ['#7a3fb0', '#f5e2f0']] as const;
const BANCAS = [['#d8432f', '#f08a2a', '#8fbf4a', '#ffd45e'], ['#8fbf4a', '#4a9d58', '#f5f0e2', '#c67c33'], ['#ffd45e', '#e0a02c', '#f08a2a', '#d8432f'], ['#e07ab0', '#ffffff', '#ffd45e', '#7a3fb0']] as const;
/** Barraca de feira. A lona e o que está à venda mudam de uma para outra. */
const barraca = (k: number): Pintor => (m, x, z, w, d, h) => {
  const [a, b] = LONAS[k % 5], venda = BANCAS[k % 4]; m.caixa('#8c5a34', w, 0.08, d, x, h - 0.2, z).caixa(a, w + 0.02, 0.34, d + 0.02, x, h - 0.4, z);
  for (const i of [-1, 1]) { for (const j of [-1, 1]) m.caixa('#7a4a2a', 0.07, h + 0.1, 0.07, x + i * w * 0.46, (h - 0.6) / 2, z + j * d * 0.42); m.tubo('#6a6f78', 0.03, 0.03, 2.2, x + i * w * 0.48, 1.1, z + d * 0.02, 0, 0, 0, 6); }
  for (let i = 0; i < 4; i++) { const cx = x + (i - 1.5) * w * 0.235; m.caixa('#b98550', w * 0.21, 0.12, d * 0.8, cx, h - 0.1, z); for (let j = 0; j < 6; j++) m.por(new T.IcosahedronGeometry(0.085 + ((k + i) % 2) * 0.015, 0), venda[(i + (j > 3 ? 1 : 0)) % 4], cx + ((j % 2) - 0.5) * 0.2, h, z + ((j >> 1) - 1) * 0.22); }
  for (let i = 0; i < 8; i++) m.caixa(i % 2 ? b : a, w / 8 + 0.005, 0.04, 0.6, x + (i - 3.5) * (w / 8), 2.24, z + d * 0.06, 0.3);
};
export const DA_VILA: Record<string, Pintor> = {
  'barraca-0': barraca(0), 'barraca-1': barraca(1), 'barraca-2': barraca(2), 'barraca-3': barraca(3), 'barraca-4': barraca(4), 'barraca-5': barraca(7),
  /** Encosta com casas em degraus: só fundo, ninguém sobe. */
  morro: (m, x, z, w, d, h) => {
    const n = d > 5 ? 4 : 1, f = d / n;
    for (let j = 0; j < n; j++) {
      const alto = h * (1 - j / (n + 0.6)) * 0.62, zz = z - d / 2 + (j + 0.5) * f; m.caixa(j % 2 ? '#5f8f4a' : '#6f9f52', w, alto, f, x, alto / 2, zz).caixa('#9a6a45', w + 0.02, alto - 0.25, f + 0.02, x, (alto - 0.25) / 2, zz + 0.01);
      const casas = Math.floor(w / 3); for (let i = 0; i < casas; i++) { const k = (i * 5 + j * 3) % 7; if (k === 2 && j === n - 1) continue; const cx = x - w / 2 + (i + 0.5 + ((j % 2) - 0.5) * 0.3) * (w / casas), lw = 1.9 + (k % 3) * 0.3, lh = 1.5 + (k % 2) * 0.5; m.caixa(TINTAS[(i * 3 + j * 2) % 7], lw, lh, f * 0.62, cx, alto + lh / 2, zz - f * 0.08).caixa(k % 3 ? '#b9563a' : '#cfc6b6', lw + 0.2, 0.12, f * 0.74, cx, alto + lh + 0.05, zz - f * 0.06, k % 3 ? 0.14 : 0).caixa('#5a3a2a', 0.4, 0.85, 0.05, cx - lw * 0.24, alto + 0.43, zz + f * 0.24).caixa('#9fd3e3', 0.46, 0.42, 0.05, cx + lw * 0.2, alto + lh * 0.58, zz + f * 0.24); if (k % 3 === 0) m.tubo('#3f7fd0', 0.32, 0.28, 0.44, cx + 0.3, alto + lh + 0.32, zz, 0, 0, 0, 10); }
    }
  },
  /** Fundos do bar: terra, varal e caixas. */
  quintal: (m, x, z, w, d) => {
    m.caixa('#a87850', w, 0.1, d, x, 0.05, z); for (const s of [-1, 1]) m.caixa('#cbbda3', 0.16, 0.9, d, x + s * (w / 2 - 0.08), 0.45, z); m.caixa('#cbbda3', w, 0.9, 0.16, x, 0.45, z - d / 2 + 0.08);
    for (const s of [-1, 1]) m.caixa('#7a4a2a', 0.08, 1.5, 0.08, x + s * w * 0.3, 0.8, z); m.caixa('#e8e2d5', w * 0.6, 0.03, 0.03, x, 1.5, z); for (let i = 0; i < 9; i++) m.caixa(['#d8432f', '#f5f0e2', '#3f7fd0', '#ffd45e', '#2f9d63'][(i * 3) % 5], 0.5, 0.5 + (i % 3) * 0.12, 0.04, x + (i - 4) * w * 0.064, 1.22, z);
    for (let i = 0; i < 4; i++) m.caixa(['#c8412f', '#e0a02c'][i % 2], 0.6, 0.3, 0.44, x - w * 0.42, 0.25 + i * 0.31, z + 0.3); m.tubo('#3f7fd0', 0.6, 0.5, 0.9, x + w * 0.42, 0.55, z, 0, 0, 0, 14);
  },
  barreira: (m, x, z, w, d, h) => { m.caixa('#cbbda3', w, h * 0.45, d, x, h * 0.22, z); const n = Math.round(d / 1.2); for (let i = 0; i < n; i++) m.por(new T.IcosahedronGeometry(0.55, 0), i % 2 ? '#3c8a4a' : '#4a9d58', x, h * 0.6, z + ((i + 0.5) / n - 0.5) * d, 0, i, 0, 0.6, 0.9, 1.1); },
  banco: (m, x, z, w, d) => { for (const s of [-1, 1]) m.caixa('#4a5260', 0.1, 0.42, d * 0.9, x + s * w * 0.4, 0.21, z); for (let i = 0; i < 3; i++) m.caixa('#b0703a', w, 0.05, d * 0.26, x, 0.44, z + (i - 1) * d * 0.3).caixa('#a8643a', w, 0.1, 0.05, x, 0.6 + i * 0.13, z - d * 0.48); },
  bica: (m, x, z, w, d, h) => { m.caixa('#e8e2d4', w, h, d * 0.5, x, h / 2, z - d * 0.2).caixa('#3f8fae', w * 0.8, h * 0.6, 0.04, x, h * 0.55, z + d * 0.07).caixa('#cbbda3', w + 0.1, 0.12, d * 0.7, x, h, z - d * 0.15).caixa('#d8cdb8', w * 0.9, 0.36, d * 0.6, x, 0.18, z + d * 0.25).caixa('#63b7cf', w * 0.8, 0.04, d * 0.46, x, 0.36, z + d * 0.25); for (const s of [-1, 0, 1]) m.caixa('#8a949c', 0.07, 0.07, 0.26, x + s * w * 0.26, h * 0.52, z + d * 0.16).caixa('#bfe9f3', 0.05, h * 0.3, 0.05, x + s * w * 0.26, h * 0.36, z + d * 0.28); },
  'coluna-coreto': (m, x, z, w, _d, h) => { m.caixa('#f5f0e2', w * 1.5, 0.2, w * 1.5, x, 0.1, z).tubo('#f5f0e2', w * 0.4, w * 0.48, h, x, h / 2, z, 0, 0, 0, 8).caixa('#e9b44c', w * 1.4, 0.12, w * 1.4, x, h, z); },
  gol: (m, x, z, w, d, h) => { for (const s of [-1, 1]) m.caixa('#ffffff', 0.1, h, 0.1, x, h / 2, z + s * (d / 2 - 0.05)); m.caixa('#ffffff', 0.1, 0.1, d, x, h, z); const f = x < -30 ? -1 : 1; for (let i = 0; i <= 8; i++) m.caixa('#d8dde2', 0.02, h * 1.08, 0.02, x + f * w * 0.5, h / 2, z + (i / 8 - 0.5) * d, 0, 0, f * 0.36); for (let i = 1; i < 4; i++) m.caixa('#d8dde2', 0.02, 0.02, d, x + f * w * (1 - i * 0.24), (h * i) / 4, z); },
  arquibancada: (m, x, z, w, d, h) => { for (let i = 0; i < 3; i++) m.caixa(['#d8d1c3', '#cfc6b6', '#c4baa8'][i], w, (h / 3) * (i + 1), d / 3, x, (h / 6) * (i + 1), z + (i - 1) * (d / 3)).caixa('#2f9d63', w, 0.05, d / 3 - 0.1, x, (h / 3) * (i + 1) + 0.02, z + (i - 1) * (d / 3)); },
  /** Banca de jornal aberta para a praça: capas nas prateleiras e toldo na frente. */
  'banca-jornal': (m, x, z, w, d, h) => {
    m.caixa('#2f7d47', w, h, d * 0.6, x, h / 2, z - d * 0.2).caixa('#1f5f35', w + 0.24, 0.1, d * 0.8, x, h, z - d * 0.12).caixa('#fff3d0', w * 0.62, 0.3, 0.06, x, h + 0.22, z + d * 0.2).caixa('#d8432f', w * 0.5, 0.12, 0.08, x, h + 0.22, z + d * 0.21);
    for (let i = 0; i < 9; i++) m.caixa(i % 2 ? '#fff3d0' : '#2f9d63', (w + 0.2) / 9, 0.05, d * 0.42, x + ((i + 0.5) / 9 - 0.5) * (w + 0.2), h - 0.1, z + d * 0.38, 0.28);
    for (let j = 0; j < 3; j++) { m.caixa('#8c5a34', w * 0.94, 0.05, 0.3 - j * 0.07, x, 0.36 + j * 0.42, z + d * (0.3 - j * 0.05)); for (let i = 0; i < 8; i++) m.caixa(['#d8432f', '#ffd45e', '#3f7fd0', '#f5f0e2', '#e07ab0', '#26262c', '#f08a2a'][(i * 3 + j * 2) % 7], 0.25, 0.32, 0.03, x + ((i + 0.5) / 8 - 0.5) * w * 0.9, 0.55 + j * 0.42, z + d * (0.3 - j * 0.05), -0.2); }
  },
  caixote: (m, x, z, w, d, h) => { m.caixa('#b98550', w, h, d, x, h / 2, z).caixa('#8c5a34', w + 0.02, 0.08, d + 0.02, x, h * 0.2, z).caixa('#8c5a34', w + 0.02, 0.08, d + 0.02, x, h * 0.8, z); },
};
