import * as T from 'three';
import { Lote } from '../lote.ts';

interface Particula { vida: number; dur: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; giro: number; cor: T.Color; pousa: boolean }
export interface Jato { n: number; cores: string[]; vel: number; dur: number; tam?: number; /** Fica no chão até sumir, como caco e lasca. */ pousa?: boolean; dx?: number; dz?: number }

const MAX = 1600, SAIDA_LENTA = 3;

/** Poeira, lascas, cacos e respingos. O sorteio aqui é só visual e não toca na semente da rodada. */
export class Particulas {
  private lista: Particula[] = [];
  private lote = new Lote(new T.TetrahedronGeometry(0.055), new T.MeshStandardMaterial({ roughness: 0.6 }), MAX, { cores: true, recebe: true });
  private o = new T.Object3D();
  readonly malha = this.lote.malha;

  /** Altura do chão embaixo de um ponto. */
  chao: (x: number, z: number) => number = () => 0;

  limpar(): void { this.lista = []; }

  soltar(x: number, y: number, z: number, j: Jato): void {
    for (let i = 0; i < j.n && this.lista.length < MAX; i++) {
      const a = Math.random() * 6.283, q = Math.random();
      this.lista.push({
        vida: 0, dur: j.dur * (0.7 + Math.random() * 0.6), x, y, z, vx: Math.cos(a) * j.vel * q + (j.dx ?? 0), vz: Math.sin(a) * j.vel * q + (j.dz ?? 0), vy: j.vel * (0.4 + Math.random() * 0.8),
        s: (j.tam ?? 1) * (0.6 + Math.random() * 0.8), giro: Math.random() * 6, cor: new T.Color(j.cores[i % j.cores.length]), pousa: j.pousa ?? false,
      });
    }
  }

  atualizar(dt: number): void {
    this.lote.limpar();
    this.lista = this.lista.filter((p) => (p.vida += dt) < p.dur);
    for (const p of this.lista) {
      const piso = this.chao(p.x, p.z) + 0.02;
      if (p.y > piso || p.vy > 0) { p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.giro += dt * 9; }
      if (p.y < piso) { p.y = piso; p.vy = p.vx = p.vz = 0; }
      this.o.position.set(p.x, p.y, p.z); this.o.rotation.set(p.giro, p.giro * 0.7, 0);
      this.o.scale.setScalar(p.s * (p.pousa ? Math.min(1, (p.dur - p.vida) / SAIDA_LENTA) : 1 - p.vida / p.dur)); this.o.updateMatrix();
      this.lote.por(this.o.matrix, p.cor);
    }
    this.lote.fechar();
  }
}
