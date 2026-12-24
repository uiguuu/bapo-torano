import * as T from 'three';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { Molde } from './molde.ts';

/** Um desenho para cada peça do catálogo, no centro, com a frente em +Z. Formas e cores vêm dos móveis do jogo. */
type Pintor = (m: Molde, w: number, d: number, h: number) => void;

const VIVAS = ['#d8432f', '#f3b92f', '#2f9d63', '#3f7fd0', '#f08a2a', '#f5f0e2', '#7a3fb0'];
function produtos(m: Molde, x: number, y: number, z: number, w: number, d: number, passo = 0.2, h = 0.22): void {
  const longo = w >= d, n = Math.floor((longo ? w : d) / passo);
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * passo, a = h * (0.75 + ((i * 3) % 4) * 0.1); m.caixa(VIVAS[(i * 5 + Math.round(y * 7)) % VIVAS.length], longo ? passo * 0.78 : w * 0.7, a, longo ? d * 0.7 : passo * 0.78, x + (longo ? u : 0), y + a / 2, z + (longo ? 0 : u)); }
}
function carro(m: Molde, w: number, d: number, h: number, cor: string, perua: boolean): void {
  const y0 = 0.32, teto = perua ? w * 0.86 : w * 0.5;
  m.macia(cor, w, h * 0.42, d, 0.12, 0, y0 + h * 0.2, 0).macia(perua ? '#f5f0e2' : cor, teto, h * 0.5, d * 0.88, 0.14, 0, y0 + h * 0.56, 0).caixa('#bfe3ea', teto * 0.94, h * 0.26, d * 0.9, 0, y0 + h * 0.62, 0);
  for (const i of [-1, 1]) for (const j of [-1, 1]) m.tubo('#26262c', 0.27, 0.27, 0.2, i * w * 0.31, 0.27, j * (d / 2 - 0.08), Math.PI / 2, 0, 0, 12).tubo('#d8dde2', 0.12, 0.12, 0.22, i * w * 0.31, 0.27, j * (d / 2 - 0.08), Math.PI / 2, 0, 0, 8);
  for (const j of [-1, 1]) m.caixa('#fff1c2', 0.05, 0.14, 0.2, w / 2, y0 + h * 0.24, j * d * 0.32).caixa('#c8362a', 0.05, 0.14, 0.2, -w / 2, y0 + h * 0.24, j * d * 0.32);
}

