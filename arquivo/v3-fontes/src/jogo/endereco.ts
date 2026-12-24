import { type Ajustes, AJUSTES_PADRAO, LIMITES_AJUSTE } from '../sim/parametros.ts';
import type { Rodada } from './partida.ts';

/** A rodada cabe no endereço da página: #rodada=8&agressividade=1.5. Quem abrir vê a mesma coisa. */

export const NOMES_AJUSTE = Object.keys(AJUSTES_PADRAO) as (keyof Ajustes)[];
export const CARGA_MAXIMA = 1000;

export function ajustar(nome: keyof Ajustes, valor: number): number {
  const [min, max] = LIMITES_AJUSTE[nome];
  return Number.isFinite(valor) ? Math.min(max, Math.max(min, valor)) : AJUSTES_PADRAO[nome];
}
export const mudados = (a: Ajustes) => NOMES_AJUSTE.filter((n) => a[n] !== AJUSTES_PADRAO[n]);

export function lerEndereco(hash: string): { semente: number | null; ajustes: Ajustes; carga: number | null } {
  const q = new URLSearchParams(hash.replace(/^#/, '')), ajustes = { ...AJUSTES_PADRAO }, inteiro = (n: string) => (/^\d{1,6}$/.test(q.get(n) ?? '') ? Number(q.get(n)) : null);
  for (const n of NOMES_AJUSTE) if (q.has(n)) ajustes[n] = ajustar(n, parseFloat(q.get(n)!));
  const carga = inteiro('habitantes');
  return { semente: inteiro('rodada'), ajustes, carga: carga ? Math.min(CARGA_MAXIMA, carga) : null };
}
export function escreverEndereco(r: Rodada): string {
  const q = new URLSearchParams({ rodada: String(r.semente) });
  for (const n of mudados(r.ajustes)) q.set(n, String(r.ajustes[n]));
  if (r.carga !== null) q.set('habitantes', String(r.carga));
  return `#${q}`;
}
