import type { Evento, TipoEvento } from '../sim/tipos.ts';

/** O que aconteceu na rodada, na ordem, até o ponto mais adiante já visto. Rever um trecho não anota de novo. */
export class Cronica {
  eventos: Evento[] = [];
  /** Passo mais adiante já simulado. */
  topo = 0;
  private limite: number;
  constructor(limite = 30000) { this.limite = limite; }

  limpar(): void { this.eventos = []; this.topo = 0; }
  anotar(tick: number, novos: readonly Evento[]): void {
    if (tick <= this.topo) return;
    this.topo = tick;
    if (this.eventos.length < this.limite) this.eventos.push(...novos);
  }
}

/** Do que vale a pena pular de um para outro, com peso para o que merece marca maior na linha do tempo. */
const MARCANTES: Partial<Record<TipoEvento, 1 | 2 | 3>> = { incidente: 3, explodiu: 3, atropelou: 3, capotou: 3, cuspido: 3, 'caiu-no-carro': 3, 'rodas-empurrou': 3, bombeiros: 3, incendio: 2, 'tiro-acertou': 2, tiro: 1, 'mangueira-solta': 2, 'rodas-atropelou': 2, 'rodas-tombou': 2, 'queda-alta': 2, rolou: 2, despencou: 2, colidiu: 2, morreu: 3, vidro: 2, jogou: 2, 'mesa-virou': 2, desmaiou: 2, impacto: 1, fim: 3 };
export interface Momento { t: number; peso: 1 | 2 | 3; e: Evento }

export function momentos(eventos: readonly Evento[]): Momento[] {
  const r: Momento[] = [], regioes = new Set<number>();
  let golpe = false;
  for (const e of eventos) {
    if (e.tipo === 'golpe' && !golpe) { golpe = true; r.push({ t: e.t, peso: 3, e }); }
    else if (e.tipo === 'entrou') { if (!regioes.has(e.regiao)) { regioes.add(e.regiao); if (regioes.size > 1) r.push({ t: e.t, peso: 3, e }); } } // a briga chegou a um lugar novo
    else if (MARCANTES[e.tipo]) r.push({ t: e.t, peso: MARCANTES[e.tipo]!, e });
  }
  return r;
}
