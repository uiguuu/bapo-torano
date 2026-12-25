import { criarMundo, type Rodada, rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Mundo } from '../../src/sim/mundo.ts';
import { type Ajustes, AJUSTES_PADRAO } from '../../src/sim/parametros.ts';

export const SEMENTES = Array.from({ length: 8 }, (_, i) => i + 1);
/** Meia ladeira no ritmo de base, sem carros, botijões nem tiros: o que um teste de regra precisa, e corre depressa. */
export const rodada = (semente: number, a: Partial<Ajustes> = {}, moradores = 60): Rodada => (
  { ...rodadaPadrao('ladeira', semente), moradores, ajustes: { ...AJUSTES_PADRAO, ...a } }
);
/** O bairro vivendo a rotina, sem desavença. Quem testa monta a cena. */
export const calmo = (semente: number, a: Partial<Ajustes> = {}, moradores = 60): Mundo => criarMundo(rodada(semente, a, moradores), false);
/** Roda até o fim da rodada ou até o limite, em segundos. */
export function rodar(semente: number, a: Partial<Ajustes> = {}, limite = 200): Mundo {
  const m = criarMundo(rodada(semente, a));
  while (m.fase !== 'fim' && m.t < limite) { m.passo(); m.drenar(); }
  return m;
}
