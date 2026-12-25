import { levado, noAr } from '../estados.ts';
import { colidirFixos } from '../fisica/fixos.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { TRANSITO as C } from '../parametros.ts';
import { empurradaPor } from '../regras/corpo.ts';
import { DEGRAU } from '../relevo.ts';
import type { Pessoa } from '../tipos.ts';
import { hyp } from '../util.ts';
import type { Carro } from './carro.ts';
import { atropelar, perderControle, rodasDe } from './colisao.ts';
import { baterNoRodado, noTeto } from './desastre.ts';

/** Ninguém ocupa o mesmo lugar que o carro. Devagar, ele só empurra; depressa, atropela. */
export function encostar(m: Mundo, c: Carro): void {
  const rodas = rodasDe(c);
  for (const p of m.pessoas) {
    if (Math.abs(p.x - c.x) > 3 || Math.abs(p.z - c.z) > 3 || noTeto(m, c, p, rodas)) continue;
    if (levado(p) || p.y - c.y > C.altura || Math.abs(p.x - c.x) > 2.6 || Math.abs(p.z - c.z) > 2.6) continue;
    for (const r of rodas) empurraPara(m, c, p, r.x, r.z, r.raio + p.raio);
  }
  for (const q of m.rodados) for (const r of rodas) baterNoRodado(m, c, q, r.x, r.z, r.raio + 0.34);
  for (const o of m.objetos) {
    if (
      !FICHAS[o.tipo].movel
        || o.estado === 'mao' || o.estado === 'quebrada' || o.ocupante >= 0 || o.y - c.y > C.altura
        || Math.abs(o.x - c.x) > 2.6 || Math.abs(o.z - c.z) > 2.6
    )
      continue;
    for (const r of rodas) {
      const dx = o.x - r.x, dz = o.z - r.z, d = hyp(dx, dz) || 0.001, rr = r.raio + o.raio; if (d >= rr) continue;
      const nx = dx / d, nz = dz / d, k = (c.vx - o.vx) * nx + (c.vz - o.vz) * nz, voando = o.estado === 'voando', chegou = hyp(o.vx, o.vz);
      o.x += nx * (rr - d); o.z += nz * (rr - d);
      if (k > 0) { o.vx += nx * k * 1.15; o.vz += nz * k * 1.15; }
      if (voando && o.ativo && chegou > C.vidroDoCarro && c.estado === 'andando' && c.vx > 3) perderControle(m, c, o.autor, r.d, nx, nz, 1);
      if (voando) o.ativo = false;
      colidirFixos(m.planta, o);
    }
  }
}

function empurraPara(m: Mundo, c: Carro, p: Pessoa, x: number, z: number, rr: number): void {
  const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz) || 0.001; if (d >= rr) return;
  const nx = dx / d, nz = dz / d, contra = c.vx * nx + c.vz * nz, chegando = -(p.kx * nx + p.kz * nz);
  // Um corpo arremessado contra o carro balança o motorista.
  if (noAr(p) && chegando > C.corpoNoCarro && c.estado === 'andando' && c.vx > 2) perderControle(m, c, empurradaPor(m, p), 0.8, -nx, -nz, 1.2);
  const ax = p.x, az = p.z;
  if (contra > C.atropela && (m.fase === 'confusao' || m.fase === 'calmaria') && !(m.t - (c.tocou[p.id] ?? -9) < 1.5)) {
    c.tocou[p.id] = m.t; atropelar(m, c, p, nx, nz, contra);
  } else if (chegando > 0) { p.kx += nx * chegando * 1.2; p.kz += nz * chegando * 1.2; }
  p.x += nx * (rr - d); p.z += nz * (rr - d);
  colidirFixos(m.planta, p, p.y);
  if (!m.alcanca(ax, az, p.x, p.z)) { p.x = ax; p.z = az; }
  if (!noAr(p) && p.vy === 0) { const h = m.chao(p.x, p.z); if (Math.abs(h - p.y) < DEGRAU) p.y = h; }
}
