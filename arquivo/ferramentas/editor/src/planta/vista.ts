import { prender } from '../modelo/limites.ts';
import type { Ret } from '../modelo/tipos.ts';

/** Onde a planta está sendo olhada: centro em metros e quantos pixels vale um metro. */
export class Vista {
  x = 0; z = 0; escala = 20; w = 1; h = 1;
  /** O enquadramento em uso, enquanto ninguém mexer na vista. Mudar o tamanho da janela enquadra de novo. */
  private quadro: [Ret, number] | null = null;
  tamanho(w: number, h: number): void { this.w = Math.max(1, w); this.h = Math.max(1, h); if (this.quadro) this.enquadrar(...this.quadro); }
  paraTela(x: number, z: number): [number, number] { return [(x - this.x) * this.escala + this.w / 2, (z - this.z) * this.escala + this.h / 2]; }
  paraMapa(px: number, py: number): [number, number] { return [(px - this.w / 2) / this.escala + this.x, (py - this.h / 2) / this.escala + this.z]; }
  arrastar(dx: number, dy: number): void { if (!dx && !dy) return; this.quadro = null; this.x = prender(this.x - dx / this.escala, [-130, 130]); this.z = prender(this.z - dy / this.escala, [-130, 130]); }
  /** Aproxima mantendo parado o ponto sob o ponteiro. */
  aproximar(f: number, px = this.w / 2, py = this.h / 2): void { this.quadro = null; const [x, z] = this.paraMapa(px, py); this.escala = prender(this.escala * f, [2, 220]); const [a, b] = this.paraMapa(px, py); this.x += x - a; this.z += z - b; }
  enquadrar(r: Ret, folga = 34): void { this.quadro = [r, folga]; this.x = (r.x0 + r.x1) / 2; this.z = (r.z0 + r.z1) / 2; this.escala = prender(Math.min((this.w - folga * 2) / Math.max(0.5, r.x1 - r.x0), (this.h - folga * 2) / Math.max(0.5, r.z1 - r.z0)), [2, 90]); }
  irPara(x: number, z: number): void { this.quadro = null; this.x = x; this.z = z; this.escala = Math.max(this.escala, 34); }
}
