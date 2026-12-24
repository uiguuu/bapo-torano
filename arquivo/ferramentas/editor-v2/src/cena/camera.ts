import * as T from 'three';
import { prender } from '../modelo/limites.ts';
import type { Ret } from '../modelo/tipos.ts';

/** Ângulos da câmera do jogo. A prévia abre com eles e volta a eles com um botão. */
export const JOGO = { giro: 0.36, inclina: 0.7 } as const;

/** Do detalhe de um móvel ao maior terreno inteiro numa janela estreita. */
const ALTURA = [3, 900] as const;

/** Câmera ortográfica da prévia. altura é quantos metros cabem na vertical da tela. */
export class Camera {
  readonly cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  giro: number = JOGO.giro; inclina: number = JOGO.inclina; altura = 30;
  readonly alvo = new T.Vector3();
  private w = 1; private h = 1;
  /** Enquadramento em uso, enquanto ninguém mexer na câmera. */
  private quadro: [Ret, number, number] | null = null;

  tamanho(w: number, h: number): void { this.w = Math.max(1, w); this.h = Math.max(1, h); if (this.quadro) this.enquadrar(...this.quadro); else this.aplicar(); }
  irPara(x: number, z: number, altura: number, y = 0): void { this.quadro = null; this.alvo.set(x, y, z); this.altura = Math.min(this.altura, altura); this.aplicar(); }
  aplicar(): void {
    const h = this.altura / 2, l = (h * this.w) / this.h, { giro: g, inclina: p } = this;
    Object.assign(this.cam, { left: -l, right: l, top: h, bottom: -h }); this.cam.updateProjectionMatrix();
    this.cam.position.set(Math.sin(g) * Math.cos(p), Math.sin(p), Math.cos(g) * Math.cos(p)).multiplyScalar(400).add(this.alvo);
    this.cam.lookAt(this.alvo); this.cam.updateMatrixWorld();
  }
  private get metrosPorPixel(): number { return this.altura / this.h; }
  arrastar(dx: number, dy: number): void {
    this.quadro = null;
    const u = this.metrosPorPixel, c = Math.cos(this.giro), s = Math.sin(this.giro), f = (-dy * u) / Math.sin(this.inclina), d = -dx * u;
    this.alvo.x = prender(this.alvo.x + c * d + s * f, [-120, 120]); this.alvo.z = prender(this.alvo.z - s * d + c * f, [-120, 120]); this.aplicar();
  }
  rodar(dx: number, dy: number): void { this.giro -= dx * 0.008; this.inclina = prender(this.inclina + dy * 0.006, [0.3, 1.5]); this.aplicar(); }
  /** f maior que 1 aproxima, mantendo parado o ponto do chão que está sob (px, py), em pixels a partir do meio. */
  aproximar(f: number, px = 0, py = 0): void {
    this.quadro = null; const antes = this.metrosPorPixel; this.altura = prender(this.altura / f, ALTURA);
    const k = this.metrosPorPixel / antes - 1; this.arrastar(px * k * antes / this.metrosPorPixel, py * k * antes / this.metrosPorPixel);
  }
  /** baixo e alto: entre que alturas está o que precisa caber. */
  enquadrar(r: Ret, alto = 3, baixo = 0): void {
    this.quadro = [r, alto, baixo];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const c = Math.cos(this.giro), s = Math.sin(this.giro), sp = Math.sin(this.inclina), cp = Math.cos(this.inclina);
    for (const x of [r.x0, r.x1]) for (const z of [r.z0, r.z1]) for (const y of [baixo, alto]) { const px = x * c - z * s, py = y * cp - (x * s + z * c) * sp; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    this.altura = prender(Math.max(y1 - y0, ((x1 - x0) * this.h) / this.w) * 1.08, ALTURA);
    const cx = (x0 + x1) / 2, f = -(y0 + y1) / 2 / sp; this.alvo.set(cx * c + f * s, 0, -cx * s + f * c); this.aplicar();
  }
}
