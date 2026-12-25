import type { Mundo } from '../mundo.ts';
import { aprender } from '../porrada/nivel.ts';
import type { Feito, Pessoa } from '../tipos.ts';

/**
 * O que cada um causou na rodada, para o resultado contar. Derrubar alguém também dá experiência, em porrada/nivel.ts.
 * Só entra consequência, uma vez cada, para quem provocou. Acidente sem autor e estrago em si mesmo não contam.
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
  m.evento('creditou', autor, vitima, { x: p.x, z: p.z, feito, credito: autor });
}

export function creditarDano(m: Mundo, autor: number, vitima: number, dano: number): void {
  if (!vale(m, autor, vitima)) return;
  const b = m.pessoas[autor].bagunca;
  b.dano += dano; b.vitimas.add(vitima);
}

const vale = (m: Mundo, autor: number, vitima: number) => autor >= 0 && autor !== vitima && m.fase !== 'fim';

/** Quantas vezes derrubou alguém: desmaios e mortes. */
export const derrubadas = (p: Pessoa): number => p.bagunca.feitos.nocaute + p.bagunca.feitos.eliminacao;
