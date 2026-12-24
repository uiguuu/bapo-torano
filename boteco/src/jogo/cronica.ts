import type { Evento } from '../sim/tipos.ts';

/** O que aconteceu na rodada, na ordem, até o ponto mais adiante já visto. Rever um trecho não anota de novo. */
export class Cronica {
  eventos: Evento[] = [];
  /** Passo mais adiante já simulado. */
  topo = 0;
  private limite: number;
  /** Uma rodada comprida com mil pessoas passa de 32 mil acontecimentos. Cortar antes do fim apagaria as últimas marcas do chão ao voltar no tempo. */
  constructor(limite = 100000) { this.limite = limite; }

  limpar(): void { this.eventos = []; this.topo = 0; }
  anotar(tick: number, novos: readonly Evento[]): void {
    if (tick <= this.topo) return;
    this.topo = tick;
    if (this.eventos.length < this.limite) this.eventos.push(...novos);
  }
}
