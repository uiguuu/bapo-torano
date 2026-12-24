import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import { Lote } from '../lote.ts';

/**
 * As bolas do tiroteio. Um risco cheio e curto, claro com borda escura, da bola para trás. Existe só enquanto a bola voa:
 * nasce na boca do trabuco, nunca passa do que ela já andou e some no impacto.
 */
const RISCO = 1.35, GROSSO = 0.085, BOLA = 0.15, BORDA = 0.075;
const DE = new T.Vector3(), ATE = new T.Vector3(), EIXO = new T.Vector3(), FRENTE = new T.Vector3(0, 0, 1);

export class Balas {
  readonly grupo = new T.Group();
  private bola = new Lote(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: '#fffbe0' }), 24);
  private risco = new Lote(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ff9a1f' }), 24);
  /** A borda é a mesma forma um pouco maior, vista por dentro: separa o tiro de parede clara, chão claro e gente. */
  private bordaBola = new Lote(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: '#2a0f14', side: T.BackSide }), 24);
  private bordaRisco = new Lote(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#2a0f14', side: T.BackSide }), 24);
  private lotes = [this.bola, this.risco, this.bordaBola, this.bordaRisco];
  private o = new T.Object3D();
  constructor() { this.grupo.add(...this.lotes.map((l) => l.malha)); }

  atualizar(m: Mundo, k: number): void {
    const { o } = this; for (const l of this.lotes) l.limpar();
    for (const b of m.tiros) {
      ATE.set(b.px + (b.x - b.px) * k, b.py + (b.y - b.py) * k, b.pz + (b.z - b.pz) * k); EIXO.set(b.vx, b.vy, b.vz); const v = EIXO.length(); EIXO.divideScalar(v);
      const c = Math.min(RISCO, Math.max(0.05, (m.t - b.t) * v)); DE.copy(ATE).addScaledVector(EIXO, -c / 2); o.quaternion.setFromUnitVectors(FRENTE, EIXO);
      const por = (l: Lote, onde: T.Vector3, x: number, y: number, z: number) => { o.position.copy(onde); o.scale.set(x, y, z); o.updateMatrix(); l.por(o.matrix); }, g = GROSSO + BORDA, r = BOLA + BORDA * 0.8;
      por(this.bordaRisco, DE, g + BORDA, g + BORDA, c + BORDA); por(this.bordaBola, ATE, r, r, r); por(this.risco, DE, GROSSO, GROSSO, c); por(this.bola, ATE, BOLA, BOLA, BOLA);
    }
    for (const l of this.lotes) l.fechar();
  }
}
