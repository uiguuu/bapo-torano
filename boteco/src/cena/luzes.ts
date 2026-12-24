import * as T from 'three';
import type { Limite } from '../sim/planta.ts';

const RAIO = new T.Vector3(9, 15, 8);

/** Luz do dia vindo da rua. A sombra cobre a área toda do cenário. */
export class Luzes {
  readonly grupo = new T.Group();
  private sol = new T.DirectionalLight('#ffedcf', 2.5);

  /** lado é o tamanho do mapa de sombra, em pixels. */
  constructor(lado = 2048) {
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(lado, lado);
    this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.025; this.sol.shadow.radius = 3;
    this.grupo.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), this.sol, this.sol.target);
  }
  enquadrar(l: Limite): void {
    const c = this.sol.shadow.camera, cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, meio = Math.max((l.x1 - l.x0) / 2 + 4, 12), longe = meio / 12;
    this.sol.target.position.set(cx, 0, cz);
    this.sol.position.copy(RAIO).multiplyScalar(longe).add(this.sol.target.position);
    c.left = -meio; c.right = meio; c.top = Math.max(10, (l.z1 - l.z0) / 2 + 5); c.bottom = -c.top; c.near = 1; c.far = 40 * longe;
    c.updateProjectionMatrix();
  }
}
