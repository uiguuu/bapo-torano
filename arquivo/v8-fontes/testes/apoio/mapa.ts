// Confere o mapa com uma malha própria, mais fina e mais rígida que a do jogo: um corpo inteiro precisa caber em cada passo.
import type { Mundo } from '../../src/sim/mundo.ts';
import { CORPO } from '../../src/sim/parametros.ts';
export { BOTECO_R } from '../../src/sim/bairro/regioes.ts';
export const NOMES_ESPERADOS = ['Boteco', 'Padaria', 'Farmácia', 'Mercado', 'Praça', 'Beco', 'Calçada de cima', 'Calçada de baixo', 'Rua'];

const C = 0.1;
/** Inunda o chão a partir da faixa de pedestres e devolve quem foi alcançado. Mesa é obstáculo; cadeira se empurra. */
export function chao(m: Mundo, de: [number, number] = [-0.6, 10]): (x: number, z: number) => boolean {
  const l = m.planta.limite, nx = Math.ceil((l.x1 - l.x0) / C), nz = Math.ceil((l.z1 - l.z0) / C), r = CORPO.raio - 0.02;
  const livre = new Uint8Array(nx * nz).fill(1), visto = new Uint8Array(nx * nz);
  const px = (i: number) => l.x0 + (i + 0.5) * C, pz = (k: number) => l.z0 + (k + 0.5) * C, mesas = m.objetos.filter((o) => o.tipo === 'mesa');
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const x = px(i), z = pz(k);
    if (m.planta.fixos.some((f) => f.h > m.chao(x, z) && Math.hypot(x - Math.max(f.x0, Math.min(x, f.x1)), z - Math.max(f.z0, Math.min(z, f.z1))) < r) || mesas.some((o) => Math.hypot(o.x - x, o.z - z) < o.raio + r)) livre[k * nx + i] = 0;
  }
  const celula = (x: number, z: number) => Math.min(nz - 1, Math.max(0, Math.floor((z - l.z0) / C))) * nx + Math.min(nx - 1, Math.max(0, Math.floor((x - l.x0) / C)));
  const fila = [celula(...de)]; visto[fila[0]] = 1;
  while (fila.length) {
    const c = fila.pop()!, i = c % nx, k = Math.floor(c / nx);
    for (const [a, b] of [[i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]]) if (a >= 0 && b >= 0 && a < nx && b < nz && livre[b * nx + a] && Math.abs(m.chao(px(a), pz(b)) - m.chao(px(i), pz(k))) < 0.2 && !visto[b * nx + a]) { visto[b * nx + a] = 1; fila.push(b * nx + a); }
  }
  // Tolera 25 cm: a pessoa se ajeita ao chegar.
  return (x, z) => { for (let dx = -0.2; dx <= 0.21; dx += 0.1) for (let dz = -0.2; dz <= 0.21; dz += 0.1) if (visto[celula(x + dx, z + dz)]) return true; return false; };
}
