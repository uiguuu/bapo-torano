import type { Limite } from '../planta.ts';
import { dist, lim } from '../util.ts';
import { PAREDE } from './obreiro.ts';
import type { Obra, Vao } from './tipos.ts';

/** A receita só vale se o lugar funcionar: ninguém preso, porta livre, corredor para fugir e nada em cima de nada. */
const C = 0.2, CORPO = 0.3, CORREDOR = 0.52, CADEIRAS = 1.04;

const afasta = (r: Limite, x: number, z: number) => dist({ x, z }, { x: lim(x, r.x0, r.x1), z: lim(z, r.z0, r.z1) });
/** Ponto no meio do vão, um passo para dentro. */
export function soleira(o: Obra, v: Vao, dentro = 0.6): { x: number; z: number } {
  const X = o.pedido.larg / 2 - PAREDE - dentro, Z = o.pedido.prof / 2 - PAREDE - dentro, m = (v.de + v.ate) / 2;
  return v.lado === 'norte' ? { x: m, z: -Z } : v.lado === 'sul' ? { x: m, z: Z } : v.lado === 'oeste' ? { x: -X, z: m } : { x: X, z: m };
}

export function conferir(o: Obra): string[] {
  const falhas: string[] = [], X = o.pedido.larg / 2 - PAREDE, Z = o.pedido.prof / 2 - PAREDE, nx = Math.floor((2 * X) / C), nz = Math.floor((2 * Z) / C), portas = o.vaos.filter((v) => !v.vidro);
  const gas = o.botijoes.map((b) => ({ x0: b.x - 0.15, x1: b.x + 0.15, z0: b.z - 0.15, z1: b.z + 0.15 })), duros = [...o.pecas, ...gas];
  const px = (i: number) => -X + (i + 0.5) * C, pz = (k: number) => -Z + (k + 0.5) * C, cel = (x: number, z: number) => [lim(Math.floor((x + X) / C), 0, nx - 1), lim(Math.floor((z + Z) / C), 0, nz - 1)];
  /** Chão que se alcança a partir da primeira porta com este corpo. */
  const andar = (corpo: number, mesa: number): Uint8Array => {
    const livre = new Uint8Array(nx * nz), visto = new Uint8Array(nx * nz);
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const x = px(i), z = pz(k), naPorta = portas.some((v) => dist(soleira(o, v), { x, z }) < 0.5); livre[k * nx + i] = duros.every((r) => afasta(r, x, z) > corpo) && o.mesas.every((m) => dist(m, { x, z }) > mesa) && (naPorta || (Math.abs(x) < X - corpo && Math.abs(z) < Z - corpo)) ? 1 : 0; }
    const s = soleira(o, portas[0]), [i0, k0] = cel(s.x, s.z), fila = [k0 * nx + i0]; if (!livre[fila[0]]) return visto; visto[fila[0]] = 1;
    while (fila.length) { const c = fila.pop()!, i = c % nx, k = (c - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (k + b) * nx + i + a; if (i + a >= 0 && i + a < nx && k + b >= 0 && k + b < nz && livre[n] && !visto[n]) { visto[n] = 1; fila.push(n); } } }
    return visto;
  };
  const chega = (g: Uint8Array, x: number, z: number, folga: number) => { const [i, k] = cel(x, z), r = Math.ceil(folga / C); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (i + a >= 0 && i + a < nx && k + b >= 0 && k + b < nz && g[(k + b) * nx + i + a]) return true; return false; };
  const p2 = (q: { x: number; z: number }) => `${q.x.toFixed(1)},${q.z.toFixed(1)}`;

  if (!portas.length) return ['sem porta'];
  const largo = andar(CORREDOR, CADEIRAS + 0.12), justo = andar(CORPO, 0.5 + CORPO);
  for (const v of portas) { const s = soleira(o, v); if (v.ate - v.de < 1.9) falhas.push(`porta estreita ${v.lado}`); if (!chega(largo, s.x, s.z, 0)) falhas.push(`porta sem corredor ${v.lado}`); }
  for (const q of o.paradas) { if (!chega(justo, q.x, q.z, 0.2)) falhas.push(`parada presa ${p2(q)}`); else if (!chega(largo, q.x, q.z, 3.2)) falhas.push(`parada apertada ${p2(q)}`); }
  for (const q of o.postos) if (!chega(justo, q.x, q.z, 0.2)) falhas.push(`posto preso ${p2(q)}`);
  for (const m of o.mesas) if (!chega(largo, m.x, m.z, 1.5)) falhas.push(`mesa presa ${p2(m)}`);
  if (o.pedido.tipo === 'restaurante' && o.mesas.length < 4) falhas.push(`só ${o.mesas.length} mesas`);
  if (o.bar) { if (o.mesas.length < 8) falhas.push(`só ${o.mesas.length} mesas`); for (const q of [...o.bar.balcao, ...o.bar.dono, ...o.bar.sinuca, ...o.bar.voltas, ...o.bar.refugios]) if (!chega(justo, q.x, q.z, 0.2)) falhas.push(`lugar do bar preso ${p2(q)}`); }
  if (o.postos.length < o.equipe) falhas.push('faltam postos');
  duros.forEach((a, i) => { if (a.x0 < -X - 0.02 || a.x1 > X + 0.02 || a.z0 < -Z - 0.02 || a.z1 > Z + 0.02) falhas.push(`${'nome' in a ? a.nome : 'botijão'} fora do lote`); for (let j = i + 1; j < duros.length; j++) { const b = duros[j]; if (a.x0 < b.x1 - 0.02 && a.x1 > b.x0 + 0.02 && a.z0 < b.z1 - 0.02 && a.z1 > b.z0 + 0.02) falhas.push(`${'nome' in a ? a.nome : 'botijão'} em cima de ${'nome' in b ? b.nome : 'botijão'}`); } });
  o.mesas.forEach((m, i) => { if (duros.some((r) => afasta(r, m.x, m.z) < CADEIRAS)) falhas.push(`mesa encostada ${p2(m)}`); if (Math.abs(m.x) > X - CADEIRAS || Math.abs(m.z) > Z - CADEIRAS) falhas.push(`mesa na parede ${p2(m)}`); if (o.mesas.some((n, j) => j > i && dist(m, n) < 2.2)) falhas.push(`mesas coladas ${p2(m)}`); });
  for (const g of o.garrafas) if (!o.pecas.some((r) => afasta(r, g.x, g.z) === 0)) falhas.push(`garrafa no ar ${p2(g)}`);
  let livres = 0; for (const v of largo) livres += v; if (livres / largo.length < 0.24) falhas.push(`entulhado ${Math.round((livres / largo.length) * 100)}%`);
  return falhas;
}
