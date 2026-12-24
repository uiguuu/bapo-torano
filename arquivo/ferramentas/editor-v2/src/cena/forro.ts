import * as T from 'three';
import { alturasDe } from '../modelo/alturas.ts';
import { caixaDosPontos } from '../modelo/manchas.ts';
import { quadra, recortar, type P } from '../modelo/poligonos.ts';
import { alturaDoTerreno, extremos, xDaColuna, zDaLinha } from '../modelo/relevo.ts';
import type { Mapa, Ret, Terreno } from '../modelo/tipos.ts';
import { Molde } from './molde.ts';

/** Cor da terra cortada, na borda do mapa e nos barrancos ao lado das construções. */
const TERRA = '#8a5f3e', PEDRA = '#a59b8c';

/** Polígonos convexos deitados no chão. Com relevo, são cortados pela grade dele e acompanham a ladeira. */
export function forrar(polis: readonly (readonly P[])[], dy: number, metros: readonly [number, number], t: Terreno): T.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], r = t.relevo;
  const ponto = ([x, z]: P) => {
    pos.push(x, (r ? alturaDoTerreno(t, x, z) : 0) + dy, z); uv.push(x / metros[0], -z / metros[1]);
    if (r) { const n = normal(t, x, z); nor.push(n.x, n.y, n.z); } else nor.push(0, 1, 0);
  };
  const leque = (p: readonly P[]) => { for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[0], p[i], p[i + 1]], s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(s) < 1e-9) continue; for (const q of s < 0 ? [a, b, c] : [a, c, b]) ponto(q); } };
  for (const p of polis) {
    if (!r) { leque(p); continue; }
    const c = caixaDosPontos(p), i0 = Math.max(0, Math.floor((c.x0 / t.largura + 0.5) * (r.colunas - 1))), i1 = Math.min(r.colunas - 2, Math.floor((c.x1 / t.largura + 0.5) * (r.colunas - 1))), j0 = Math.max(0, Math.floor((c.z0 / t.profundidade + 0.5) * (r.linhas - 1))), j1 = Math.min(r.linhas - 2, Math.floor((c.z1 / t.profundidade + 0.5) * (r.linhas - 1)));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) leque(recortar(p, quadra({ x0: xDaColuna(t, r, i), x1: xDaColuna(t, r, i + 1), z0: zDaLinha(t, r, j), z1: zDaLinha(t, r, j + 1) })));
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}
export function normal(t: Terreno, x: number, z: number, d = 0.4): T.Vector3 { return new T.Vector3(alturaDoTerreno(t, x - d, z) - alturaDoTerreno(t, x + d, z), 2 * d, alturaDoTerreno(t, x, z - d) - alturaDoTerreno(t, x, z + d)).normalize(); }

/** Onde o terreno é cortado: embaixo das construções e das escadas da rua. */
function cortes(mapa: Mapa): { r: Ret; y: number }[] {
  const a = alturasDe(mapa), saida = a.plataformas.map((p) => ({ r: p.r, y: p.base }));
  for (const i of mapa.itens) if (i.tipo === 'ligacao' && !i.andar && !a.plataformaEm(i.x, i.z)) { const g = i.giro % 2, w = (g ? i.profundidade : i.largura) / 2, d = (g ? i.largura : i.profundidade) / 2, y = a.de(i); saida.push({ r: { x0: i.x - w, x1: i.x + w, z0: i.z - d, z1: i.z + d }, y }); }
  return saida;
}
/** Parede de terra ou de pedra entre duas alturas, seguindo um segmento. */
function cortina(m: Molde, a: P, b: P, cima: (x: number, z: number) => number, baixo: (x: number, z: number) => number, cor: string): void {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))), pos: number[] = [];
  for (let k = 0; k < n; k++) {
    const [p, q] = [k / n, (k + 1) / n].map((u): P => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]), c0 = cima(...p), c1 = cima(...q), b0 = Math.min(c0, baixo(...p)), b1 = Math.min(c1, baixo(...q)); if (c0 - b0 < 0.005 && c1 - b1 < 0.005) continue;
    const A = [p[0], c0, p[1]], B = [q[0], c1, q[1]], C = [q[0], b1, q[1]], D = [p[0], b0, p[1]]; for (const v of [A, B, C, A, C, D, A, C, B, A, D, C]) pos.push(...v);
  }
  if (!pos.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); m.por(g, cor);
}
const lados = (r: Ret): [P, P][] => { const q = quadra(r); return q.map((p, i) => [p, q[(i + 1) % 4]]); };

