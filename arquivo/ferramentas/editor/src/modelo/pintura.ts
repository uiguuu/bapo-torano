import { invasao, pegada } from './geometria.ts';
import type { Mapa, Ret } from './tipos.ts';

/** O que é pintado sozinho no chão. A planta e a prévia 3D usam a mesma conta, então mostram o mesmo. */

/** Risco amarelo no meio das ruas de asfalto. Some nos cruzamentos e nas faixas. */
export function riscosDaRua(mapa: Mapa): Ret[] {
  const ruas = mapa.itens.filter((i) => i.tipo === 'rua').map((i) => ({ i, r: pegada(i, mapa) })), faixas = mapa.itens.filter((i) => i.tipo === 'movel' && i.movel === 'faixa').map((i) => pegada(i, mapa)), saida: Ret[] = [];
  for (const { i, r } of ruas) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, deitada = w >= d, longo = Math.max(w, d);
    if (i.piso !== 'asfalto' || Math.min(w, d) < 4 || longo < Math.min(w, d) * 1.4) continue;
    const n = Math.floor((longo - 1) / 2.7) + 1, inicio = -((n - 1) / 2) * 2.7;
    for (let k = 0; k < n; k++) {
      const u = inicio + k * 2.7, risco = deitada ? { x0: i.x + u - 0.65, x1: i.x + u + 0.65, z0: i.z - 0.06, z1: i.z + 0.06 } : { x0: i.x - 0.06, x1: i.x + 0.06, z0: i.z + u - 0.65, z1: i.z + u + 0.65 };
      if (risco.x0 < r.x0 || risco.x1 > r.x1 || risco.z0 < r.z0 || risco.z1 > r.z1) continue;
      if (![...ruas.filter((q) => q.i !== i).map((q) => q.r), ...faixas].some((q) => invasao(risco, q)[0] > 0)) saida.push(risco);
    }
  }
  return saida;
}

const FIO = 0.16;
/** Meio-fio: a beirada da calçada só onde ela encosta numa rua. */
export function meiosFios(mapa: Mapa): Ret[] {
  const ruas = mapa.itens.filter((i) => i.tipo === 'rua').map((i) => pegada(i, mapa)), saida: Ret[] = [], perto = (a: number, b: number) => Math.abs(a - b) < 0.05;
  for (const i of mapa.itens) if (i.tipo === 'calcada') {
    const c = pegada(i, mapa);
    for (const r of ruas) {
      const x0 = Math.max(c.x0, r.x0), x1 = Math.min(c.x1, r.x1), z0 = Math.max(c.z0, r.z0), z1 = Math.min(c.z1, r.z1);
      if (x1 > x0) { if (perto(c.z1, r.z0)) saida.push({ x0, x1, z0: c.z1 - FIO, z1: c.z1 }); if (perto(c.z0, r.z1)) saida.push({ x0, x1, z0: c.z0, z1: c.z0 + FIO }); }
      if (z1 > z0) { if (perto(c.x1, r.x0)) saida.push({ x0: c.x1 - FIO, x1: c.x1, z0, z1 }); if (perto(c.x0, r.x1)) saida.push({ x0: c.x0, x1: c.x0 + FIO, z0, z1 }); }
    }
  }
  return saida;
}
