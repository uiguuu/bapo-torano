import * as T from 'three';
import { Lote } from '../lote.ts';

const DURA = 2.2, MAX = 24;

/** Quando alguém morre, a alma sobe e some. É um aviso rápido que se vê de longe e não fica na tela. */
export class Almas {
  private vivas: { x: number; y: number; z: number; t: number }[] = [];
  private lote = new Lote(geoAlma(), new T.MeshBasicMaterial({ color: '#fdf4ff', transparent: true, opacity: 0.62, depthWrite: false }), MAX, { ordem: 3 });
  private o = new T.Object3D();
  readonly malha = this.lote.malha;

  limpar(): void { this.vivas = []; }
  soltar(x: number, y: number, z: number): void { this.vivas.push({ x, y, z, t: 0 }); }
  atualizar(dt: number): void {
    this.lote.limpar();
    this.vivas = this.vivas.filter((a) => (a.t += dt) < DURA);
    for (const a of this.vivas) {
      const u = a.t / DURA, e = 0.62 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 3);
      this.o.position.set(a.x + Math.sin(a.t * 4) * 0.12, a.y + 0.35 + u * 2.1, a.z); this.o.rotation.set(0, Math.sin(a.t * 3) * 0.5, 0); this.o.scale.setScalar(e); this.o.updateMatrix();
      this.lote.por(this.o.matrix);
    }
    this.lote.fechar();
  }
}

/** Cabeção redondo e corpo que afina até a ponta, como um Bapinho de lençol. */
function geoAlma(): T.BufferGeometry {
  const perfil: [number, number][] = [[0.02, 0], [0.12, 0.12], [0.2, 0.36], [0.24, 0.6], [0.42, 0.78], [0.46, 1], [0.36, 1.24], [0.16, 1.38], [0, 1.4]];
  return new T.LatheGeometry(perfil.map(([x, y]) => new T.Vector2(x, y)), 8);
}
