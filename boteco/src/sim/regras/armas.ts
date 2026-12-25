import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';

/** O que esta pessoa consegue pegar e está livre mais perto, até 2 m. */
export function acharArma(m: Mundo, p: Pessoa, raio: number): Objeto | null {
  const salao = m.salaoAtual(p), atrasDoBalcao = !!salao && p.z < salao.balcao[0].z - 0.68;
  let melhor: Objeto | null = null, nota = raio;
  const considerar = (o: Objeto) => {
    const { pega, movel } = FICHAS[o.tipo];
    if (!pega || p.forca < pega.forca || o.ocupante >= 0 || o.reserva >= 0 || (o.estado !== 'pe' && o.estado !== 'caida')) return;
    if (!movel && o.mesa === -1 && p.papel !== 'dono' && atrasDoBalcao) return; // o que está no balcão é do dono
    const n = dist(o, p) + pega.atras;
    if (n < nota && m.alcanca(p.x, p.z, o.x, o.z)) { nota = n; melhor = o; }
  };
  for (const i of m.moveisPerto.perto(p.x, p.z)) considerar(m.objetos[i]);
  for (let i = m.quantosMoveis; i < m.objetos.length; i++) considerar(m.objetos[i]); // fora do índice: são poucas, e isto roda pouco
  return melhor;
}
