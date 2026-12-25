import type { Mundo } from '../mundo.ts';
import { BAGUNCA } from '../parametros.ts';
import { aprender } from '../porrada/nivel.ts';
import type { Feito, Pessoa } from '../tipos.ts';

/**
 * Quem ganha pontos de bagunça e por quê. Os valores ficam em BAGUNCA, no parametros.ts.
 * Só pontua consequência, uma vez cada, para quem provocou. Acidente sem autor e estrago em si mesmo não valem nada.
 * Não sorteia nem muda decisões: a rodada seria igual sem o placar.
 */

export const novaBagunca = (): Pessoa['bagunca'] => ({
  dano: 0, vitimas: new Set(),
  feitos: { objeto: 0, queda: 0, jogado: 0, cadeia: 0, armadilha: 0, mesa: 0, garrafa: 0, vidro: 0, nocaute: 0, eliminacao: 0 }
});

/** Efeitos de quem já saiu de cena ainda contam para ele: a cadeira que jogou continua sendo dele. */
export function creditar(m: Mundo, autor: number, feito: Feito, vitima = -1): void {
  if (!vale(m, autor, vitima)) return;
  const b = m.pessoas[autor].bagunca;
  b.feitos[feito]++;
  if (vitima >= 0) b.vitimas.add(vitima);
  const p = m.pessoas[vitima >= 0 ? vitima : autor];
  if (feito === 'nocaute' || feito === 'eliminacao') aprender(m.pessoas[autor], p);
  m.evento('pontuou', autor, vitima, { x: p.x, z: p.z, feito, credito: autor });
}

export function creditarDano(m: Mundo, autor: number, vitima: number, dano: number): void {
  if (!vale(m, autor, vitima)) return;
  const b = m.pessoas[autor].bagunca;
  b.dano += dano; b.vitimas.add(vitima);
}

const vale = (m: Mundo, autor: number, vitima: number) => autor >= 0 && autor !== vitima && m.fase !== 'fim';

export const pontosDeDano = (p: Pessoa) => Math.floor(p.bagunca.dano / BAGUNCA.danoPorPonto);
export function pontos(p: Pessoa): number {
  let s = pontosDeDano(p);
  for (const f of Object.keys(BAGUNCA.pontos) as Feito[]) s += p.bagunca.feitos[f] * BAGUNCA.pontos[f];
  return s;
}
