import type { Mundo } from '../mundo.ts';
import { AGARRAO } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';

/** Quanto tempo o corpo gasta antes do contato e quanta vontade gasta depois. No valor 1 tudo é como na versão 3. */

/** Quanto do tempo clássico sobra mesmo com o preparo no mínimo. Soco sai quase na hora; cadeira e gente continuam pesadas. */
export const PESO = { soco: 0, empurrao: -0.06, garrafa: 0.08, cadeira: 0.36, mesa: 0.34, alcancar: 0.1, erguer: 0.5, girar: 0.6 } as const;

export function preparo(m: Mundo, base: number, peso: number): number {
  const k = m.ajustes.preparo;
  return k < 1 ? base * Math.max(0.12, k + (1 - k) * peso) : base * k;
}

/**
 * Com golpe rápido, quem apanha precisa conseguir responder. Quem já vinha cambaleando se firma mais depressa no golpe seguinte,
 * a reação encurta junto com o preparo, e o peso que saiu da espera volta em parte para depois do contato.
 */
export const pressa = (m: Mundo) => Math.max(0, 1 - m.ajustes.preparo);
export const recuperar = (m: Mundo, base: number) => base * (1 + pressa(m) * 0.3);
export const cambalear = (m: Mundo, v: Pessoa, base: number) => base * (v.tCambaleou > m.t - 1.6 ? 1 - pressa(m) * 0.75 : 1);

/** Duração de cada parte do agarrão nesta rodada. */
export function temposDoAgarrao(m: Mundo): { alcancar: number; erguer: number; girar: number } {
  return { alcancar: preparo(m, AGARRAO.alcancar, PESO.alcancar), erguer: preparo(m, AGARRAO.erguer, PESO.erguer), girar: preparo(m, AGARRAO.girar, PESO.girar) };
}

/** Gasta vontade de brigar. Gente teimosa gasta menos. */
export function cansar(m: Mundo, p: Pessoa, quanto: number): void { p.disposicao -= quanto / m.ajustes.teimosia; }

/** 1 no contágio normal; cresce com o que passar disso. Abaixo de 1, encolhe junto. */
export const alem = (m: Mundo, porUnidade: number) => Math.max(0, 1 + (m.ajustes.contagio - 1) * (m.ajustes.contagio < 1 ? 1 : porUnidade));
