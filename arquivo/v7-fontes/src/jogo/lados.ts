import { type Ajustes, AJUSTES_PADRAO, DT } from '../sim/parametros.ts';
import { LADEIRA_V6, LADEIRA_V7 } from '../sim/perfis.ts';
import { ajustar, NOMES_AJUSTE } from './endereco.ts';
import type { Gaveta } from './favoritos.ts';
import { criarMundo, type Rodada } from './partida.ts';

/** Dois jogos de ajustes com nome, para alternar na mesma rodada e decidir qual é melhor. */
export interface Lado { nome: string; ajustes: Ajustes }
export type Qual = 'a' | 'b';
export const MAX_NOME = 28;
/** Cada versão guarda na própria gaveta. O que foi guardado antes fica onde estava, e dá para trazer de volta com um clique. */
const CHAVE = 'bapo.lados-7', ANTIGAS = ['bapo.lados-6', 'bapo.lados'], DE_FABRICA = (): Record<Qual, Lado> => ({ a: { nome: 'Com motoristas', ajustes: { ...LADEIRA_V7 } }, b: { nome: 'Trânsito da versão 6', ajustes: { ...LADEIRA_V6 } } });

function conferir(x: unknown): Lado | null {
  if (typeof x !== 'object' || x === null) return null;
  const { nome, ajustes } = x as { nome?: unknown; ajustes?: unknown };
  if (typeof nome !== 'string' || typeof ajustes !== 'object' || ajustes === null) return null;
  const v = { ...AJUSTES_PADRAO }; for (const n of NOMES_AJUSTE) { const q = (ajustes as Record<string, unknown>)[n]; if (typeof q === 'number') v[n] = ajustar(n, q); }
  return { nome: nome.replace(/\s+/g, ' ').trim().slice(0, MAX_NOME), ajustes: v };
}

export class Lados {
  lados = DE_FABRICA();
  private gaveta: Gaveta | null;
  constructor(gaveta: Gaveta | null) {
    this.gaveta = gaveta;
    const v = this.abrir(CHAVE); for (const q of ['a', 'b'] as const) this.lados[q] = v[q] ?? this.lados[q];
  }
  private abrir(chave: string): Partial<Record<Qual, Lado>> {
    try { const v = JSON.parse(this.gaveta?.getItem(chave) ?? '{}') as Record<Qual, unknown>; return { a: conferir(v?.a) ?? undefined, b: conferir(v?.b) ?? undefined }; } catch { return {}; } // estragado: vale o de fábrica
  }
  /** Os lados guardados pela versão anterior mais recente, se houver. */
  get antigos(): Partial<Record<Qual, Lado>> | null { for (const g of ANTIGAS) { const v = this.abrir(g); if (v.a || v.b) return v; } return null; }
  trazerAntigos(): void { const v = this.antigos; if (v) for (const q of ['a', 'b'] as const) if (v[q]) this.guardar(q, v[q].nome, v[q].ajustes); }
  guardar(q: Qual, nome: string, ajustes: Ajustes): void {
    this.lados[q] = conferir({ nome, ajustes }) ?? this.lados[q];
    try { this.gaveta?.setItem(CHAVE, JSON.stringify(this.lados)); } catch { /* vale até fechar */ }
  }
  /** Qual dos dois está valendo, ou null. */
  valendo(a: Ajustes): Qual | null { return (['a', 'b'] as const).find((q) => NOMES_AJUSTE.every((n) => this.lados[q].ajustes[n] === a[n])) ?? null; }
}

/** Instante do primeiro golpe da rodada, em segundos, ou null se ninguém briga. Joga a rodada à parte, sem desenhar. */
export function primeiroGolpe(r: Rodada): number | null {
  const m = criarMundo(r);
  while (m.tPrimeiroGolpe < 0 && m.fase !== 'fim' && m.t < 120) { m.passo(); m.drenar(); }
  return m.tPrimeiroGolpe < 0 ? null : Math.floor(m.tPrimeiroGolpe / DT) * DT;
}
