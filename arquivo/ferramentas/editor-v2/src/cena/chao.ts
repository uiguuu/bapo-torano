import * as T from 'three';
import { pegada, retDoTerreno } from '../modelo/geometria.ts';
import { ehMancha, manchasDoChao } from '../modelo/manchas.ts';
import { fiosDaMancha, meiosFios, riscosDaRua, riscosDaVia } from '../modelo/pintura.ts';
import { quadra, subtrair, type P } from '../modelo/poligonos.ts';
import type { Calcada, Cruzamento, Mapa, Ret, Rua, Via } from '../modelo/tipos.ts';
import { forrar, fundacoes, fundoDoMapa, terrenoEmRelevo } from './forro.ts';
import { malha, MATERIAL, Molde } from './molde.ts';
import { pisoDaCalcada, pisoDaRua, pisoDoTerreno, type Piso } from './texturas.ts';

/** Tudo que é chão: a base de madeira da maquete, terreno, ruas, calçadas, meio-fio e riscos. Asfalto fica um dedo abaixo da calçada, como no jogo. */
export const ALTURA_RUA = -0.05, ALTURA_TERRENO = -0.06, TERRENO_EM_RELEVO = -0.09;
export type Chao = Rua | Calcada | Via | Cruzamento;
export const ehDoChao = (i: { tipo: string }): i is Chao => i.tipo === 'rua' || i.tipo === 'calcada' || i.tipo === 'via' || i.tipo === 'cruzamento';

const TEXTURAS = new WeakMap<HTMLCanvasElement, T.MeshStandardMaterial>();
function material(p: Piso): T.MeshStandardMaterial {
  let m = TEXTURAS.get(p.imagem);
  if (!m) { const t = new T.CanvasTexture(p.imagem); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; m = new T.MeshStandardMaterial({ map: t, roughness: 0.9 }); TEXTURAS.set(p.imagem, m); }
  return m;
}
/** Terreno empurrado para trás na conta de profundidade: na ladeira, ele não fura a rua que passa por cima. */
const FUNDO = new WeakMap<T.Material, T.Material>();
const atras = (m: T.MeshStandardMaterial): T.Material => { let f = FUNDO.get(m); if (!f) { f = m.clone(); Object.assign(f, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }); FUNDO.set(m, f); } return f; };

const pisoDe = (i: Chao, classe: 'rua' | 'calcada'): Piso => (classe === 'rua' ? pisoDaRua(i.tipo === 'rua' || i.tipo === 'cruzamento' || (i.tipo === 'via' && i.classe === 'rua') ? (i.piso as Rua['piso']) : 'asfalto') : pisoDaCalcada(i.tipo === 'calcada' || (i.tipo === 'via' && i.classe === 'calcada') ? (i.piso as Calcada['piso']) : 'ondas'));
/** Placas de um item, uma por tipo de piso. O desenho segue o mapa, não a peça: duas ruas que se cruzam emendam. */
function placas(i: Chao, mapa: Mapa, dy: number, menos: readonly (readonly P[])[] = []): T.Mesh[] {
  const saida: T.Mesh[] = [];
  for (const classe of ['rua', 'calcada'] as const) {
    let polis: (readonly P[])[] = manchasDoChao(i).filter((m) => m.classe === classe).map((m) => m.poli); for (const f of menos) polis = polis.flatMap((p) => subtrair(p, f)); if (!polis.length) continue;
    const piso = pisoDe(i, classe), m = new T.Mesh(forrar(polis, dy + (classe === 'rua' ? ALTURA_RUA : 0), piso.metros, mapa.terreno), material(piso)); m.receiveShadow = true; m.userData.item = i.id; saida.push(m);
  }
  return saida;
}

