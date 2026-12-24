const PESO = 0.05;

/** Média móvel do ritmo em que a tela mostra os quadros. O monitor limita este número. Medição de verdade fica em medicao/. */
export class Ritmo {
  exibidos = 60;
  quadro(segundos: number): void { if (segundos > 0 && segundos < 1) this.exibidos += (1 / segundos - this.exibidos) * PESO; }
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
