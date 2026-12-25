import { consciente, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import type { Causa, CausaDano, Feito, Pessoa, TipoObjeto } from '../tipos.ts';
import { lim } from '../util.ts';
import { creditar } from './bagunca.ts';
import { largar, levantar, soltarPessoa } from './corpo.ts';
import { machucar } from './ferimentos.ts';
import { ofender } from './motivos.ts';
import { cambalear } from './ritmo.ts';

/** Cambalear e cair. Desmaio e morte ficam em ferimentos.ts. */

/** Levou uma pancada e continua consciente: cambaleia ou vai para o chão. */
export function sentirPancada(m: Mundo, v: Pessoa, dano: number, forca: number, autor: number): void {
  if (noAr(v)) { if (v.estado === 'carregado') soltarPessoa(m, m.pessoas[v.carregadoPor]); return; } // atingido no ar: cai de onde está
  const cai = lim((forca - 2.6) * 0.2 + (dano - 14) * 0.02 + (v.vida < 35 ? 0.2 : 0) - v.forca * 0.12, 0.02, 0.85);
  if (m.rng.chance(cai)) cairNoChao(m, v, m.rng.entre(1.0, 1.8), autor);
  else { m.estado(v, 'cambaleando', cambalear(m, v, 0.4 + forca * 0.05)); v.tCambaleou = m.t; }
}

/** feito diz como o tombo conta para quem o provocou. Quem já estava no chão não conta de novo. */
export function cairNoChao(m: Mundo, p: Pessoa, dur: number, autor: number, feito: Feito = 'queda'): void {
  if (p.estado !== 'caido') creditar(m, autor, feito, p.id);
  levantar(m, p);
  m.estado(p, 'caido', dur);
  m.evento('caiu', p.id, -1, { credito: autor });
}

/** Tombo contra o chão ou a parede: dói, derruba e, com motivo, deixa rancor de quem provocou. */
export function bater(
  m: Mundo, p: Pessoa, autor: number, dano: number, dur: number, causa: CausaDano, motivo: Causa | null, feito: Feito = 'queda', tropecouEm?: TipoObjeto,
): void {
  if (!consciente(p)) return;
  largar(m, p);
  if (!machucar(m, p, dano, causa, autor, tropecouEm)) return;
  if (p.estado !== 'caido') cairNoChao(m, p, dur, autor, feito);
  if (motivo && autor >= 0) ofender(m, p, autor, motivo, 0.65);
}
