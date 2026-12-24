import * as T from 'three';
import type { Ret } from '../../sim/planta.ts';
import type { Relevo } from '../../sim/relevo.ts';
import { Molde } from '../malha.ts';

/**
 * Um desenho para cada tipo de móvel fixo do mapa. Cada um recebe o retângulo que a simulação usa e desenha dentro dele,
 * então o que se vê é o que bloqueia. Quase tudo é caixa reta: são muitas peças e aparecem pequenas.
 */
export type Pintor = (m: Molde, x: number, z: number, w: number, d: number, h: number) => void;

const VIVAS = ['#d8432f', '#f3b92f', '#2f9d63', '#3f7fd0', '#f08a2a', '#f5f0e2', '#7a3fb0'];
/** Fileira de produtos coloridos. */
function produtos(m: Molde, x: number, y: number, z: number, w: number, d: number, passo = 0.2, h = 0.2): void {
  const aoLongo = w >= d, n = Math.floor((aoLongo ? w : d) / passo);
  for (let i = 0; i < n; i++) { const u = -((n - 1) / 2) * passo + i * passo, c = VIVAS[(i * 5 + Math.round(y * 7)) % VIVAS.length], a = h * (0.75 + ((i * 3) % 4) * 0.1); m.caixa(c, aoLongo ? passo * 0.78 : w * 0.7, a, aoLongo ? d * 0.7 : passo * 0.78, x + (aoLongo ? u : 0), y + a / 2, z + (aoLongo ? 0 : u)); }
}
/** Prateleira de dois lados, com produtos em cada andar. */
const gondola = (base: string, lona: string): Pintor => (m, x, z, w, d, h) => {
  m.caixa(base, w, 0.12, d, x, 0.06, z).caixa(base, w * 0.16, h, d, x, h / 2, z);
  for (const y of [0.12, 0.48, 0.84]) if (y < h - 0.2) for (const s of [-1, 1]) { m.caixa(base, w * 0.42, 0.03, d, x + s * w * 0.28, y, z); produtos(m, x + s * w * 0.28, y + 0.015, z, w * 0.36, d - 0.1, 0.24, 0.24); }
  m.caixa(lona, w * 0.5, 0.08, d + 0.02, x, h + 0.02, z);
};
const estante = (cor: string): Pintor => (m, x, z, w, d, h) => {
  const deitada = w >= d; m.caixa(cor, deitada ? w : 0.08, h, deitada ? 0.08 : d, deitada ? x : x + w / 2 - 0.04, h / 2, deitada ? z - d / 2 + 0.2 : z);
  for (let y = 0.25; y < h - 0.1; y += 0.45) { m.caixa(cor, deitada ? w : w * 0.9, 0.05, deitada ? d * 0.7 : d, x, y, z); produtos(m, x, y + 0.02, z, deitada ? w - 0.1 : w * 0.6, deitada ? d * 0.5 : d - 0.1, 0.23, 0.26); }
};
const arvore: Pintor = (m, x, z, _w, _d) => {
  m.caixa('#7b4a2a', 0.9, 0.05, 0.9, x, 0.025, z).tubo('#7b4a2a', 0.11, 0.17, 1.9, x, 0.95, z, 0, 0, 0.04, 7);
  // Copa alta e pequena: dá sombra sem tapar quem passa.
  for (const [dx, dy, dz, r, c] of [[0, 2.55, 0, 0.62, '#3c9a55'], [0.42, 2.3, 0.18, 0.42, '#2f8349'], [-0.4, 2.35, -0.12, 0.46, '#4dae63'], [0.05, 2.28, -0.42, 0.38, '#358f4f']] as const) m.por(new T.IcosahedronGeometry(r, 1), c, x + dx, dy, z + dz);
};
const coqueiro: Pintor = (m, x, z) => {
  for (let i = 0; i < 5; i++) m.tubo(i % 2 ? '#a87a4a' : '#94693d', 0.09, 0.12, 0.52, x + i * i * 0.012, 0.26 + i * 0.5, z, 0, 0, -0.03 * i, 7);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.por(new T.ConeGeometry(0.17, 1.25, 4), i % 2 ? '#2f8f4e' : '#46ad5c', x + 0.2 + Math.cos(a) * 0.55, 2.62, z + Math.sin(a) * 0.55, Math.sin(a) * 1.85, 0, -Math.cos(a) * 1.85, 1, 1, 0.45); }
  for (const a of [0, 2.1, 4.2]) m.bola('#6b4a24', 0.1, x + 0.2 + Math.cos(a) * 0.14, 2.42, z + Math.sin(a) * 0.14);
};
const poste: Pintor = (m, x, z) => { m.tubo('#6a6f78', 0.06, 0.09, 3.3, x, 1.65, z, 0, 0, 0, 7).caixa('#6a6f78', 0.06, 0.06, 0.9, x, 3.28, z + (z > 10 ? -0.4 : 0.4)).caixa('#fff1c2', 0.2, 0.08, 0.36, x, 3.22, z + (z > 10 ? -0.75 : 0.75)); };