export function desenharChao(mapa: Mapa): T.Group {
  const g = new T.Group(), t = retDoTerreno(mapa), w = t.x1 - t.x0, d = t.z1 - t.z0, m = new Molde(), { relevo } = mapa.terreno, y0 = fundoDoMapa(mapa.terreno), piso = pisoDoTerreno(mapa.terreno.piso);
  m.macia('#5a3a2a', w + 0.9, 0.7, d + 0.9, 0.12, 0, y0 - 0.62, 0).caixa('#7a5138', w + 0.4, 0.24, d + 0.4, 0, y0 - 0.19, 0); fundacoes(m, mapa);
  if (relevo) g.add(terrenoEmRelevo(m, mapa, TERRENO_EM_RELEVO, piso.metros, [atras(material(piso)), atras(material(pisoDoTerreno('terra')))]));
  else { const p = new T.Mesh(forrar([quadra(t)], ALTURA_TERRENO, piso.metros, mapa.terreno), material(piso)); p.receiveShadow = true; g.add(p); }
  let n = 0; const itens = mapa.itens.filter(ehDoChao), cruzamentos = itens.filter((i) => i.tipo === 'cruzamento'), dele = (i: Cruzamento) => quadra(pegada(i, mapa)), menos = cruzamentos.map(dele);
  /** Tinta e meio-fio. No plano, caixas finas como na V1; na ladeira, faixas que acompanham o chão. */
  const tinta = (r: Ret, c: string, alto: number, y: number) => { if (relevo) m.por(forrar([quadra(r)], y + alto / 2, [1, 1], mapa.terreno), c); else m.caixa(c, r.x1 - r.x0, alto, r.z1 - r.z0, (r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2); };
  const passo = () => (n++ % 50) * 1e-4;
  for (const i of itens) if (i.tipo === 'rua') g.add(...placas(i, mapa, passo(), menos));
  for (const i of itens) if (i.tipo === 'via') { g.add(...placas(i, mapa, passo(), menos)); }
  for (const i of itens) if (i.tipo === 'calcada') { const y = passo(); g.add(...placas(i, mapa, y, menos)); if (!relevo && !menos.length) tinta(pegada(i, mapa), '#b9ae9c', 0.055, y - 0.0285); }
  for (const i of cruzamentos) g.add(...placas(i, mapa, 0.006));
  const pintar = (polis: readonly (readonly P[])[], c: string, y: number, corta = true) => { let q = polis; if (corta) for (const f of menos) q = q.flatMap((p) => subtrair(p, f)); if (q.length) m.por(forrar(q, y, [1, 1], mapa.terreno), c); };
  for (const r of meiosFios(mapa)) if (menos.length) pintar([quadra(r)], '#d8d1c3', 0.007); else tinta(r, '#d8d1c3', 0.06, -0.024);
  for (const r of riscosDaRua(mapa)) if (menos.length) pintar([quadra(r)], '#f5cf5b', ALTURA_RUA + 0.014); else tinta(r, '#f5cf5b', 0.01, ALTURA_RUA + 0.009);
  for (const i of itens) if (ehMancha(i)) { const c = i.tipo === 'cruzamento'; pintar(fiosDaMancha(i), '#d8d1c3', c ? 0.014 : 0.009, !c); if (i.tipo === 'via') pintar(riscosDaVia(i, mapa), '#f5cf5b', ALTURA_RUA + 0.014); else pintar(listrasDaFaixa(i), '#f3efe4', ALTURA_RUA + 0.022, false); }
  if (!m.vazio) g.add(malha(m.geometria(), MATERIAL)); return g;
}
/** Listras brancas das faixas de um cruzamento, ao longo do sentido da rua. */
export function listrasDaFaixa(c: Cruzamento): P[][] {
  return manchasDoChao(c).filter((m) => m.classe === 'faixa').flatMap(({ poli: [a, b, , d] }) => {
    const u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(d[0] - a[0], d[1] - a[1]), [p, q, w] = u >= v ? [b, d, u] : [d, b, v], n = Math.max(2, Math.floor(w / 0.9)), em = (s: number, t: number): P => [a[0] + (p[0] - a[0]) * s + (q[0] - a[0]) * t, a[1] + (p[1] - a[1]) * s + (q[1] - a[1]) * t];
    return Array.from({ length: n }, (_, k): P[] => { const s0 = (k + 0.22) / n, s1 = (k + 0.78) / n; return [em(s0, 0.06), em(s1, 0.06), em(s1, 0.94), em(s0, 0.94)]; });
  });
}
/** Um pedaço de chão sozinho, para mostrar antes de pôr. Fica um dedo acima do que já existe. */
export function placaDoItem(i: Chao, mapa: Mapa): T.Group { const g = new T.Group(); g.add(...placas(i, mapa, i.tipo === 'rua' ? 0.08 : 0.03 + (i.tipo === 'calcada' ? 0 : 0.05))); return g; }
