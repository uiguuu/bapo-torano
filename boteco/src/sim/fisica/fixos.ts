import type { Planta } from '../planta.ts';
import { lim } from '../util.ts';

interface Redondo { x: number; z: number; raio: number; kx?: number; kz?: number }

export interface Batida { forca: number; nx: number; nz: number }

/** Tira um corpo de dentro de paredes e móveis fixos. Quem vinha empurrado quica de leve, e a batida mais forte é devolvida. Quem voa passa por cima do que for mais baixo. */
export function colidirFixos(planta: Planta, p: Redondo, altura = 0): Batida | null {
  let batida: Batida | null = null;
  const bate = (nx: number, nz: number) => {
    if (p.kx === undefined || p.kz === undefined) return;
    const k = p.kx * nx + p.kz * nz;
    if (k >= 0) return;
    p.kx -= nx * k * 1.35; p.kz -= nz * k * 1.35;
    if (!batida || -k > batida.forca) batida = { forca: -k, nx, nz };
  };
  const l = planta.limite;
  if (p.x < l.x0 + p.raio) { p.x = l.x0 + p.raio; bate(1, 0); }
  if (p.x > l.x1 - p.raio) { p.x = l.x1 - p.raio; bate(-1, 0); }
  if (p.z < l.z0 + p.raio) { p.z = l.z0 + p.raio; bate(0, 1); }
  if (p.z > l.z1 - p.raio) { p.z = l.z1 - p.raio; bate(0, -1); }
  for (const r of planta.fixosPerto(p.x, p.z)) {
    if (altura > r.h || p.x - r.x1 >= p.raio || r.x0 - p.x >= p.raio || p.z - r.z1 >= p.raio || r.z0 - p.z >= p.raio) continue;
    const qx = lim(p.x, r.x0, r.x1), qz = lim(p.z, r.z0, r.z1);
    let dx = p.x - qx, dz = p.z - qz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= p.raio * p.raio) continue;
    if (d2 > 1e-9) {
      const d = Math.sqrt(d2); dx /= d; dz /= d;
      p.x = qx + dx * p.raio; p.z = qz + dz * p.raio; bate(dx, dz);
    } else { // centro dentro do móvel: sai pelo lado mais próximo que não seja a parede
      const fora = Infinity;
      const lados = [r.x0 < l.x0 || r.tapado?.[0] ? fora : p.x - r.x0, r.x1 > l.x1 || r.tapado?.[1] ? fora : r.x1 - p.x, r.z0 < l.z0 || r.tapado?.[2] ? fora : p.z - r.z0, r.z1 > l.z1 || r.tapado?.[3] ? fora : r.z1 - p.z], m = lados.indexOf(Math.min(...lados));
      if (m === 0) { p.x = r.x0 - p.raio; bate(-1, 0); }
      else if (m === 1) { p.x = r.x1 + p.raio; bate(1, 0); }
      else if (m === 2) { p.z = r.z0 - p.raio; bate(0, -1); }
      else { p.z = r.z1 + p.raio; bate(0, 1); }
    }
  }
  return batida;
}