export function carro(m: Molde, x: number, z: number, w: number, d: number, h: number, cor: string, perua: boolean): void {
  const y0 = 0.32, teto = perua ? w * 0.86 : w * 0.5;
  m.macia(cor, w, h * 0.42, d, 0.12, x, y0 + h * 0.2, z);
  m.macia(perua ? '#f5f0e2' : cor, teto, h * 0.5, d * 0.88, 0.14, x - (perua ? w * 0.02 : 0), y0 + h * 0.56, z);
  m.caixa('#bfe3ea', teto * 0.94, h * 0.26, d * 0.9, x - (perua ? w * 0.02 : 0), y0 + h * 0.62, z);
  ferragens(m, x, z, w, d, h);
}
/** Rodas, faróis e para-choques. */
export function ferragens(m: Molde, x: number, z: number, w: number, d: number, h: number): void {
  const y0 = 0.32;
  for (const i of [-1, 1]) for (const j of [-1, 1]) m.tubo('#26262c', 0.27, 0.27, 0.2, x + i * w * 0.31, 0.24, z + j * (d / 2 - 0.08), Math.PI / 2, 0, 0, 12).tubo('#d8dde2', 0.12, 0.12, 0.22, x + i * w * 0.31, 0.24, z + j * (d / 2 - 0.08), Math.PI / 2, 0, 0, 8);
  for (const j of [-1, 1]) m.caixa('#fff1c2', 0.05, 0.14, 0.2, x + w / 2, y0 + h * 0.24, z + j * d * 0.32).caixa('#c8362a', 0.05, 0.14, 0.2, x - w / 2, y0 + h * 0.24, z + j * d * 0.32);
  m.caixa('#d8dde2', 0.08, 0.1, d * 0.96, x + w / 2 + 0.02, 0.32, z).caixa('#d8dde2', 0.08, 0.1, d * 0.96, x - w / 2 - 0.02, 0.32, z);
}