/** Fundo de pedra embaixo de construção que ficou acima do chão. */
export function fundacoes(m: Molde, mapa: Mapa): void {
  for (const p of alturasDe(mapa).plataformas) {
    let y = Infinity; const { r } = p; for (const [a, b] of lados(r)) for (let k = 0; k <= 8; k++) y = Math.min(y, alturaDoTerreno(mapa.terreno, a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8));
    if (p.base - y > 0.02) m.caixa(PEDRA, r.x1 - r.x0 - 0.02, p.base - y + 0.25, r.z1 - r.z0 - 0.02, (r.x0 + r.x1) / 2, (p.base + y - 0.25) / 2 - 0.012, (r.z0 + r.z1) / 2);
  }
}
/** O terreno com relevo: a superfície com o que é cortado, e as paredes de terra. materiais: o piso escolhido e a terra dos barrancos. */
export function terrenoEmRelevo(m: Molde, mapa: Mapa, dy: number, metros: readonly [number, number], materiais: [T.Material, T.Material]): T.Mesh {
  const t = mapa.terreno, r = t.relevo!, furos = cortes(mapa), W = t.largura / 2, D = t.profundidade / 2, dentro = (v: number, l: number) => v > -l + 1e-6 && v < l - 1e-6;
  const linhas = (n: number, de: (i: number) => number, mais: number[]) => [...new Set([...Array.from({ length: n }, (_, i) => de(i)), ...mais].map((v) => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);
  const xs = linhas(r.colunas, (i) => xDaColuna(t, r, i), furos.flatMap((f) => [f.r.x0, f.r.x1]).filter((v) => dentro(v, W))), zs = linhas(r.linhas, (j) => zDaLinha(t, r, j), furos.flatMap((f) => [f.r.z0, f.r.z1]).filter((v) => dentro(v, D)));
  const pos = new Float32Array(xs.length * zs.length * 3), nor = new Float32Array(pos.length), uv = new Float32Array(xs.length * zs.length * 2), ys = new Float32Array(xs.length * zs.length), n = new T.Vector3();
  zs.forEach((z, j) => xs.forEach((x, i) => { const k = j * xs.length + i, y = alturaDoTerreno(t, x, z); ys[k] = y; pos.set([x, y + dy, z], k * 3); n.copy(normal(t, x, z)).toArray(nor, k * 3); uv.set([x / metros[0], -z / metros[1]], k * 2); }));
  const suave: number[] = [], ingreme: number[] = [];
  for (let j = 0; j < zs.length - 1; j++) { const cz = (zs[j] + zs[j + 1]) / 2, linha = furos.filter((f) => cz > f.r.z0 && cz < f.r.z1); for (let i = 0; i < xs.length - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2; if (linha.some((f) => cx > f.r.x0 && cx < f.r.x1)) continue;
    const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1, sobe = Math.hypot((ys[b] - ys[a]) / (xs[i + 1] - xs[i]), (ys[c] - ys[a]) / (zs[j + 1] - zs[j])); (sobe > 0.62 ? ingreme : suave).push(a, c, b, b, c, d);
  } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex([...suave, ...ingreme].length > 200_000 ? new T.BufferAttribute(Uint32Array.from(suave.concat(ingreme)), 1) : suave.concat(ingreme)); g.addGroup(0, suave.length, 0); g.addGroup(suave.length, ingreme.length, 1);
  const cima = (x: number, z: number) => alturaDoTerreno(t, x, z) + dy, fundo = fundoDoMapa(t);
  for (const f of furos) for (const [a, b] of lados(f.r)) cortina(m, a, b, cima, () => f.y - 0.05, TERRA);
  for (const [a, b] of lados({ x0: -W, x1: W, z0: -D, z1: D })) cortina(m, a, b, cima, () => fundo, TERRA);
  const malha = new T.Mesh(g, materiais); malha.receiveShadow = malha.castShadow = true; return malha;
}
/** Onde a base da maquete começa. */
export const fundoDoMapa = (t: Terreno): number => (t.relevo ? Math.min(0, extremos(t)[0]) - 0.3 : 0);
