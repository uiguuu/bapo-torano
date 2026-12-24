import { type Foto, fotografar, revelar } from '../sim/foto.ts';
import type { Mundo } from '../sim/mundo.ts';

/** Memória limitada: passou do máximo, guarda uma foto sim e outra não e espaça as próximas. Voltar fica um pouco mais lento, nunca impossível. */
export const MAX_FOTOS = 40;
const INTERVALO = 60 * 5;

/** Fotos da rodada ao longo do tempo. Junto com a simulação determinística, permitem ir a qualquer instante. */
export class Fita {
  private fotos: Foto[] = [];
  private intervalo = INTERVALO;

  limpar(m: Mundo): void { this.fotos = [fotografar(m)]; this.intervalo = INTERVALO; }
  get quantas(): number { return this.fotos.length; }

  /** Chamado depois de cada passo. Só fotografa trecho que ainda não tem foto. */
  gravar(m: Mundo): void {
    if (m.tick % this.intervalo !== 0 || m.tick <= this.fotos[this.fotos.length - 1].tick) return;
    this.fotos.push(fotografar(m));
    if (this.fotos.length > MAX_FOTOS) { this.intervalo *= 2; this.fotos = this.fotos.filter((f) => f.tick % this.intervalo === 0); }
  }

  /** Leva o mundo para o ponto mais próximo antes do passo pedido. Se já dá para chegar andando dali, não mexe. */
  aproximar(m: Mundo, tick: number): void {
    let melhor = this.fotos[0];
    for (const f of this.fotos) if (f.tick <= tick) melhor = f;
    if (tick < m.tick || melhor.tick > m.tick) revelar(m, melhor);
  }
}