export const PINTORES: Record<string, Pintor> = {
  'balcao-pao': (m, x, z, w, d, h) => { m.caixa('#8c4f2b', w, h * 0.5, d, x, h * 0.25, z).caixa('#e7f6f7', w * 0.98, h * 0.42, d * 0.92, x, h * 0.72, z).caixa('#efe6d6', w + 0.06, 0.06, d + 0.06, x, h, z); for (let i = 0; i < 16; i++) m.bola(i % 3 ? '#d99a4e' : '#c67c33', 0.11, x - w / 2 + 0.35 + i * ((w - 0.7) / 15), h * 0.62, z + 0.27, 1.3, 0.8, 0.9); m.caixa('#3b4252', 0.34, 0.24, 0.3, x + w * 0.36, h + 0.14, z); },
  forno: (m, x, z, w, d, h) => { m.caixa('#b9bec4', w, h, d, x, h / 2, z); for (const y of [0.55, 1.15]) m.caixa('#3a2320', w * 0.8, 0.4, 0.04, x, y, z + d / 2).caixa('#ff9d3c', w * 0.66, 0.2, 0.05, x, y, z + d / 2 + 0.01); m.caixa('#8d949c', w * 0.3, 0.5, d * 0.5, x, h + 0.25, z); },
  'estante-pao': (m, x, z, w, d, h) => { const deitada = w >= d; m.caixa('#7a4022', w, h, d, x, h / 2, z); for (let y = 0.4; y < h; y += 0.5) { const n = Math.floor((deitada ? w : d) / 0.34); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.34; m.bola(i % 2 ? '#d99a4e' : '#e3b36a', 0.13, deitada ? x + u : x - w / 2 - 0.02, y, deitada ? z + d / 2 + 0.02 : z + u, 1.1, 0.8, 1); } } },
  'geladeira-suco': (m, x, z, w, d, h) => { m.caixa('#2f9d63', w, h, d, x, h / 2, z).caixa('#d3f0f3', w * 0.86, h * 0.68, 0.04, x, h * 0.48, z + d / 2); for (const y of [0.45, 0.85, 1.2]) produtos(m, x, y, z + d / 2 + 0.03, w * 0.8, 0.06, 0.16, 0.24); },
  cacamba: (m, x, z, w, d, h) => { m.caixa('#e0a02c', w, h * 0.8, d, x, h * 0.45, z).caixa('#3a3326', w * 0.88, 0.06, d * 0.86, x, h * 0.86, z); for (const [dx, dz, c] of [[-0.4, 0.1, '#35353d'], [0.2, -0.15, '#2b2b33'], [0.45, 0.2, '#3f4a5c']] as const) m.por(new T.IcosahedronGeometry(0.3, 0), c, x + dx, h * 0.95, z + dz); },
  engradados: (m, x, z, w, d) => { for (let k = 0; k < 3; k++) m.caixa(['#c8412f', '#e0a02c', '#3f7fd0'][k], w * 0.92, 0.27, d * 0.9, x + (k % 2) * 0.04, 0.15 + k * 0.29, z); },
  'balcao-remedio': (m, x, z, w, d, h) => { m.caixa('#ffffff', w, h, d, x, h / 2, z).caixa('#2f9d63', w, 0.16, d + 0.02, x, h * 0.6, z).caixa('#dfe9e6', w, 0.06, d + 0.08, x, h, z); m.caixa('#3b4252', 0.36, 0.26, 0.05, x - w * 0.2, h + 0.17, z).caixa('#3b4252', 0.36, 0.26, 0.05, x + w * 0.2, h + 0.17, z); },
  'estante-remedio': estante('#dfe9e6'), 'gondola-remedio': gondola('#f2f7f5', '#2f9d63'), gondola: gondola('#e8e2d5', '#c8362a'),
  balanca: (m, x, z, w, d, h) => { m.caixa('#d8dde2', w, 0.12, d, x, 0.06, z).caixa('#d8dde2', 0.1, h, 0.1, x - w * 0.35, h / 2, z).macia('#c8362a', 0.12, 0.36, 0.36, 0.05, x - w * 0.3, h, z); },
  orelhao: (m, x, z, _w, _d, h) => { m.tubo('#6a6f78', 0.05, 0.05, h, x, h / 2, z, 0, 0, 0, 7).por(new T.SphereGeometry(0.42, 10, 8, 0, Math.PI * 1.25), '#2f63c9', x, h, z, 0, 0.4, 0).caixa('#26262c', 0.2, 0.3, 0.14, x, h - 0.04, z - 0.05); },
  arvore, coqueiro, poste,
  fusca: (m, x, z, w, d, h) => carro(m, x, z, w, d, h, '#3f8fae', false), perua: (m, x, z, w, d, h) => carro(m, x, z, w, d, h, '#e0a02c', true),
  carrinho: (m, x, z, w, d, h) => { m.caixa('#c8362a', w, 0.5, d, x, 0.62, z).caixa('#efe6d6', w + 0.06, 0.05, d + 0.06, x, 0.9, z).caixa('#f3b92f', w * 0.35, 0.22, d * 0.7, x - w * 0.24, h - 0.1, z); for (const i of [-1, 1]) m.tubo('#26262c', 0.24, 0.24, 0.06, x + i * w * 0.32, 0.25, z + d / 2, Math.PI / 2, 0, 0, 12); m.tubo('#6a6f78', 0.03, 0.03, 1.5, x + w * 0.38, 1.4, z, 0, 0, 0, 6).por(new T.ConeGeometry(0.85, 0.38, 8), '#f5f0e2', x + w * 0.38, 2.25, z).por(new T.ConeGeometry(0.6, 0.28, 8), '#d8432f', x + w * 0.38, 2.36, z); },
  ponto: (m, x, z, w, d, h) => { m.caixa('#7a4022', w, 0.08, d, x, h, z); for (const i of [-1, 1]) m.caixa('#6a6f78', 0.08, h, d * 0.8, x + i * w * 0.42, h / 2, z).tubo('#3f7fd0', 0.045, 0.045, 2.3, x + i * w * 0.5, 1.15, z, 0, 0, 0, 6); m.caixa('#3f7fd0', w + 0.3, 0.08, 1.0, x, 2.34, z).caixa('#f5f0e2', 0.5, 0.34, 0.05, x + w * 0.5 + 0.02, 1.95, z - 0.3); },
  lixeira: (m, x, z, w, _d, h) => { m.tubo('#2f9d63', w * 0.55, w * 0.45, h, x, h / 2, z, 0, 0, 0, 9).tubo('#1f6f45', w * 0.6, w * 0.6, 0.08, x, h, z, 0, 0, 0, 9); },
  caixa: (m, x, z, w, d, h) => { m.caixa('#c8362a', w, h, d, x, h / 2, z).caixa('#2b2b33', w * 0.6, 0.04, d * 0.6, x, h + 0.02, z - d * 0.15).caixa('#3b4252', 0.3, 0.3, 0.3, x, h + 0.17, z + d * 0.34); },
  frios: (m, x, z, w, d, h) => { m.caixa('#e6eef2', w, h, d, x, h / 2, z).caixa('#bfe3ea', 0.04, h * 0.7, d * 0.94, x + w / 2, h * 0.52, z); for (const y of [0.4, 0.8, 1.15]) produtos(m, x + w / 2 + 0.02, y, z, 0.05, d * 0.9, 0.22, 0.24); },
  freezer: (m, x, z, w, d, h) => { m.caixa('#f2f6f8', w, h * 0.9, d, x, h * 0.45, z).caixa('#9fd3e3', w * 0.98, 0.05, d * 0.7, x, h * 0.92, z); for (let i = 0; i < 5; i++) m.caixa('#c3ccd2', 0.05, 0.08, d * 0.76, x - w / 2 + (i + 0.5) * (w / 5), h * 0.95, z); },
  bebidas: (m, x, z, w, d, h) => { m.caixa('#3f7fd0', w, h * 0.9, d, x, h * 0.45, z); produtos(m, x + 0.35, h * 0.9, z, w * 0.4, d * 0.5, 0.16, 0.2); },
  fonte: (m, x, z, w) => { const r = w / 2; m.tubo('#d8cdb8', r, r * 1.04, 0.5, x, 0.25, z, 0, 0, 0, 18).tubo('#63b7cf', r * 0.86, r * 0.86, 0.04, x, 0.5, z, 0, 0, 0, 18).tubo('#d8cdb8', 0.16, 0.24, 1.1, x, 0.75, z, 0, 0, 0, 9).tubo('#d8cdb8', 0.55, 0.2, 0.16, x, 1.2, z, 0, 0, 0, 14).tubo('#8fd3e4', 0.46, 0.46, 0.03, x, 1.29, z, 0, 0, 0, 14).bola('#d8cdb8', 0.16, x, 1.42, z); },
  canteiro: (m, x, z, w, d, h) => { m.caixa('#c08457', w, h * 0.7, d, x, h * 0.35, z).caixa('#3f8f4c', w - 0.12, 0.1, d - 0.12, x, h * 0.72, z); const n = Math.round(Math.max(w, d) / 0.5); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (Math.max(w, d) - 0.3), aoLongo = w >= d; m.por(new T.IcosahedronGeometry(0.17 + (i % 3) * 0.04, 0), i % 3 ? '#46ad5c' : ['#f08ab0', '#ffd45e', '#e0433a'][i % 9 / 3 | 0], x + (aoLongo ? u : ((i % 2) - 0.5) * 0.25), h * 0.9, z + (aoLongo ? ((i % 2) - 0.5) * 0.25 : u)); } },
  quiosque: (m, x, z, w, d, h) => { m.caixa('#2f6fb3', w, h, d, x, h / 2, z).caixa('#efe6d6', w + 0.1, 0.07, d + 0.1, x, h, z); for (let i = 0; i < 6; i++) m.bola('#8fbf4a', 0.13, x - w * 0.42 + i * 0.27, h + 0.14, z); m.caixa('#c8362a', 0.3, 0.3, 0.28, x + w * 0.34, h + 0.18, z); },
  'quiosque-fundo': (m, x, z, w, d, h) => { m.caixa('#2f6fb3', w, h, d, x, h / 2, z); for (const i of [-1, 1]) m.tubo('#f5f0e2', 0.05, 0.05, 2.3, x + i * w * 0.47, 1.15, z, 0, 0, 0, 6); produtos(m, x, h, z, w * 0.8, d * 0.6, 0.2, 0.24); },
  banca: (m, x, z, w, d, h) => { m.caixa('#2f7d47', w, h, d * 0.7, x, h / 2, z + d * 0.15).caixa('#1f5f35', w + 0.3, 0.1, d + 0.2, x, h, z); for (const y of [0.45, 0.85, 1.25]) produtos(m, x, y, z - d * 0.22, w * 0.94, 0.12, 0.26, 0.32); },
};

/** Todos os móveis fixos do mapa, menos os que têm desenho próprio. Numa ladeira, cada um acompanha a inclinação do lugar. */
export function pintarMoveis(fixos: readonly Ret[], ignorar: ReadonlySet<string>, relevo: Relevo | null = null, extras: Record<string, Pintor> = {}): T.BufferGeometry {
  const m = new Molde();
  for (const r of fixos) {
    if (ignorar.has(r.nome)) continue;
    const pinta = PINTORES[r.nome] ?? extras[r.nome], y = r.base ?? 0, h = r.h - y, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2;
    // De pé, um poste continua a prumo; carro e barraca deitam com a rua.
    const cai = relevo && r.x1 - r.x0 > 1.2 ? Math.atan(relevo.inclinacao(x, z).x) : 0;
    if (y || cai) m.em(x, y, z, cai); const [px, pz] = y || cai ? [0, 0] : [x, z];
    if (pinta) pinta(m, px, pz, r.x1 - r.x0, r.z1 - r.z0, h); else m.caixa('#8c4f2b', r.x1 - r.x0, h, r.z1 - r.z0, px, h / 2, pz);
    m.em();
  }
  return m.geometria();
}
