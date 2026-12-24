import './base.ts';
import { type Cena, padroes, type Valores } from '../src/cenas/cena.ts';
import { CENAS } from '../src/cenas/lista.ts';
import { dist, type V3 } from '../src/fisica/contas.ts';
import type { Opcoes } from '../src/fisica/mundo.ts';
import { Sessao } from '../src/fisica/sessao.ts';
export { CENAS };
export const cena = (id: string): Cena => CENAS.find((c) => c.id === id)!;
export const abrir = (id: string, v: Valores = {}, o: Partial<Opcoes> = {}): Sessao => new Sessao(cena(id), { ...padroes(cena(id)), ...v }, o);
export const andar = (s: Sessao, n: number, cada?: (i: number) => void): Sessao => { for (let i = 0; i < n; i++) { s.avancar(); cada?.(i); } return s; };
export const disparar = (s: Sessao): Sessao => { s.mandar({ t: 'disparar' }); return s; };
/** Maior deslocamento de qualquer corpo desde as posições guardadas. */
export const guardar = (s: Sessao): Map<number, V3> => new Map(s.mundo.corpos.map((c) => [c.id, { ...c.p }]));
export const mexeu = (s: Sessao, antes: Map<number, V3>): number => Math.max(0, ...s.mundo.corpos.map((c) => (antes.has(c.id) ? dist(c.p, antes.get(c.id)!) : 0)));
