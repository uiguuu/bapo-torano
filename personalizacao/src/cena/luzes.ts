import * as T from 'three';

/** A mesma luz do dia do jogo, com a sombra ajustada ao tamanho do que se vê. */
export class Luzes {
  readonly grupo = new T.Group();
  readonly sol = new T.DirectionalLight('#ffedcf', 2.5);
  constructor(meio: number, mapa = 1024) {
    const s = this.sol; s.castShadow = true; s.shadow.mapSize.set(mapa, mapa); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.radius = 3; s.position.set(9, 15, 8);
    const c = s.shadow.camera; c.left = c.bottom = -meio; c.right = c.top = meio; c.near = 1; c.far = 40; c.updateProjectionMatrix();
    this.grupo.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), s, s.target);
  }
}