const PINTORES: Record<string, Pintor> = {
  mesa: (m) => { const c = '#d9422f'; m.macia(c, 0.86, 0.06, 0.86, 0.025, 0, 0.72, 0).macia('#f7d9a0', 0.5, 0.012, 0.5, 0.005, 0, 0.752, 0, 0, Math.PI / 4); for (const x of [-1, 1]) for (const z of [-1, 1]) m.tubo(c, 0.035, 0.028, 0.7, x * 0.34, 0.35, z * 0.34); m.tubo('#7a4318', 0.05, 0.055, 0.24, 0.1, 0.87, -0.08).tubo('#7a4318', 0.022, 0.045, 0.14, 0.1, 1.05, -0.08); },
  cadeira: (m) => {
    const c = '#f3b92f'; m.macia(c, 0.44, 0.05, 0.42, 0.02, 0, 0.42, 0).macia(c, 0.44, 0.1, 0.04, 0.02, 0, 0.83, -0.22, -0.12);
    for (const x of [-1, 1]) { for (const z of [-1, 1]) m.tubo(c, 0.028, 0.02, 0.43, x * 0.18, 0.21, z * 0.17, 0, 0, 0, 6); m.macia(c, 0.045, 0.04, 0.36, 0.015, x * 0.22, 0.6, -0.02).tubo(c, 0.018, 0.018, 0.19, x * 0.22, 0.51, 0.13, 0, 0, 0, 5); }
    for (let i = 0; i < 4; i++) m.caixa(c, 0.05, 0.36, 0.025, -0.16 + i * 0.107, 0.63, -0.2, -0.12);
  },
  balcao: (m, w, d, h) => { m.caixa('#8c4f2b', w, h, d * 0.86, 0, h / 2, 0).macia('#efe6d6', w, 0.07, d, 0.02, 0, h, 0); for (let i = 0; i < 4; i++) m.caixa('#a8643a', w / 4 - 0.12, h * 0.6, 0.03, (i - 1.5) * (w / 4), h * 0.48, d * 0.44); m.caixa('#3b4252', 0.32, 0.24, 0.3, w * 0.34, h + 0.15, 0); for (let i = 0; i < 5; i++) m.bola('#d99a4e', 0.09, -w * 0.32 + i * 0.2, h + 0.1, 0.05, 1.2, 0.8, 1); },
  geladeira: (m, w, d, h) => { m.macia('#d8432f', w, h, d - 0.06, 0.05, 0, h / 2, -0.03).caixa('#d3f0f3', w * 0.86, h * 0.68, 0.03, 0, h * 0.45, d / 2 - 0.06).caixa('#fff3d4', w * 0.84, 0.16, 0.03, 0, h * 0.9, d / 2 - 0.05); for (const y of [0.35, 0.75, 1.15]) produtos(m, 0, y, d / 2 - 0.02, w * 0.8, 0.04, 0.15, 0.26); },
  prateleira: (m, w, d, h) => { m.caixa('#7a4022', w, h, 0.06, 0, h / 2, -d / 2 + 0.03); for (const x of [-1, 1]) m.caixa('#7a4022', 0.06, h, d, x * (w / 2 - 0.03), h / 2, 0); for (let y = 0.15; y < h; y += 0.5) { m.caixa('#8c4f2b', w, 0.05, d, 0, y, 0); if (y < h - 0.3) produtos(m, 0, y + 0.02, 0.05, w - 0.2, d * 0.7, 0.22, 0.28); } },
  gondola: (m, w, d, h) => { m.caixa('#e8e2d5', w, 0.12, d, 0, 0.06, 0).caixa('#e8e2d5', w * 0.16, h, d, 0, h / 2, 0); for (const y of [0.12, 0.48, 0.84]) for (const s of [-1, 1]) { m.caixa('#e8e2d5', w * 0.42, 0.03, d, s * w * 0.28, y, 0); produtos(m, s * w * 0.28, y + 0.015, 0, w * 0.36, d - 0.1, 0.24, 0.24); } m.caixa('#c8362a', w * 0.5, 0.08, d, 0, h + 0.02, 0); },
  sinuca: (m, w, d, h) => { for (const i of [-1, 1]) for (const j of [-1, 1]) m.tubo('#5f321c', 0.09, 0.07, 0.62, i * w * 0.42, 0.31, j * d * 0.36); m.macia('#7a4022', w, 0.24, d, 0.06, 0, h - 0.18, 0).caixa('#1f9d58', w - 0.34, 0.03, d - 0.33, 0, h - 0.06, 0); for (const i of [-1, 0, 1]) for (const j of [-1, 1]) m.tubo('#17130f', 0.08, 0.08, 0.02, i * (w / 2 - 0.19), h - 0.04, j * (d / 2 - 0.18)); ['#f7f4ea', '#e0433a', '#f2c230', '#2f63c9', '#f08a2a', '#7a3fb0', '#222222', '#3bb067'].forEach((c, i) => m.bola(c, 0.05, -0.7 + ((i * 0.53) % 1.5), h, -0.3 + ((i * 0.37) % 0.66))); },
  forno: (m, w, d, h) => { m.caixa('#b9bec4', w, h, d - 0.08, 0, h / 2, -0.04); for (const y of [0.55, 1.15]) m.caixa('#3a2320', w * 0.8, 0.4, 0.04, 0, y, d / 2 - 0.07).caixa('#ff9d3c', w * 0.66, 0.2, 0.05, 0, y, d / 2 - 0.05); m.caixa('#8d949c', w * 0.3, 0.4, d * 0.5, 0, h + 0.2, 0); },
  jukebox: (m, w, d, h) => { m.macia('#7c2f8f', w, h * 0.78, d, 0.08, 0, h * 0.39, 0).por(new T.CylinderGeometry(w / 2, w / 2, d, 18, 1, false, 0, Math.PI), '#7c2f8f', 0, h * 0.7, 0, Math.PI / 2, Math.PI / 2, 0).caixa('#ffd45e', w * 0.7, 0.34, 0.03, 0, h * 0.68, d / 2).caixa('#2a1a2e', w * 0.66, 0.5, 0.03, 0, 0.42, d / 2); },
  arvore: (m) => { m.caixa('#7b4a2a', 0.9, 0.05, 0.9, 0, 0.025, 0).tubo('#7b4a2a', 0.11, 0.17, 1.9, 0, 0.95, 0, 0, 0, 0.04, 7); for (const [dx, dy, dz, r, c] of [[0, 2.55, 0, 0.62, '#3c9a55'], [0.42, 2.3, 0.18, 0.42, '#2f8349'], [-0.4, 2.35, -0.12, 0.46, '#4dae63'], [0.05, 2.28, -0.42, 0.38, '#358f4f']] as const) m.por(new T.IcosahedronGeometry(r, 1), c, dx, dy, dz); },
  coqueiro: (m) => {
    for (let i = 0; i < 5; i++) m.tubo(i % 2 ? '#a87a4a' : '#94693d', 0.09, 0.12, 0.52, i * i * 0.012, 0.26 + i * 0.5, 0, 0, 0, -0.03 * i, 7);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.por(new T.ConeGeometry(0.17, 1.15, 4), i % 2 ? '#2f8f4e' : '#46ad5c', 0.2 + Math.cos(a) * 0.5, 2.62, Math.sin(a) * 0.55, Math.sin(a) * 1.85, 0, -Math.cos(a) * 1.85, 1, 1, 0.45); }
    for (const a of [0, 2.1, 4.2]) m.bola('#6b4a24', 0.1, 0.2 + Math.cos(a) * 0.14, 2.42, Math.sin(a) * 0.14);
  },
  poste: (m) => { m.tubo('#6a6f78', 0.06, 0.09, 3.3, 0, 1.65, 0, 0, 0, 0, 7).caixa('#6a6f78', 0.06, 0.06, 0.9, 0, 3.28, 0.4).caixa('#fff1c2', 0.2, 0.08, 0.36, 0, 3.22, 0.75).tubo('#5b6068', 0.12, 0.12, 0.12, 0, 0.06, 0); },
  banco: (m, w, d) => { for (const x of [-1, 1]) m.caixa('#4b5058', 0.08, 0.42, d * 0.8, x * w * 0.4, 0.21, 0); for (let i = 0; i < 3; i++) m.caixa('#a8643a', w, 0.05, 0.13, 0, 0.44, -0.12 + i * 0.16); for (const y of [0.62, 0.78]) m.caixa('#a8643a', w, 0.11, 0.05, 0, y, -d * 0.4); for (const x of [-1, 1]) m.caixa('#4b5058', 0.06, 0.45, 0.05, x * w * 0.4, 0.62, -d * 0.44); },
  lixeira: (m, w, _d, h) => { m.tubo('#2f9d63', w * 0.48, w * 0.4, h, 0, h / 2, 0, 0, 0, 0, 9).tubo('#1f6f45', w * 0.5, w * 0.5, 0.08, 0, h, 0, 0, 0, 0, 9).caixa('#f5f0e2', 0.18, 0.18, 0.02, 0, h * 0.6, w * 0.45); },
  orelhao: (m, _w, _d, h) => { m.tubo('#6a6f78', 0.05, 0.05, h - 0.3, 0, (h - 0.3) / 2, -0.2, 0, 0, 0, 7).tubo('#6a6f78', 0.14, 0.14, 0.05, 0, 0.025, -0.2).por(new T.SphereGeometry(0.45, 14, 10, Math.PI, Math.PI, 0, Math.PI), '#2f63c9', 0, h - 0.42, 0, 0.12, 0, 0, 1, 1.1, 1).por(new T.SphereGeometry(0.42, 14, 10, Math.PI, Math.PI, 0, Math.PI).scale(-1, 1, 1), '#f3b92f', 0, h - 0.42, 0, 0.12, 0, 0, 1, 1.1, 1).caixa('#26262c', 0.22, 0.34, 0.14, 0, h - 0.5, -0.24); },
  canteiro: (m, w, d, h) => { m.caixa('#c08457', w, h * 0.7, d, 0, h * 0.35, 0).caixa('#3f8f4c', w - 0.12, 0.1, d - 0.12, 0, h * 0.72, 0); const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) m.por(new T.IcosahedronGeometry(0.16 + (i % 3) * 0.03, 0), i % 3 ? '#46ad5c' : ['#f08ab0', '#ffd45e', '#e0433a'][((i % 9) / 3) | 0], ((i + 0.5) / n - 0.5) * (w - 0.3), h * 0.9, ((i % 2) - 0.5) * 0.28); },
  fonte: (m, w) => { const r = w / 2; m.tubo('#d8cdb8', r * 0.97, r, 0.5, 0, 0.25, 0, 0, 0, 0, 18).tubo('#63b7cf', r * 0.84, r * 0.84, 0.04, 0, 0.5, 0, 0, 0, 0, 18).tubo('#d8cdb8', 0.16, 0.24, 1.1, 0, 0.75, 0, 0, 0, 0, 9).tubo('#d8cdb8', 0.55, 0.2, 0.16, 0, 1.2, 0, 0, 0, 0, 14).tubo('#8fd3e4', 0.46, 0.46, 0.03, 0, 1.29, 0, 0, 0, 0, 14).bola('#d8cdb8', 0.16, 0, 1.42, 0); },
  ponto: (m, w, d, h) => { m.caixa('#7a4022', w * 0.8, 0.08, 0.42, 0, 0.46, 0); for (const i of [-1, 1]) m.caixa('#6a6f78', 0.08, 0.46, 0.36, i * w * 0.34, 0.23, 0).tubo('#3f7fd0', 0.045, 0.045, h - 0.08, i * (w / 2 - 0.08), (h - 0.08) / 2, -0.18, 0, 0, 0, 6); m.caixa('#3f7fd0', w, 0.08, d, 0, h - 0.04, 0).caixa('#f5f0e2', 0.05, 0.4, 0.5, w / 2 - 0.05, 1.7, 0.05).caixa('#3f7fd0', 0.06, 0.2, 0.3, w / 2 - 0.05, 1.7, 0.05); },
  banca: (m, w, d, h) => { m.caixa('#2f7d47', w * 0.92, h, d * 0.66, 0, h / 2, -d * 0.14).caixa('#1f5f35', w, 0.1, d, 0, h, 0); for (const y of [0.4, 0.8, 1.2]) produtos(m, 0, y, d * 0.23, w * 0.86, 0.1, 0.24, 0.32); m.caixa('#ffd45e', w * 0.7, 0.24, 0.05, 0, h + 0.17, d * 0.4); },
  barraca: (m, w, d, h) => { m.caixa('#c8362a', w * 0.94, 0.7, d * 0.7, 0, 0.35, 0).caixa('#c98248', w * 0.94, 0.08, d * 0.74, 0, 0.74, 0); for (let i = 0; i < 12; i++) m.bola(['#f08a2a', '#e0433a', '#8fbf4a', '#f3b92f'][(i % 6) >> 1 | (i > 5 ? 2 : 0)], 0.12, -w * 0.36 + (i % 6) * w * 0.145, 0.86, i > 5 ? 0.2 : -0.16); for (const i of [-1, 1]) for (const j of [-1, 1]) m.tubo('#6a6f78', 0.03, 0.03, h - 0.1, i * w * 0.46, (h - 0.1) / 2, j * d * 0.42, 0, 0, 0, 6); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) m.caixa(i % 2 ? '#f5f0e2' : '#d8432f', w / 8, 0.05, d * 0.53, (i - 3.5) * (w / 8), h - 0.07, s * d * 0.25, s * 0.22); },
  botijao: (m, w, _d, h) => { const c = '#3f6fc0'; m.tubo(c, w / 2, w / 2, h * 0.62, 0, h * 0.4, 0, 0, 0, 0, 12).bola(c, w / 2, 0, h * 0.7, 0, 1, 0.35, 1).tubo(c, w * 0.42, w * 0.42, 0.08, 0, 0.04, 0, 0, 0, 0, 12).tubo('#d8dde2', w * 0.24, w * 0.26, 0.14, 0, h * 0.88, 0); },
  faixa: (m, w, d) => { const n = Math.floor(w / 0.62); for (let i = 0; i < n; i++) m.caixa('#f3efe4', 0.36, 0.014, d - 0.4, (i - (n - 1) / 2) * 0.62, 0.007, 0); },
  carro: (m, w, d, h) => carro(m, w - 0.1, d - 0.06, h - 0.1, '#3f8fae', false),
  perua: (m, w, d, h) => carro(m, w - 0.1, d - 0.06, h - 0.05, '#e0a02c', true),
  cone: (m, w, _d, h) => { m.caixa('#f08a2a', w, 0.05, w, 0, 0.025, 0).por(new T.ConeGeometry(w * 0.36, h, 10), '#f08a2a', 0, h / 2, 0).tubo('#f5f0e2', w * 0.17, w * 0.24, h * 0.2, 0, h * 0.45, 0); },
};

const PRONTAS = new Map<string, T.BufferGeometry>();
/** Forma pronta e dividida por todas as cópias da mesma peça. */
export function geometriaDoMovel(id: string): T.BufferGeometry {
  let g = PRONTAS.get(id);
  if (!g) { const c = itemDoCatalogo(id), m = new Molde(); if (c) (PINTORES[id] ?? ((k, w, d, h) => k.caixa(c.cor, w, h, d, 0, h / 2, 0)))(m, c.largura, c.profundidade, c.altura); g = m.geometria(); PRONTAS.set(id, g); }
  return g;
}
export const temDesenho = (id: string): boolean => id in PINTORES;
