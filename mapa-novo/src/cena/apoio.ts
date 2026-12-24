import * as T from 'three';
import type { Planta } from '../sim/planta.ts';

/** Onde o desenho encosta no chão. Num mapa plano tudo fica em y = 0; na ladeira, manchas, sombras e corpos deitados acompanham a inclinação. */
const CIMA = new T.Vector3(0, 1, 0), NORMAL = new T.Vector3(), GIRO = new T.Quaternion();

export class Apoio {
  private planta: Planta | null = null;
  situar(p: Planta): void { this.planta = p; }
  altura = (x: number, z: number): number => this.planta?.relevo?.altura(x, z) ?? 0;

  /** Rotação que leva um disco deitado a ficar rente ao piso naquele ponto. */
  inclinar(x: number, z: number, q: T.Quaternion): T.Quaternion {
    const r = this.planta?.relevo; if (!r) return q.identity();
    const s = r.inclinacao(x, z); return q.setFromUnitVectors(CIMA, NORMAL.set(-s.x, 1, -s.z).normalize());
  }
  /** Deita um objeto no chão, um dedo acima dele, girado em torno da própria normal. */
  deitar(o: T.Object3D, x: number, z: number, folga: number, giro = 0): void {
    o.position.set(x, this.altura(x, z) + folga, z);
    this.inclinar(x, z, o.quaternion).multiply(GIRO.setFromAxisAngle(CIMA, giro));
  }
}
