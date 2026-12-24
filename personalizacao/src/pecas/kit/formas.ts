import * as T from 'three';
import type { Tinta } from './costura.ts';

/** Formas de base: anéis empilhados, placas recortadas e tubos. Sempre com poucas faces. */

export type Anel = [y: number, rx: number, rz: number, cx?: number, cz?: number];

export function deTriangulos(v: number[], idx: number[]): T.BufferGeometry {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  return g;
}

/** Tubo de seção poligonal, de baixo para cima, com os lados no mesmo ângulo dos do corpo. É por isso que a roupa acompanha as facetas dele sem furar. */
export function aneis(lista: readonly Anel[], lados: number, fecha: { baixo?: boolean; cima?: boolean } = {}): T.BufferGeometry {
  const v: number[] = [], idx: number[] = [], n = lista.length;
  for (const [y, rx, rz, cx = 0, cz = 0] of lista) for (let i = 0; i < lados; i++) {
    const a = ((i + 0.5) / lados) * Math.PI * 2;
    v.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz);
  }
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < lados; i++) {
    const a = r * lados + i, b = r * lados + ((i + 1) % lados);
    idx.push(a, b, a + lados, b, b + lados, a + lados);
  }
  for (let i = 1; i < lados - 1; i++) { if (fecha.baixo) idx.push(0, i + 1, i); if (fecha.cima) { const t = (n - 1) * lados; idx.push(t, t + i, t + i + 1); } }
  return deTriangulos(v, idx);
}
/** Pinta um tubo por andar e por lado. O lado 0 começa logo à esquerda da frente; com 8 lados, o 7 é a face da frente. */
export const porAnel = (lados: number, cor: (andar: number, lado: number) => Tinta) => (t: number): Tinta => cor(Math.floor(t / 2 / lados), Math.floor(t / 2) % lados);

export type Ponto = [x: number, y: number];
/** Repete os pontos do outro lado, para desenhar só metade de uma forma simétrica. */
export const espelhado = (metade: Ponto[]): Ponto[] => [...metade, ...metade.filter(([x]) => x !== 0).reverse().map(([x, y]): Ponto => [-x, y])];
export function roda(rx: number, ry: number, n: number, giro = 0): Ponto[] {
  return Array.from({ length: n }, (_, i) => { const a = giro + ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(a) * rx, Math.cos(a) * ry]; });
}

/** Placa recortada com espessura. z(x, y) diz a profundidade da frente em cada ponto; o verso fica fundo para trás. Contorno em qualquer sentido. */
export function placa(contorno: Ponto[], z: (x: number, y: number) => number, fundo: number, verso = false): T.BufferGeometry {
  const c = horario(contorno) ? [...contorno].reverse() : contorno, n = c.length, v: number[] = [], idx: number[] = [];
  for (const [x, y] of c) v.push(x, y, z(x, y));
  for (const [x, y] of c) v.push(x, y, z(x, y) - fundo);
  for (const [a, b, d] of T.ShapeUtils.triangulateShape(c.map(([x, y]) => new T.Vector2(x, y)), [])) { idx.push(a, b, d); if (verso) idx.push(a + n, d + n, b + n); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, i + n, j, j, i + n, j + n); }
  return deTriangulos(v, idx);
}
/** Moldura entre dois contornos com o mesmo número de pontos. */
export function moldura(fora: Ponto[], dentro: Ponto[], z: (x: number, y: number) => number, fundo: number): T.BufferGeometry {
  if (horario(fora)) { fora = [...fora].reverse(); dentro = [...dentro].reverse(); }
  const n = fora.length, v: number[] = [], idx: number[] = [];
  for (const atras of [0, fundo]) for (const c of [fora, dentro]) for (const [x, y] of c) v.push(x, y, z(x, y) - atras);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, f = [i, j], d = [i + n, j + n], F = [i + 2 * n, j + 2 * n], D = [i + 3 * n, j + 3 * n];
    idx.push(f[0], f[1], d[0], f[1], d[1], d[0], f[0], F[0], f[1], f[1], F[0], F[1], d[0], d[1], D[0], d[1], D[1], D[0]);
  }
  return deTriangulos(v, idx);
}
const horario = (c: Ponto[]) => c.reduce((s, [x, y], i) => { const [a, b] = c[(i + 1) % c.length]; return s + x * b - a * y; }, 0) < 0;

/** Tubo fino por uma lista de pontos, com quinas. raio pode variar ao longo do caminho. */
export function cordao(pontos: [number, number, number][], raio: number | ((t: number) => number), lados = 4, fecha = true): T.BufferGeometry {
  const v: number[] = [], idx: number[] = [], n = pontos.length, P = pontos.map((p) => new T.Vector3(...p)), cima = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const d = new T.Vector3().subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    if (i === 0) cima.set(0, 1, 0).addScaledVector(d, -d.y); else cima.addScaledVector(d, -cima.dot(d));
    if (cima.lengthSq() < 1e-4) cima.set(1, 0, 0).addScaledVector(d, -d.x); cima.normalize();
    const l = new T.Vector3().crossVectors(d, cima), r = typeof raio === 'number' ? raio : raio(i / (n - 1));
    for (let k = 0; k < lados; k++) { const a = ((k + 0.5) / lados) * Math.PI * 2; v.push(...P[i].clone().addScaledVector(l, Math.cos(a) * r).addScaledVector(cima, Math.sin(a) * r).toArray()); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + ((k + 1) % lados); idx.push(a, b, a + lados, b, b + lados, a + lados); }
  if (fecha) for (let k = 1; k < lados - 1; k++) { idx.push(0, k + 1, k); const t = (n - 1) * lados; idx.push(t, t + k, t + k + 1); }
  return deTriangulos(v, idx);
}
