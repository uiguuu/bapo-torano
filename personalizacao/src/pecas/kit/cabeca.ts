import * as T from 'three';
import { CAB, frenteCabeca, superficieCabeca } from '../../original/cena/modelos/medidas.ts';
import type { Aperto } from '../tipos.ts';
import { type Anel, deTriangulos } from './formas.ts';

/** Tudo que veste a cabeça é medido a partir da superfície dela. De dentro para fora: pele, óculos, cabelo, chapéu. */
export const CAMADA = { hastes: 0.014, cabelo: 0.032, chapeu: 0.056 } as const;

const curva = CAB.curva;
/** Meia largura e meia profundidade da cabeça na altura y, com folga. */
export function raioEm(y: number, folga = 0): [rx: number, rz: number] {
  const k = Math.max(0, 1 - Math.abs(y / CAB.y) ** curva) ** (1 / curva);
  return [CAB.x * k + folga, CAB.z * k + folga];
}
/** Anel que abraça a cabeça na altura y. */
export const cinta = (y: number, folga: number = CAMADA.chapeu): Anel => [y, ...raioEm(y, folga)];

/** Ponto na direção do azimute a (0 é a frente, positivo para a esquerda dele) e da elevação e, afastado da pele. */
export function naCabeca(a: number, e: number, folga = 0): [number, number, number] {
  const p = superficieCabeca(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), k = 1 + folga / Math.hypot(...p);
  return [p[0] * k, p[1] * k, p[2] * k];
}
/** Elevação em que a superfície fica na altura y. */
export function elevacao(a: number, y: number): number {
  let lo = -Math.PI / 2, hi = Math.PI / 2;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (naCabeca(a, m)[1] < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Curva simétrica por pontos [graus a partir da frente, valor]. */
export const porAngulo = (pontos: [number, number][]) => (a: number): number => {
  const g = Math.abs(T.MathUtils.euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI) * T.MathUtils.RAD2DEG;
  for (let i = 1; i < pontos.length; i++) if (g <= pontos[i][0]) { const [g0, v0] = pontos[i - 1], [g1, v1] = pontos[i]; return v0 + ((v1 - v0) * (g - g0)) / (g1 - g0); }
  return pontos[pontos.length - 1][1];
};

export interface Casca {
  lados: number; andares: number;
  /** Altura da borda de baixo em cada direção. */
  borda: (a: number) => number;
  /** Altura da borda de cima. Sem ela, fecha no topo da cabeça. */
  ate?: (a: number) => number;
  /** Espessura. t vai de 0, na borda, a 1, no topo. */
  grossura: (a: number, t: number, i: number) => number;
  /** Só um pedaço da volta, em radianos. Sem ele, dá a volta toda. */
  de?: number; a?: number;
}
/** Casca que acompanha a curva da cabeça. A borda dobra para dentro da pele, então não se vê o avesso. */
export function casca(c: Casca): T.BufferGeometry {
  const v: number[] = [], idx: number[] = [], { lados, andares } = c, inteira = c.de === undefined, colunas = inteira ? lados : lados + 1, total = andares + 1;
  const col = (i: number) => (inteira ? ((i + 0.5) / lados) * Math.PI * 2 : c.de! + ((c.a! - c.de!) * i) / lados);
  const linha = (r: number) => r * colunas, abre = !!c.ate;
  for (let r = -1; r <= andares + (abre ? 1 : 0); r++) for (let i = 0; i < colunas; i++) {
    const a = col(i), t = Math.min(1, Math.max(0, r / andares)), e0 = elevacao(a, c.borda(a)), e1 = c.ate ? elevacao(a, c.ate(a)) : Math.PI / 2;
    const ponta = !inteira && (i === 0 || i === lados);
    v.push(...naCabeca(a, e0 + (e1 - e0) * t, r < 0 || r > andares || ponta ? -0.012 : !abre && r === andares ? c.grossura(0, 1, 0) : c.grossura(a, t, i)));
  }
  const linhas = total + 1 + (abre ? 1 : 0);
  for (let r = 0; r < linhas - 1; r++) for (let i = 0; i < (inteira ? lados : lados); i++) {
    const a = linha(r) + i, b = linha(r) + ((i + 1) % colunas), A = a + colunas, B = b + colunas;
    if (!abre && r === linhas - 2) idx.push(a, b, A); else idx.push(a, b, A, b, B, A);
  }
  return deTriangulos(v, idx);
}

/** Altura em que um plano inclinado para o lado corta a cabeça na direção a. */
export function noPlano(a: number, y0: number, sobe: number): number {
  let lo = -Math.PI / 2, hi = Math.PI / 2;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, [x, y] = naCabeca(a, m); if (y < y0 + sobe * x) lo = m; else hi = m; }
  return naCabeca(a, lo)[1];
}

/** Profundidade do rosto, com relevo. Fora da cabeça, continua plana a partir da borda. */
export const rosto = (relevo: number) => (x: number, y: number) => frenteCabeca(Math.max(-0.4, Math.min(0.4, x)), Math.max(-0.36, Math.min(0.36, y))) + relevo;

/** Põe o chapéu na linha dele: feito em pé, inclina junto para cobrir mais a nuca que a testa. */
export function inclinado(ap: { frente: number; tras: number }): { y: number; rx: number } {
  return { y: (ap.frente + ap.tras) / 2, rx: -Math.atan2(ap.frente - ap.tras, CAB.z * 2) };
}

/** Corta os triângulos que cruzam um plano, sem mudar a forma. alto(v) dá a altura do ponto em relação ao plano. */
function fatiar(g: T.BufferGeometry, alto: (v: T.Vector3) => number): T.BufferGeometry {
  const nomes = Object.keys(g.attributes), de = nomes.map((n) => g.getAttribute(n)), para: number[][] = nomes.map(() => []), P = de[nomes.indexOf('position')], v = [0, 1, 2].map(() => new T.Vector3());
  /** Um vértice novo é a mistura de dois antigos. */
  const por = (a: number, b: number, t: number) => de.forEach((at, k) => { for (let c = 0; c < at.itemSize; c++) para[k].push(at.getComponent(a, c) * (1 - t) + at.getComponent(b, c) * t); });
  for (let i = 0; i < P.count; i += 3) {
    const h = v.map((x, k) => { const y = alto(x.fromBufferAttribute(P, i + k)); return Math.abs(y) < 1e-5 ? 1e-5 : y; }), s = h.map((y) => y > 0);
    if (s[0] === s[1] && s[1] === s[2]) { for (let k = 0; k < 3; k++) por(i + k, i + k, 0); continue; }
    const so = s[0] === s[1] ? 2 : s[1] === s[2] ? 0 : 1, a = i + so, b = i + ((so + 1) % 3), c = i + ((so + 2) % 3), tb = h[so] / (h[so] - h[(so + 1) % 3]), tc = h[so] / (h[so] - h[(so + 2) % 3]);
    por(a, a, 0); por(a, b, tb); por(a, c, tc);
    por(a, b, tb); por(b, b, 0); por(c, c, 0);
    por(a, b, tb); por(c, c, 0); por(a, c, tc);
  }
  const n = new T.BufferGeometry(); nomes.forEach((nome, k) => n.setAttribute(nome, new T.Float32BufferAttribute(para[k], de[k].itemSize)));
  return n;
}

/** Achata o cabelo onde o chapéu encosta. Vale para qualquer cabelo com qualquer chapéu: corta a malha na borda dele e só espreme o que está embaixo. */
export function apertar(g: T.BufferGeometry, ap: Aperto): T.BufferGeometry {
  const topo = ap.tipo === 'topo', alto = ap.alto ?? 0.1, FOLGA = 0.03, acima = (v: T.Vector3) => v.y - ap.tras - (ap.frente - ap.tras) * (v.z / CAB.z + 1) / 2;
  let n = fatiar(g, (v) => acima(v) + FOLGA); if (!topo) n = fatiar(n, (v) => acima(v) - alto - FOLGA);
  const p = n.getAttribute('position'), v = new T.Vector3(), u = new T.Vector3(), pele = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const y = acima(v), fora = topo ? -FOLGA - y : Math.max(-FOLGA - y, y - alto - FOLGA);
    const cabe = Math.max(0.02, 0.028 + fora * 0.9), r = v.length(); u.copy(v).normalize(); const limite = pele.set(...superficieCabeca(u.x, u.y, u.z)).length() + cabe;
    if (r > limite) p.setXYZ(i, u.x * limite, u.y * limite, u.z * limite);
  }
  n.computeVertexNormals();
  return n;
}
