import type { Mundo } from '../mundo.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';

/** Cadeira ou garrafa livre mais próxima, até 2 m. Cadeira tem uma pequena preferência. */
export function acharArma(m: Mundo, p: Pessoa, raio: number): Objeto | null {
  const salao = m.salaoAtual(p), atrasDoBalcao = !!salao && p.z < salao.balcao[0].z - 0.68;
  let melhor: Objeto | null = null, nota = raio;
  const considerar = (o: Objeto) => {
    if (o.tipo === 'mesa' || o.ocupante >= 0 || o.reserva >= 0 || (o.estado !== 'pe' && o.estado !== 'caida')) return;
    if (o.mesa === -1 && o.tipo === 'garrafa' && p.papel !== 'dono' && atrasDoBalcao) return;
    const n = dist(o, p) + (o.tipo === 'garrafa' ? 0.35 : 0);
    if (n < nota && m.alcanca(p.x, p.z, o.x, o.z)) { nota = n; melhor = o; }
  };
  for (const i of m.moveisPerto.perto(p.x, p.z)) considerar(m.objetos[i]);
  for (const i of m.miudosPerto.perto(p.x, p.z)) considerar(m.objetos[i]);
  return melhor;
}
