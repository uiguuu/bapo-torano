import type { Mundo } from '../mundo.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';

/** Cadeira ou garrafa livre mais próxima. Cadeira tem uma pequena preferência. */
export function acharArma(m: Mundo, p: Pessoa, raio: number): Objeto | null {
  const salao = m.salaoAtual(p), atrasDoBalcao = !!salao && p.z < salao.balcao[0].z - 0.68;
  let melhor: Objeto | null = null, nota = raio;
  for (const o of m.objetos) {
    if (o.tipo === 'mesa' || o.ocupante >= 0 || o.reserva >= 0 || (o.estado !== 'pe' && o.estado !== 'caida')) continue;
    if (o.mesa === -1 && o.tipo === 'garrafa' && p.papel !== 'dono' && atrasDoBalcao) continue;
    const n = dist(o, p) + (o.tipo === 'garrafa' ? 0.35 : 0);
    if (n < nota && m.alcanca(p.x, p.z, o.x, o.z)) { nota = n; melhor = o; }
  }
  return melhor;
}
