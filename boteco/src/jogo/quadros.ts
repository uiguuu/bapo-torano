const PESO = 0.05;

/** Média móvel do ritmo em que a tela mostra os quadros. O monitor limita este número. Medição de verdade fica em medicao/. */
export class Ritmo {
  exibidos = 60;
  quadro(segundos: number): void { if (segundos > 0 && segundos < 1) this.exibidos += (1 / segundos - this.exibidos) * PESO; }
}

/** Quadros por segundo que a pessoa pode escolher. 0 é sem limite: um quadro por atualização do monitor. */
export const LIMITES_FPS = [30, 60, 0] as const;
export type LimiteFps = (typeof LIMITES_FPS)[number];
/** Quanto o ritmo pode passar do limite para ficar regular: 60 num monitor de 75 Hz mostra 75, porque pular um quadro em cada cinco engasga. */
const TOLERANCIA = 1.28, AMOSTRAS = 40;
/** De quantas em quantas atualizações do monitor sai um quadro. Sempre um número inteiro, então o intervalo entre quadros é sempre igual. */
export const passoDoMonitor = (hz: number, limite: LimiteFps): number => (limite ? Math.max(1, Math.ceil(hz / (limite * TOLERANCIA))) : 1);

/** Decide se a atualização de agora do monitor vira um quadro do jogo. */
export class Cadencia {
  limite: LimiteFps = 60;
  /** Duração de uma atualização do monitor, em ms, medida enquanto o jogo anda. */
  private periodo = 1000 / 60;
  private intervalos: number[] = []; private antes = 0; private ultimo = -Infinity;
  /** Quadros por segundo que o jogo tenta mostrar neste monitor. */
  get alvo(): number { const hz = 1000 / this.periodo; return hz / passoDoMonitor(hz, this.limite); }
  chegou(agora: number): boolean {
    const d = agora - this.antes; this.antes = agora; if (d > 1 && d < 100) this.intervalos.push(d);
    // Quadro pesado alonga alguns intervalos; os mais curtos são os que contam o ritmo do monitor.
    if (this.intervalos.length >= AMOSTRAS) { this.periodo = this.intervalos.sort((a, b) => a - b)[AMOSTRAS >> 2]; this.intervalos = []; }
    if (agora - this.ultimo < (passoDoMonitor(1000 / this.periodo, this.limite) - 0.5) * this.periodo) return false;
    this.ultimo = agora; return true;
  }
}

/** Em máquina lenta, reduz a resolução interna antes de perder fluidez. Só vale no jogo; a medição não usa. */
export class Qualidade {
  proporcao = Math.min(2, devicePixelRatio || 1);
  private lento = 0;
  /** True quando acabou de baixar. */
  conferir(exibidos: number, segundos: number): boolean {
    this.lento = exibidos < 42 && segundos < 0.5 ? this.lento + segundos : 0;
    if (this.lento < 4 || this.proporcao <= 1) return false;
    this.proporcao = Math.max(1, this.proporcao - 0.5); this.lento = 0;
    return true;
  }
}
