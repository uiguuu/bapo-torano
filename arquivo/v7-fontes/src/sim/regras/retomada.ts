import { consciente } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import type { Pessoa } from '../tipos.ts';
import { lim } from '../util.ts';
import { continuar } from './briga.ts';
import { largar } from './corpo.ts';
import { fugir } from './fuga.ts';
import { reagir } from './motivos.ts';
import { cansar, PESO, preparo } from './ritmo.ts';
import { voltar } from './rotina.ts';

/** O que cada um faz quando volta a mandar no próprio corpo. */

/** Volta a ter controle do corpo. Decide o que faz com o que aconteceu. */
export function retomar(m: Mundo, p: Pessoa): void {
  if (p.ofensa && p.alvo >= 0 && consciente(m.pessoas[p.alvo]) && (p.rancor.get(p.alvo) ?? 0) * 1.1 >= (p.rancor.get(p.ofensa.culpado) ?? 0)) p.ofensa = null;
  if (p.ofensa) return reagir(m, p);
  if (p.alvo >= 0) return continuar(m, p);
  voltar(m, p);
}

export function acordar(m: Mundo, p: Pessoa): void {
  p.vida = 55; cansar(m, p, 0.3); p.folego = 60;
  let culpado = -1, maior = 0;
  for (const [id, g] of p.rancor) if (g > maior && consciente(m.pessoas[id])) { maior = g; culpado = id; }
  p.estado = 'parado';
  if (culpado >= 0 && p.apagoes < 2 && m.rng.chance(p.pavio * (m.briga ? 0.4 : 0.75) * lim(p.disposicao + 0.35, 0, 1))) {
    p.ofensa = { culpado, causa: 'golpe', g: 0.6 };
    return reagir(m, p);
  }
  p.rancor.clear();
  if (m.semViolenciaHa(p) < 3 && m.rng.chance(1 - p.coragem) && culpado >= 0) return fugir(m, p, culpado);
  voltar(m, p);
}

/** Fim da defesa: quem está brigando devolve a cadeira pelo ar; os outros põem no chão. */
export function baixarEscudo(m: Mundo, p: Pessoa): void {
  if (p.alvo >= 0 && p.item >= 0) { m.estado(p, 'mirando', preparo(m, 0.55, PESO.cadeira)); return; }
  largar(m, p);
  if (p.ofensa) { m.estado(p, 'reagindo', 0.2); return; }
  continuar(m, p);
}
