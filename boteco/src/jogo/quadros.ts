/** Quadros por segundo que a pessoa pode escolher. 0 é sem limite: um quadro por atualização do monitor. */
export const LIMITES_FPS = [30, 60, 0] as const;
export type LimiteFps = (typeof LIMITES_FPS)[number];
/** Quanto o ritmo pode passar do limite para ficar regular: 60 num monitor de 75 Hz mostra 75, porque pular um quadro em cada cinco engasga. */
const TOLERANCIA = 1.28, AMOSTRAS = 40;
/** Quantas medidas do monitor ficam na lembrança, uns 20 segundos, e o monitor mais lento que se espera, em ms. */
const LEMBRANCA = 30, COMUM = 1000 / 60;
/** De quantas em quantas atualizações do monitor sai um quadro. Sempre um número inteiro, então o intervalo entre quadros é sempre igual. */
export const passoDoMonitor = (hz: number, limite: LimiteFps): number => (limite ? Math.max(1, Math.ceil(hz / (limite * TOLERANCIA))) : 1);

/** Decide se a atualização de agora do monitor vira um quadro do jogo. */
export class Cadencia {
  limite: LimiteFps = 60;
  /** Duração de uma atualização do monitor, em ms, medida enquanto o jogo anda. */
  private periodo = 1000 / 60;
  private intervalos: number[] = []; private antes = 0; private ultimo = -Infinity;
  private medidas: number[] = [];
  /**
   * Quadros por segundo que o jogo devia mostrar neste monitor. Num computador que só dá conta de metade, todos os intervalos dobram e o monitor pareceria ter a metade do ritmo;
   * por isso vale a melhor medida recente, e nunca menos de 60 Hz.
   */
  get alvo(): number { const hz = 1000 / Math.min(COMUM, ...this.medidas); return hz / passoDoMonitor(hz, this.limite); }
  chegou(agora: number): boolean {
    const d = agora - this.antes; this.antes = agora; if (d > 1 && d < 100) this.intervalos.push(d);
    // Quadro pesado alonga alguns intervalos; os mais curtos são os que contam o ritmo do monitor.
    if (this.intervalos.length >= AMOSTRAS) { this.periodo = this.intervalos.sort((a, b) => a - b)[AMOSTRAS >> 2]; this.intervalos = []; this.medidas.push(this.periodo); if (this.medidas.length > LEMBRANCA) this.medidas.shift(); }
    if (agora - this.ultimo < (passoDoMonitor(1000 / this.periodo, this.limite) - 0.5) * this.periodo) return false;
    this.ultimo = agora; return true;
  }
}
