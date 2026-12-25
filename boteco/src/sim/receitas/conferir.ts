import { dist } from '../util.ts';
import { afasta, chaoDe, durosDe, soleira } from './chao.ts';
import { PAREDE } from './obreiro.ts';
import type { Obra } from './tipos.ts';

/** A receita só vale se o lugar funcionar: ninguém preso, porta livre, corredor para fugir e nada em cima de nada. */
const CORPO = 0.3, CORREDOR = 0.52, CADEIRAS = 1.04;

export function conferir(o: Obra): string[] {
  const falhas: string[] = [], X = o.pedido.larg / 2 - PAREDE, Z = o.pedido.prof / 2 - PAREDE, portas = o.vaos.filter((v) => !v.vidro),
    duros = durosDe(o), p2 = (q: { x: number; z: number }) => `${q.x.toFixed(1)},${q.z.toFixed(1)}`;
  if (!portas.length) return ['sem porta'];
  if (o.mesas.length < (o.bar ? 8 : o.pedido.tipo === 'restaurante' ? 4 : 0)) return [`só ${o.mesas.length} mesas`]; // o mais comum e o mais barato de ver
  const largo = chaoDe(o, CORREDOR, CADEIRAS + 0.12), justo = chaoDe(o, CORPO, 0.5 + CORPO);
  for (const v of portas) {
    const s = soleira(o, v); if (v.ate - v.de < 1.9) falhas.push(`porta estreita ${v.lado}`);
    if (!largo.chega(s.x, s.z, 0)) falhas.push(`porta sem corredor ${v.lado}`);
  }
  for (const q of o.paradas) {
    if (!justo.chega(q.x, q.z, 0.2)) falhas.push(`parada presa ${p2(q)}`); else if (!largo.chega(q.x, q.z, 3.2)) falhas.push(`parada apertada ${p2(q)}`);
  }
  for (const q of o.postos) if (!justo.chega(q.x, q.z, 0.2)) falhas.push(`posto preso ${p2(q)}`);
  for (const m of o.mesas) if (!largo.chega(m.x, m.z, 1.5)) falhas.push(`mesa presa ${p2(m)}`);
  const doBar = o.bar ? [...o.bar.balcao, ...o.bar.dono, ...o.bar.sinuca, ...o.bar.voltas, ...o.bar.refugios] : [];
  for (const q of doBar) if (!justo.chega(q.x, q.z, 0.2)) falhas.push(`lugar do bar preso ${p2(q)}`);
  if (o.postos.length < o.equipe) falhas.push('faltam postos');
  duros.forEach((a, i) => {
    if (a.x0 < -X - 0.02 || a.x1 > X + 0.02 || a.z0 < -Z - 0.02 || a.z1 > Z + 0.02) falhas.push(`${a.nome} fora do lote`);
    for (let j = i + 1; j < duros.length; j++) {
      const b = duros[j];
      if (a.x0 < b.x1 - 0.02 && a.x1 > b.x0 + 0.02 && a.z0 < b.z1 - 0.02 && a.z1 > b.z0 + 0.02) falhas.push(`${a.nome} em cima de ${b.nome}`);
    }
  });
  o.mesas.forEach(
    (m, i) => {
      if (duros.some((r) => afasta(r, m.x, m.z) < CADEIRAS)) falhas.push(`mesa encostada ${p2(m)}`);
      if (Math.abs(m.x) > X - CADEIRAS || Math.abs(m.z) > Z - CADEIRAS) falhas.push(`mesa na parede ${p2(m)}`);
      if (o.mesas.some((n, j) => j > i && dist(m, n) < 2.2)) falhas.push(`mesas coladas ${p2(m)}`);
    }
  );
  for (const g of o.garrafas) if (!o.pecas.some((r) => afasta(r, g.x, g.z) === 0)) falhas.push(`garrafa no ar ${p2(g)}`);
  for (const g of o.soltos) if (!justo.chega(g.x, g.z, 0.2)) falhas.push(`${g.tipo} fora de alcance ${p2(g)}`);
  if (largo.livre < 0.24) falhas.push(`entulhado ${Math.round(largo.livre * 100)}%`);
  return falhas;
}
