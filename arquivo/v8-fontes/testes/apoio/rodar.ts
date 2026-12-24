import { Mundo } from '../../src/sim/mundo.ts';
import { type Ajustes, AJUSTES_PADRAO } from '../../src/sim/parametros.ts';

export const SEMENTES = Array.from({ length: 16 }, (_, i) => i + 1);
export const com = (a: Partial<Ajustes>): Ajustes => ({ ...AJUSTES_PADRAO, ...a });
/** Roda até o fim da rodada ou até o limite, em segundos. */
export function rodar(semente: number, a: Partial<Ajustes> = {}, limite = 200): Mundo {
  const m = new Mundo(semente, { ajustes: com(a) });
  while (m.fase !== 'fim' && m.t < limite) { m.passo(); m.drenar(); }
  return m;
}
