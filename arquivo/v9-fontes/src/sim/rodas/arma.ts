import { cosseno, sen } from '../contas.ts';
import { consciente } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { violencia } from '../regras/combate.ts';
import { largar } from '../regras/corpo.ts';
import { ofender } from '../regras/motivos.ts';
import { cansar, PESO, preparo } from '../regras/ritmo.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, dist, hyp } from '../util.ts';
import { type Rodado, RODAS } from './rodado.ts';

/** No meio da briga, tem algo com rodas entre eu e o outro? Empurra em cima dele e a ladeira faz o resto. */
export function empurrarContra(m: Mundo, p: Pessoa, q: Pessoa): boolean {
  if (p.rodas.em >= 0) return false;
  const d = dist(p, q), dx = (q.x - p.x) / (d || 1), dz = (q.z - p.z) / (d || 1);
  const r = m.rodados.find((o) => { const e = hyp(o.x - p.x, o.z - p.z); return o.estado === 'pe' && e < RODAS.alcance && o.ocupante !== q.id && Math.abs(o.y - p.y) < 0.5 && ((o.x - p.x) * dx + (o.z - p.z) * dz) / (e || 1) > 0.35 && m.alcanca(p.x, p.z, o.x, o.z); });
  if (!r || !m.rng.chance(RODAS.chance + p.pavio * 0.3)) return false;
  largar(m, p); cansar(m, p, 0.05);
  p.acao = 'empurrao'; p.dirAlvo = angulo(dx, dz); m.estado(p, 'golpeando', preparo(m, 0.7, PESO.empurrao));
  disparar(m, r, p, angulo(q.x - r.x, q.z - r.z)); return true;
}
/** Um empurrão de propósito, na direção dada. Quem estava sentado ou segurando não gosta. */
export function disparar(m: Mundo, r: Rodado, p: Pessoa, dir: number): void {
  const v = (RODAS.arma + p.forca * RODAS.armaPorForca) * Math.sqrt(m.ajustes.forca), segurava = r.empurrador;
  if (segurava >= 0) { m.pessoas[segurava].rodas.empurra = -1; r.empurrador = -1; }
  r.vx = sen(dir) * v; r.vz = cosseno(dir) * v; r.dir = dir; r.travada = false; r.autor = p.id; r.tSolta = m.t; r.tocou[p.id] = m.t;
  m.contagem.empurradas++;
  m.evento('rodas-empurrou', p.id, r.ocupante, { x: r.x, y: r.y + 0.7, z: r.z, forca: v, credito: p.id, rodado: r.tipo });
  violencia(m, r.x, r.z, p.id, r.ocupante);
  for (const id of [r.ocupante, segurava]) if (id >= 0 && id !== p.id && consciente(m.pessoas[id])) ofender(m, m.pessoas[id], p.id, 'rodas', 0.6);
}
