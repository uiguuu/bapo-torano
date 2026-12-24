import type { Q4, V3 } from './contas.ts';
import { v3 } from './contas.ts';
import type { Material } from './fogo.ts';
import type { Mundo } from './mundo.ts';
import type { Corpo, Forma, Tipo } from './tipos.ts';

/** Catálogo de objetos soltos. O tamanho serve à colisão e ao desenho; a origem é o centro. */
interface Molde { nome: string; formas: Forma[]; massa: number; atrito?: number; quique?: number; queima?: Material; /** Freio de rotação. Cilindro sem isso rola para sempre. */ freio?: number; tamanho: number; /** Altura do centro quando apoiado em pé. */ alto: number }
const cx = (hx: number, hy: number, hz: number, x = 0, y = 0, z = 0): Forma => ({ f: 'caixa', hx, hy, hz, p: v3(x, y, z) });
export const MOLDES = {
  caixote: { nome: 'caixote', formas: [cx(0.27, 0.27, 0.27)], massa: 8, queima: 'madeira', tamanho: 0.3, alto: 0.27 },
  engradado: { nome: 'engradado', formas: [cx(0.25, 0.17, 0.19)], massa: 9, atrito: 0.55, tamanho: 0.25, alto: 0.17 },
  papelao: { nome: 'caixa de papelão', formas: [cx(0.22, 0.17, 0.17)], massa: 2.5, queima: 'papelao', tamanho: 0.22, alto: 0.17 },
  pacote: { nome: 'pacote', formas: [cx(0.065, 0.1, 0.05)], massa: 0.5, queima: 'papelao', tamanho: 0.08, alto: 0.1 },
  lata: { nome: 'lata', formas: [{ f: 'cilindro', h: 0.08, r: 0.06 }], massa: 0.5, freio: 1.6, quique: 0.25, tamanho: 0.08, alto: 0.08 },
  garrafa: { nome: 'garrafa', formas: [{ f: 'cilindro', h: 0.15, r: 0.05 }], massa: 0.7, freio: 1.6, quique: 0.15, tamanho: 0.12, alto: 0.15 },
  barril: { nome: 'barril', formas: [{ f: 'cilindro', h: 0.4, r: 0.29 }], massa: 26, freio: 0.5, quique: 0.12, tamanho: 0.4, alto: 0.4 },
  pneu: { nome: 'pneu', formas: [{ f: 'cilindro', h: 0.1, r: 0.3 }], massa: 10, freio: 0.35, atrito: 0.9, quique: 0.45, tamanho: 0.3, alto: 0.1 },
  botijao: { nome: 'botijão', formas: [{ f: 'cilindro', h: 0.3, r: 0.2 }], massa: 15, quique: 0.15, queima: 'gas', tamanho: 0.25, alto: 0.3 },
  mesa: { nome: 'mesa', formas: [cx(0.5, 0.03, 0.4, 0, 0.33, 0), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => cx(0.035, 0.33, 0.035, i * 0.43, -0.03, j * 0.33)))], massa: 14, queima: 'madeira', tamanho: 0.5, alto: 0.36 },
  cadeira: { nome: 'cadeira de plástico', formas: [cx(0.2, 0.025, 0.2, 0, 0, 0), cx(0.2, 0.2, 0.02, 0, 0.23, -0.19), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => cx(0.025, 0.2, 0.025, i * 0.18, -0.2, j * 0.18)))], massa: 4, tamanho: 0.35, alto: 0.4 },
  gondola: { nome: 'prateleira', formas: [cx(0.15, 0.06, 1, 0, -0.74, 0), cx(0.025, 0.74, 1, 0, 0.06, 0), cx(0.205, 0.015, 0.98, 0, -0.26, 0), cx(0.2, 0.015, 0.98, 0, 0.22, 0), cx(0.09, 0.04, 1, 0, 0.8, 0)], massa: 45, atrito: 0.15, tamanho: 0.9, alto: 0.8 },
  caixadagua: { nome: 'caixa-d’água', formas: [{ f: 'cilindro', h: 0.42, r: 0.55 }], massa: 160, tamanho: 0.6, alto: 0.42 },
  bola: { nome: 'bola de demolição', formas: [{ f: 'bola', r: 0.42 }], massa: 150, freio: 0.9, quique: 0.1, tamanho: 0.42, alto: 0.42 },
} satisfies Record<string, Molde>;
export type NomeObjeto = keyof typeof MOLDES;

export function objeto(m: Mundo, nome: NomeObjeto, p: V3, o: { q?: Q4; v?: V3; w?: V3; cor?: string; tipo?: Tipo; rapido?: boolean; massa?: number } = {}): Corpo {
  const d: Molde = MOLDES[nome];
  const c = m.corpo({ nome: d.nome, tipo: o.tipo ?? 'solto', formas: d.formas, pecas: [{ modelo: nome, cor: o.cor ?? '#ffffff' }], massa: o.massa ?? d.massa, atrito: d.atrito ?? 0.6, quique: d.quique, p, q: o.q, v: o.v, w: o.w, rapido: o.rapido, amortece: d.freio });
  if (d.queima) m.fogo.por(c, d.queima, d.tamanho);
  return c;
}
