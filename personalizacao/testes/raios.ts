import * as T from 'three';

/** Contas de raio e de corte usadas nas conferências de encaixe. */
export const DIRECOES: T.Vector3[] = Array.from({ length: 1800 }, (_, i) => { const y = 1 - (2 * i + 1) / 1800, a = i * 2.39996323, r = Math.sqrt(1 - y * y); return new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); });
export const tris = (g: T.BufferGeometry): Float32Array => (g.index ? g.toNonIndexed() : g).getAttribute('position').array as Float32Array;

/** Distância do raio até o triângulo que começa em i, ou -1. */
export function bate(o: T.Vector3, d: T.Vector3, p: Float32Array, i: number): number {
  const ax = p[i], ay = p[i + 1], az = p[i + 2], e1x = p[i + 3] - ax, e1y = p[i + 4] - ay, e1z = p[i + 5] - az, e2x = p[i + 6] - ax, e2y = p[i + 7] - ay, e2z = p[i + 8] - az;
  const hx = d.y * e2z - d.z * e2y, hy = d.z * e2x - d.x * e2z, hz = d.x * e2y - d.y * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-12) return -1;
  const f = 1 / det, sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < -1e-6 || u > 1 + 1e-6) return -1;
  const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d.x * qx + d.y * qy + d.z * qz); if (v < -1e-6 || u + v > 1 + 1e-6) return -1;
  return f * (e2x * qx + e2y * qy + e2z * qz);
}
const ORIGEM = new T.Vector3();
/** Para cada direção, a superfície mais distante do centro da cabeça. 0 onde não há nada. */
export function casco(g: T.BufferGeometry): Float32Array {
  const p = tris(g), r = new Float32Array(DIRECOES.length);
  DIRECOES.forEach((d, k) => { for (let i = 0; i < p.length; i += 9) { const t = bate(ORIGEM, d, p, i); if (t > r[k]) r[k] = t; } });
  return r;
}
/** Alguma aresta de a atravessa algum triângulo de b? Devolve quantas. As duas listas já no mesmo espaço. */
export function cortes(a: Float32Array, b: Float32Array): number {
  const ca = caixa(a), cb = caixa(b); if (!ca.intersectsBox(cb)) return 0;
  const o = new T.Vector3(), d = new T.Vector3(), perto: number[] = []; let n = 0;
  for (let i = 0; i < b.length; i += 9) if (dentro(b, i, ca)) perto.push(i);
  if (!perto.length) return 0;
  for (let i = 0; i < a.length; i += 9) { if (!dentro(a, i, cb)) continue; for (let k = 0; k < 9; k += 3) { const j = (k + 3) % 9; o.set(a[i + k], a[i + k + 1], a[i + k + 2]); d.set(a[i + j] - o.x, a[i + j + 1] - o.y, a[i + j + 2] - o.z); for (const t of perto) { const s = bate(o, d, b, t); if (s > 0 && s < 1) n++; } } }
  return n;
}
const caixa = (p: Float32Array) => new T.Box3().setFromArray(p);
function dentro(p: Float32Array, i: number, c: T.Box3): boolean {
  for (let k = 0; k < 3; k++) { const lo = Math.min(p[i + k], p[i + k + 3], p[i + k + 6]), hi = Math.max(p[i + k], p[i + k + 3], p[i + k + 6]); if (hi < c.min.getComponent(k) || lo > c.max.getComponent(k)) return false; }
  return true;
}
export function levar(p: Float32Array, m: T.Matrix4): Float32Array { const r = p.slice(), v = new T.Vector3(); for (let i = 0; i < r.length; i += 3) { v.set(r[i], r[i + 1], r[i + 2]).applyMatrix4(m); r[i] = v.x; r[i + 1] = v.y; r[i + 2] = v.z; } return r; }
