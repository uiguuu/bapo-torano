export interface V3 { x: number; y: number; z: number }
export interface Q4 { x: number; y: number; z: number; w: number }
export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const UM: Readonly<Q4> = { x: 0, y: 0, z: 0, w: 1 };
export const mais = (a: V3, b: V3, k = 1): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
export const menos = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const vezes = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const ponto = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cruz = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const tam = (a: V3): number => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
export const dist = (a: V3, b: V3): number => tam(menos(a, b));
export const unit = (a: V3): V3 => { const t = tam(a); return t > 1e-9 ? vezes(a, 1 / t) : v3(0, 1, 0); };
export const limitar = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const girar = (q: Q4, v: V3): V3 => {
  const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
  return { x: v.x + q.w * tx + q.y * tz - q.z * ty, y: v.y + q.w * ty + q.z * tx - q.x * tz, z: v.z + q.w * tz + q.x * ty - q.y * tx };
};
export const inv = (q: Q4): Q4 => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
export const qmul = (a: Q4, b: Q4): Q4 => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});
export const eixo = (e: V3, a: number): Q4 => { const u = unit(e), s = Math.sin(a / 2); return { x: u.x * s, y: u.y * s, z: u.z * s, w: Math.cos(a / 2) }; };
export const giroY = (a: number): Q4 => eixo(v3(0, 1, 0), a);
export const giroX = (a: number): Q4 => eixo(v3(1, 0, 0), a);
export const giroZ = (a: number): Q4 => eixo(v3(0, 0, 1), a);
/** Rotação que leva os eixos x, y, z para U, V, N, que precisam ser perpendiculares e destros. */
export function deBase(u: V3, v: V3, n: V3): Q4 {
  const t = u.x + v.y + n.z;
  let q: Q4;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = { w: s / 4, x: (v.z - n.y) / s, y: (n.x - u.z) / s, z: (u.y - v.x) / s }; }
  else if (u.x > v.y && u.x > n.z) { const s = Math.sqrt(1 + u.x - v.y - n.z) * 2; q = { w: (v.z - n.y) / s, x: s / 4, y: (v.x + u.y) / s, z: (n.x + u.z) / s }; }
  else if (v.y > n.z) { const s = Math.sqrt(1 + v.y - u.x - n.z) * 2; q = { w: (n.x - u.z) / s, x: (v.x + u.y) / s, y: s / 4, z: (n.y + v.z) / s }; }
  else { const s = Math.sqrt(1 + n.z - u.x - v.y) * 2; q = { w: (u.y - v.x) / s, x: (n.x + u.z) / s, y: (n.y + v.z) / s, z: s / 4 }; }
  return q;
}
