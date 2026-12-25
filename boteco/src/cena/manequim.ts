import { MINIMO } from '../sim/bairro/povoar.ts';
import { LADEIRA } from '../sim/ladeira/ladeira.ts';
import { Mundo } from '../sim/mundo.ts';
import type { Planta } from '../sim/planta.ts';
import { criarRelevo } from '../sim/relevo.ts';
import type { Objeto, Pessoa } from '../sim/tipos.ts';

/** Um chão plano e vazio, para retratar uma pose sem nada em volta. O bairro só empresta dois moradores, uma cadeira e uma garrafa. */
const PLANO: Planta = {
  ...LADEIRA, fixos: [], fixosPerto: () => [], vidros: [], botijoes: [], rodados: [], relevo: criarRelevo([{ ...LADEIRA.limite, y: 0 }], LADEIRA.limite),
};
export interface Manequim { m: Mundo; p: Pessoa; q: Pessoa; cadeira: Objeto; garrafa: Objeto }
let molde: Manequim | null = null;

function criarMolde(): Manequim {
  const m = new Mundo(1, { planta: PLANO, habitantes: MINIMO }), [p, q] = m.pessoas;
  const cadeira = m.objetos.find((o) => o.tipo === 'cadeira')!, garrafa = m.objetos.find((o) => o.tipo === 'garrafa')!;
  for (const x of [p, q]) Object.assign(x, { x: 0, px: 0, z: 0, pz: 0, dir: 0, pdir: 0, dirAlvo: 0, estado: 'parado', gesto: 'nada', sentadoEm: -1, olhando: -1 });
  for (const o of [cadeira, garrafa, q]) Object.assign(o, { x: -90, px: -90 });
  return { m, p, q, cadeira, garrafa };
}
/** Só p está no meio, virada para a câmera; o resto espera fora do quadro. Cada pedido devolve cópias novas no mesmo mundo, então vale um retrato de cada vez. */
export function montarManequim(): Manequim {
  molde ??= criarMolde();
  const { m } = molde, [p, q] = structuredClone([molde.p, molde.q]), [cadeira, garrafa] = structuredClone([molde.cadeira, molde.garrafa]);
  Object.assign(m, { pessoas: [p, q], objetos: [cadeira, garrafa], mortes: [], t: 1 });
  return { m, p, q, cadeira, garrafa };
}
