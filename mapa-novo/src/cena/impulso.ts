/**
 * O único movimento que um acontecimento pode dar à câmera: um empurrão que desce e volta, sem oscilar. É medido em pixels da tela, então a aproximação não o aumenta.
 * Golpe, tiro e queda não chegam aqui. Só o que é raro, grande e está no quadro; depois de um impulso, a câmera descansa antes de aceitar outro.
 */
export const IMPULSO = { teto: 6, dura: 0.24, descanso: 2.6, padrao: 0.5 } as const;

export class Impulso {
  /** De 0 a 1, escolha de quem assiste. No zero a câmera nunca é tocada. */
  intensidade: number = IMPULSO.padrao;
  private t = Infinity; private forca = 0; private lado = 1;

  limpar(): void { this.t = Infinity; this.forca = 0; }
  /** forca de 0 a 1. Pedido durante o impulso ou o descanso se perde: não soma, não prolonga e não fica para depois. */
  pedir(forca: number): void {
    if (this.intensidade <= 0 || this.t < IMPULSO.descanso) return;
    this.t = 0; this.forca = Math.min(1, Math.max(0, forca)) * Math.min(1, this.intensidade); this.lado = -this.lado;
  }
  /** Anda no tempo de quem assiste, que é o que o olho sente em qualquer velocidade. Devolve o desvio em pixels. */
  quadro(dt: number): { x: number; y: number } {
    this.t += dt; const u = this.t / IMPULSO.dura; if (u >= 1 || this.intensidade <= 0) return PARADA;
    const v = Math.sin(u * Math.PI) * (1 - u) * 1.7 * this.forca * IMPULSO.teto; // 1,7 leva o pico da curva a 1
    return { x: v * 0.25 * this.lado, y: -v * 0.96 };
  }
}
const PARADA = { x: 0, y: 0 } as const;
