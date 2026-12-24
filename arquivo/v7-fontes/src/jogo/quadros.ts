const PESO = 0.05;

/** Médias móveis do laço do jogo, para o diagnóstico. Medição de verdade fica em medicao/. */
export class Quadros {
  /** Ritmo em que a tela mostrou os quadros. O monitor limita este número. */
  exibidos = 60;
  simulacao = 0;
  desenho = 0;
  gpu: number | null = null;
  private suave = (de: number, para: number) => de + (para - de) * PESO;

  ritmo(segundos: number): void { if (segundos > 0 && segundos < 1) this.exibidos = this.suave(this.exibidos, 1 / segundos); }
  custo(simulacao: number, desenho: number): void { this.simulacao = this.suave(this.simulacao, simulacao); this.desenho = this.suave(this.desenho, desenho); }
  placa(ms: number | null): void { if (ms !== null) this.gpu = this.gpu === null ? ms : this.suave(this.gpu, ms); }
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
