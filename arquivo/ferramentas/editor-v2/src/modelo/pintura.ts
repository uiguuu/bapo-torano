import { invasao, pegada } from './geometria.ts';
import { curvaDaVia, dentroDaMancha, manchas, paralela } from './manchas.ts';
import type { P } from './poligonos.ts';
import type { Cruzamento, Mapa, Ret, Via } from './tipos.ts';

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

/** Risco amarelo no meio de uma rua em curva de asfalto, a cada 2,7 m andados. Some embaixo das faixas de pedestres. */
export function riscosDaVia(v: Via, mapa: Mapa): P[][] {
  if (v.classe !== 'rua' || v.piso !== 'asfalto' || v.largura < 4) return [];
  const c = curvaDaVia(v), faixas = mapa.itens.filter((i) => i.tipo === 'movel' && i.movel === 'faixa').map((i) => pegada(i, mapa)), saida: P[][] = [], esq = paralela(c, -0.06), dir = paralela(c, 0.06); let andou = 0;
  for (let i = 1; i < c.length; i++) {
    const d = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]), em = (l: readonly P[], u: number): P => [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * u + v.x, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * u + v.z];
    for (let u = 0; u < d - 1e-6; ) { const f = (andou + u) % 2.7, pinta = f < 1.3, ate = Math.min(d, u + (pinta ? 1.3 : 2.7) - f + 1e-6); if (pinta) { const p = [em(esq, u / d), em(esq, ate / d), em(dir, ate / d), em(dir, u / d)], [x, z] = p[0]; if (!faixas.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)) saida.push(p); } u = ate; } andou += d;
  }
  return saida;
}
/** Meio-fio de rua em curva e de cruzamento. */
export function fiosDaMancha(i: Via | Cruzamento): P[][] {
  if (i.tipo === 'via') { if (i.classe !== 'rua' || i.calcada < FIO) return []; const c = curvaDaVia(i), l = i.largura / 2; return [-1, 1].flatMap((s) => { const a = paralela(c, s * l), b = paralela(c, s * (l + FIO)); return a.slice(1).map((_, k) => [a[k], a[k + 1], b[k + 1], b[k]].map(([x, z]): P => [x + i.x, z + i.z])); }); }
  const l = i.largura / 2, t = l + i.calcada, saida: P[][] = []; if (i.calcada < FIO) return saida;
  const calcadas = manchas(i).filter((m) => m.classe === 'calcada');
  for (const m of calcadas) {
    // Só a beirada que olha para o asfalto: quem não está na borda do cruzamento.
    const p = m.poli, meio = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), borda = ([x, z]: P, [a, b]: P) => { const [u, w] = [Math.abs(x - i.x), Math.abs(z - i.z)], [q, r] = [Math.abs(a - i.x), Math.abs(b - i.z)]; return (Math.abs(u - t) < 1e-3 && Math.abs(q - t) < 1e-3) || (Math.abs(w - t) < 1e-3 && Math.abs(r - t) < 1e-3); };
    for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-3 || borda(a, b)) continue; const nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, s = Math.sign((meio[0] - a[0]) * nx + (meio[1] - a[1]) * nz) * FIO, fora: P = [(a[0] + b[0]) / 2 - nx * s, (a[1] + b[1]) / 2 - nz * s]; if (calcadas.some((q) => q !== m && dentroDaMancha(q.poli, ...fora))) continue; saida.push([a, b, [b[0] + nx * s, b[1] + nz * s], [a[0] + nx * s, a[1] + nz * s]]); }
  }
  return saida;
}
