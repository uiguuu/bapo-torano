import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import { Lote } from '../lote.ts';

/** As bolinhas do tiroteio experimental, com um rastro curto para o olho acompanhar. */
const RASTRO = 4;
export class Balas {
  private lote = new Lote(new T.IcosahedronGeometry(0.11, 1), new T.MeshBasicMaterial({ color: '#ffd23f' }), 64);
  readonly malha = this.lote.malha;
  private o = new T.Object3D();
  atualizar(m: Mundo, k: number): void {
    const { o } = this; this.lote.limpar();
    for (const b of m.tiros) for (let i = 0; i < RASTRO; i++) {
      const u = k - i * 0.55; if ((m.t - b.t) * 60 < i * 0.6) continue;
      o.position.set(b.px + (b.x - b.px) * u, b.py + (b.y - b.py) * u, b.pz + (b.z - b.pz) * u); o.scale.setScalar(1 - i * 0.21); o.updateMatrix(); this.lote.por(o.matrix);
    }
    this.lote.fechar();
  }
}
