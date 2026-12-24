import * as T from 'three';
import { FACETADO } from '../do-jogo/cena/modelos/facetado.ts';
import { MAT, Molde } from '../do-jogo/cena/malha.ts';

/** O desenho de cada modelo. As medidas batem com as formas de colisão em fisica/objetos.ts, boneco.ts e carro.ts. */
interface Forma { geo: T.BufferGeometry; mat: T.Material; sombra?: boolean; dono?: number }
const facetar = (g: T.BufferGeometry): T.BufferGeometry => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
/** Caixa de quinas chanfradas, com poucas faces. É o que tira o ar de cubinho. */
export function chanfrada(w: number, h: number, d: number, c: number): T.BufferGeometry {
  const v: number[] = [], x = w / 2, y = h / 2, z = d / 2, p = (a: number, b: number, e: number, k: 0 | 1 | 2): T.Vector3 => new T.Vector3(a * (x - (k === 0 ? 0 : c)), b * (y - (k === 1 ? 0 : c)), e * (z - (k === 2 ? 0 : c)));
  const tri = (a: T.Vector3, b: T.Vector3, e: T.Vector3) => { const n = b.clone().sub(a).cross(e.clone().sub(a)), m = a.clone().add(b).add(e); for (const q of n.dot(m) > 0 ? [a, b, e] : [a, e, b]) v.push(q.x, q.y, q.z); };
  const quad = (a: T.Vector3, b: T.Vector3, e: T.Vector3, f: T.Vector3) => { tri(a, b, e); tri(a, e, f); };
  for (const s of [-1, 1]) {
    quad(p(s, -1, -1, 0), p(s, 1, -1, 0), p(s, 1, 1, 0), p(s, -1, 1, 0)); quad(p(-1, s, -1, 1), p(1, s, -1, 1), p(1, s, 1, 1), p(-1, s, 1, 1)); quad(p(-1, -1, s, 2), p(1, -1, s, 2), p(1, 1, s, 2), p(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      quad(p(s, t, -1, 0), p(s, t, 1, 0), p(s, t, 1, 1), p(s, t, -1, 1)); quad(p(s, -1, t, 0), p(s, 1, t, 0), p(s, 1, t, 2), p(s, -1, t, 2)); quad(p(-1, s, t, 1), p(1, s, t, 1), p(1, s, t, 2), p(-1, s, t, 2));
      for (const u of [-1, 1]) tri(p(s, t, u, 0), p(s, t, u, 1), p(s, t, u, 2));
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const tubo = (r0: number, r1: number, h: number, n: number) => facetar(new T.CylinderGeometry(r0, r1, h, n));
const B = '#ffffff';

const FABRICA: Record<string, () => T.BufferGeometry> = {
  bloco: () => new Molde().por(new T.BoxGeometry(1, 1, 1), B).geometria(),
  plano: () => new Molde().por(new T.BoxGeometry(1, 1, 1), B).geometria(),
  caixote: () => {
    const m = new Molde().por(chanfrada(0.5, 0.5, 0.5, 0.02), '#b06f3a'), t = '#d39a5c';
    for (const a of [-1, 1]) for (const b of [-1, 1]) { m.caixa(t, 0.54, 0.08, 0.08, 0, a * 0.23, b * 0.23).caixa(t, 0.08, 0.54, 0.08, a * 0.23, 0, b * 0.23).caixa(t, 0.08, 0.08, 0.54, a * 0.23, b * 0.23, 0); }
    for (const s of [-1, 1]) m.caixa('#c48748', 0.58, 0.07, 0.02, 0, 0, s * 0.257, 0, 0, 0.78).caixa('#c48748', 0.02, 0.07, 0.58, s * 0.257, 0, 0, 0.78);
    return m.geometria();
  },
  engradado: () => {
    const m = new Molde().por(chanfrada(0.48, 0.04, 0.36, 0.012), '#e8e8e8', 0, -0.15), esc = '#d2d2d2';
    for (const s of [-1, 1]) m.caixa(B, 0.5, 0.09, 0.03, 0, 0.125, s * 0.175).caixa(B, 0.5, 0.08, 0.03, 0, -0.11, s * 0.175).caixa(B, 0.03, 0.09, 0.32, s * 0.235, 0.125, 0).caixa(B, 0.03, 0.08, 0.32, s * 0.235, -0.11, 0);
    for (const x of [-0.23, 0, 0.23]) for (const s of [-1, 1]) m.caixa(esc, 0.045, 0.3, 0.035, x, 0, s * 0.174);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.por(tubo(0.02, 0.05, 0.24, 6), '#6b4a24', (i - 1) * 0.15, 0.02, (j - 0.5) * 0.15);
    return m.geometria();
  },
  papelao: () => new Molde().por(chanfrada(0.44, 0.34, 0.34, 0.012), '#cf9f66').caixa('#ead0a4', 0.445, 0.02, 0.07, 0, 0.163, 0).caixa('#ead0a4', 0.445, 0.12, 0.07, 0, 0.12, 0).geometria(),
  pacote: () => new Molde().por(chanfrada(0.13, 0.2, 0.1, 0.014), B).caixa('#fff6e0', 0.09, 0.07, 0.104, 0, 0.015, 0).geometria(),
  lata: () => new Molde().por(tubo(0.06, 0.06, 0.13, 8), B).por(tubo(0.05, 0.06, 0.016, 8), '#dfe5ea', 0, 0.072).por(tubo(0.06, 0.05, 0.016, 8), '#dfe5ea', 0, -0.072).geometria(),
  garrafa: () => new Molde().por(tubo(0.05, 0.05, 0.17, 7), B, 0, -0.065).por(tubo(0.018, 0.05, 0.07, 7), B, 0, 0.055).por(tubo(0.018, 0.018, 0.05, 6), B, 0, 0.11).por(tubo(0.022, 0.022, 0.02, 6), '#e9c04a', 0, 0.142).por(tubo(0.052, 0.052, 0.07, 7), '#fff3dc', 0, -0.06).geometria(),
  barril: () => {
    const m = new Molde();
    for (const [y, a, b, h] of [[-0.27, 0.29, 0.245, 0.26], [0, 0.29, 0.29, 0.28], [0.27, 0.245, 0.29, 0.26]] as const) m.por(tubo(a, b, h, 10), B, 0, y);
    for (const y of [-0.28, -0.13, 0.13, 0.28]) m.por(tubo(0.292, 0.292, 0.045, 10), '#7c7f86', 0, y);
    return m.geometria();
  },
  pneu: () => new Molde().por(facetar(new T.TorusGeometry(0.2, 0.1, 6, 12)), '#33323a', 0, 0, 0, Math.PI / 2).geometria(),
  botijao: () => new Molde().por(tubo(0.2, 0.2, 0.32, 10), '#3f7fd0', 0, -0.04).por(tubo(0.12, 0.2, 0.09, 10), '#4b8bdb', 0, 0.165).por(tubo(0.2, 0.14, 0.07, 10), '#3672c0', 0, -0.235).por(tubo(0.14, 0.14, 0.03, 10), '#2f63c9', 0, -0.285).por(tubo(0.12, 0.12, 0.09, 8), '#2f63c9', 0, 0.25).por(tubo(0.045, 0.045, 0.05, 6), '#e0a02c', 0, 0.3).geometria(),
  mesa: () => { const m = new Molde().por(chanfrada(1, 0.06, 0.8, 0.015), '#c98248', 0, 0.33).caixa('#8c4f2b', 0.86, 0.06, 0.62, 0, 0.27, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) m.caixa('#8c4f2b', 0.07, 0.66, 0.07, i * 0.43, -0.03, j * 0.33); return m.geometria(); },
  cadeira: () => { const m = new Molde().por(chanfrada(0.4, 0.05, 0.4, 0.015), B); for (const x of [-0.13, 0, 0.13]) m.caixa(B, 0.08, 0.32, 0.03, x, 0.22, -0.19); m.por(chanfrada(0.4, 0.08, 0.045, 0.012), B, 0, 0.4, -0.19); for (const i of [-1, 1]) for (const j of [-1, 1]) m.caixa('#ececec', 0.05, 0.38, 0.05, i * 0.18, -0.21, j * 0.18); return m.geometria(); },
  gondola: () => {
    const m = new Molde().por(chanfrada(0.3, 0.12, 2, 0.02), B, 0, -0.74).caixa('#efe6d6', 0.05, 1.48, 1.98, 0, 0.06, 0).por(chanfrada(0.16, 0.08, 2, 0.015), B, 0, 0.8);
    for (const [y, w] of [[-0.26, 0.41], [0.22, 0.4]]) { m.caixa('#f5efe0', w, 0.03, 1.96, 0, y, 0); for (const s of [-1, 1]) m.caixa(B, 0.02, 0.055, 1.96, s * w / 2, y, 0); }
    return m.geometria();
  },
  caixadagua: () => new Molde().por(tubo(0.55, 0.47, 0.62, 12), '#3f8fd8', 0, -0.11).por(tubo(0.58, 0.58, 0.07, 12), '#2f74bd', 0, 0.22).por(tubo(0.2, 0.56, 0.16, 12), '#56a2e4', 0, 0.33).geometria(),
  bola: () => new Molde().por(facetar(new T.IcosahedronGeometry(0.42, 1)), '#454a55').por(tubo(0.08, 0.1, 0.08, 6), '#2f333c', 0, 0.41).geometria(),
  'carro-roda': () => new Molde().por(tubo(0.27, 0.27, 0.2, 10), '#26262c', 0, 0, 0, Math.PI / 2).por(tubo(0.13, 0.13, 0.215, 8), '#d8dde2', 0, 0, 0, Math.PI / 2).geometria(),
  'carro-capo': () => new Molde().por(chanfrada(1.1, 0.07, 1.5, 0.025), B).caixa('#fff3e0', 1, 0.012, 0.28, 0, 0.038, 0).geometria(),
  'carro-tampa': () => new Molde().por(chanfrada(0.64, 0.07, 1.5, 0.025), B).caixa('#fff3e0', 0.56, 0.012, 0.28, 0, 0.038, 0).geometria(),
  'carro-porta': () => new Molde().por(chanfrada(1.2, 0.3, 0.06, 0.018), B).caixa('#d8dde2', 0.16, 0.035, 0.09, 0.3, 0.07, 0).geometria(),
  'carro-parachoque': () => new Molde().por(chanfrada(0.1, 0.12, 1.56, 0.025), B).geometria(),
  'carro-parabrisa': () => { const m = new Molde().caixa('#e8edf0', 0.05, 0.05, 1.42, 0, 0.19, 0).caixa('#bfe3ea', 0.025, 0.08, 1.36, 0, -0.15, 0); for (const s of [-1, 1]) m.caixa('#e8edf0', 0.05, 0.4, 0.05, 0, 0, s * 0.69); return m.geometria(); },
};

/** Lataria sem as peças que se soltam. A cor vem pronta porque cada carro tem a própria malha, que amassa. */
export function lataria(cor: string): T.BufferGeometry {
  const F = '#3a2f36', E = '#f0dcb4', P = '#26262c', m = new Molde(), sub = (g: T.BufferGeometry) => g;
  m.por(sub(facetar(new T.BoxGeometry(3.6, 0.3, 1.56, 10, 2, 4))), cor, 0, 0.45, 0).caixa(F, 1.84, 0.04, 1.34, -0.22, 0.61, 0);
  m.por(facetar(new T.BoxGeometry(1.12, 0.28, 1.54, 4, 2, 4)), cor, 1.24, 0.73, 0).por(facetar(new T.BoxGeometry(0.66, 0.26, 1.54, 3, 2, 4)), cor, -1.47, 0.73, 0);
  for (const s of [-1, 1]) {
    m.caixa(P, 1.9, 0.07, 0.07, -0.2, 0.62, s * 0.72);
    for (const x of [0.06, -0.86]) m.por(chanfrada(0.13, 0.36, 0.52, 0.03), E, x - 0.1, 0.82, s * 0.37).por(chanfrada(0.42, 0.1, 0.52, 0.025), E, x + 0.16, 0.65, s * 0.37);
    m.caixa('#fff1c2', 0.05, 0.13, 0.22, 1.8, 0.68, s * 0.52).caixa('#c8362a', 0.05, 0.13, 0.2, -1.8, 0.68, s * 0.52);
    for (const x of [-1.116, 1.116]) m.caixa(P, 0.62, 0.2, 0.02, x, 0.38, s * 0.785);
  }
  m.caixa(P, 0.16, 0.12, 1.3, 0.62, 0.84, 0).por(tubo(0.16, 0.16, 0.03, 10), P, 0.5, 0.93, -0.37, 0, 0, 1.15);
  return m.geometria();
}

const prontas = new Map<string, Forma>();
export function forma(modelo: string): Forma {
  let f = prontas.get(modelo); if (f) return f;
  if (modelo.startsWith('bapinho-')) {
    const p = FACETADO.criar(), nomes = { cabeca: p.cabeca, 'olhos-abertos': p.olhosAbertos, 'olhos-fechados': p.olhosFechados, tronco: p.tronco, bracoE: p.bracoE, bracoD: p.bracoD, perna: p.perna };
    for (const [n, geo] of Object.entries(nomes)) prontas.set(`bapinho-${n}`, { geo, mat: FACETADO.material, sombra: !n.startsWith('olhos'), dono: n.startsWith('olhos') ? undefined : n === 'perna' ? 2 : 1 });
  } else prontas.set(modelo, { geo: FABRICA[modelo](), mat: MAT, sombra: modelo !== 'plano' });
  return prontas.get(modelo)!;
}
