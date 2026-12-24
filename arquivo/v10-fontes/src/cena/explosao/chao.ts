import * as T from 'three';
import type { Apoio } from '../apoio.ts';
import { Lote } from '../lote.ts';
import { type Receita, TEMPO, TETO } from './receitas.ts';

/** Mancha de fuligem com pontas irregulares, para não parecer um disco. */
function mancha(): T.BufferGeometry {
  const f = new T.Shape(), N = 26; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = i % 2 ? 0.66 + ((i * 7) % 5) * 0.03 : 0.84 + ((i * 11) % 7) * 0.045; if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(r, 0); }
  return new T.ShapeGeometry(f).rotateX(-Math.PI / 2);
}
interface Onda { x: number; z: number; t: number; raio: number }

/** O que a explosão faz no chão: um anel claro e grosso até onde ela alcança, e a marca escura que fica até o fim da rodada. */
export class Chao {
  readonly grupo = new T.Group();
  private apoio: Apoio;
  private aneis = new Lote(new T.RingGeometry(0.78, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.8, depthWrite: false }), TETO.ondas, { ordem: 1 });
  private escuras = new Lote(mancha(), new T.MeshBasicMaterial({ color: '#2a1d18', transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), TETO.manchas);
  private ondas: Onda[] = []; private manchas: { x: number; z: number; raio: number }[] = []; private o = new T.Object3D();
  constructor(apoio: Apoio) { this.apoio = apoio; this.grupo.add(this.escuras.malha, this.aneis.malha); }
  limpar(): void { this.ondas = []; this.manchas = []; }
  get marcas(): number { return this.manchas.length; }

  /** alcance é o raio de verdade da simulação: o anel mostra até onde a explosão pegou. */
  onda(x: number, z: number, alcance: number): void { this.ondas.push({ x, z, t: 0, raio: alcance }); if (this.ondas.length > TETO.ondas) this.ondas.shift(); }
  manchar(x: number, z: number, r: Receita): void { this.manchas.push({ x, z, raio: r.mancha }); if (this.manchas.length > TETO.manchas) this.manchas.shift(); }

  atualizar(dt: number): void {
    const { o } = this; this.aneis.limpar(); this.escuras.limpar();
    this.manchas.forEach((q, i) => { this.apoio.deitar(o, q.x, q.z, 0.034 + (i % 4) * 0.002, q.x * 3 + q.z); o.scale.set(q.raio, 1, q.raio); o.updateMatrix(); this.escuras.por(o.matrix); });
    this.ondas = this.ondas.filter((v) => (v.t += dt) < TEMPO.onda);
    for (const v of this.ondas) { const u = v.t / TEMPO.onda, s = (0.25 + 0.75 * (1 - (1 - u) ** 2.4)) * v.raio * (u > 0.8 ? 1 + (u - 0.8) * 0.2 : 1); this.apoio.deitar(o, v.x, v.z, 0.06); o.scale.setScalar(s); o.updateMatrix(); this.aneis.por(o.matrix); }
    this.aneis.fechar(); this.escuras.fechar();
  }
}
