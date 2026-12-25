import { consciente, deitado, noAr } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { continuar } from '../regras/briga.ts';
import { largar } from '../regras/corpo.ts';
import { pesoDe, preparo } from '../regras/ritmo.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, difAng, dist } from '../util.ts';
import { armar } from './golpe.ts';
import { JEITOS } from './tabela.ts';

/** Cadeira na mão, sem soltar: corre com ela no alto e desce em cima do outro. */
const CORRE = 2.6;

/** Acabou de pegar algo que serve para bater. Perto e no mesmo chão, muita gente prefere isso a jogar. */
export function prefereBater(m: Mundo, p: Pessoa, q: Pessoa): boolean {
  if (p.tEstado > 0.03 || p.item < 0 || !FICHAS[m.objetos[p.item].tipo].bate || dist(p, q) > 4.2 || Math.abs(p.y - q.y) > 0.8) return false;
  if (!m.planta.enxerga(p.x, p.z, q.x, q.z) || !m.rng.chance(JEITOS[p.temperamento].cadeira + p.forca * 0.25)) return false;
  p.combo = 1 + (p.forca > 0.55 ? 1 : 0); m.estado(p, 'brandindo', CORRE); return true;
}

export function brandir(m: Mundo, p: Pessoa, q: Pessoa | null): void {
  if (p.item < 0) return continuar(m, p);
  if (!q || !consciente(q)) { largar(m, p); return continuar(m, p); }
  const d = dist(p, q);
  if (p.tEstado > p.dur || deitado(q) || noAr(q)) { // demorou demais ou o outro caiu: joga se ainda der, senão solta
    if (!deitado(q) && !noAr(q) && d < 5) { m.estado(p, 'mirando', preparo(m, 0.6, pesoDe(m.objetos[p.item]))); p.tEstado = 0.05; return; }
    largar(m, p); return continuar(m, p);
  }
  if (d < 1.25 && m.alcanca(p.x, p.z, q.x, q.z)) {
    m.olhar(p, q.x, q.z); p.vx *= 0.7; p.vz *= 0.7; if (Math.abs(difAng(angulo(q.x - p.x, q.z - p.z), p.dir)) < 0.7) armar(m, p, q, 'cadeirada');
    return;
  }
  irPara(m, p, q.x, q.z, 2.3 + p.agilidade * 0.6, 0.9);
}

/** Depois da pancada: dá outra se a cadeira aguentou, ou larga. */
export function depoisDaCadeirada(m: Mundo, p: Pessoa, q: Pessoa | null): boolean {
  if (p.acao !== 'cadeirada' || p.item < 0) return false;
  if (p.combo > 0 && q && consciente(q) && dist(p, q) < 3 && m.rng.chance(0.6)) { p.combo = 1; m.estado(p, 'brandindo', 1.8); return true; }
  largar(m, p); return false;
}
