import * as T from 'three';
import type { Apoio } from '../apoio.ts';
import { Lote } from '../lote.ts';
import { MAT, Molde } from '../malha.ts';
import { marcarDono } from '../pixel/pixel.ts';
import { type Receita, TEMPO, TETO } from './receitas.ts';

type Tipo = Receita['pedacos'][number];
interface Pedaco { tipo: Tipo; t: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; q: T.Quaternion; eixo: T.Vector3; giro: number; parado: boolean }
interface Fagulha { t: number; dur: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number }

const AZUL = '#3f7fd0', CINZA = '#5a5f68', PRETO = '#26262c', CARVAO = '#3a3230';
const FORMAS: Record<Tipo, () => T.BufferGeometry> = {
  casca: () => new Molde().por(new T.CylinderGeometry(0.24, 0.24, 0.4, 7, 1, true, 0, 2.2), AZUL).por(new T.CylinderGeometry(0.21, 0.21, 0.4, 7, 1, true, 0, 2.2), '#2b2f3a', 0, 0, 0, 0, 0, 0, 1, 0.98, 1).geometria(),
  valvula: () => new Molde().tubo('#2f63c9', 0.15, 0.15, 0.16, 0, 0, 0, 0, 0, 0, 8).tubo('#e0a02c', 0.06, 0.06, 0.16, 0, 0.13, 0, 0, 0, 0, 6).geometria(),
  chapa: () => new Molde().caixa(CINZA, 0.62, 0.07, 0.42, 0, 0, 0).caixa(CARVAO, 0.3, 0.08, 0.44, 0.2, 0.05, 0, 0, 0, 0.35).geometria(),
  capo: () => new Molde().caixa(CINZA, 1.05, 0.07, 0.62, 0, 0, -0.28, 0.18).caixa(CARVAO, 1.05, 0.07, 0.62, 0, 0, 0.28, -0.18).geometria(),
  roda: () => new Molde().tubo(PRETO, 0.3, 0.3, 0.2, 0, 0, 0, 0, 0, 0, 12).tubo('#d8dde2', 0.13, 0.13, 0.22, 0, 0, 0, 0, 0, 0, 8).geometria(),
  vidro: () => new Molde().caixa('#cfeef0', 0.3, 0.05, 0.22, 0, 0, 0).geometria(),
};
const DEITADO = 0.1, G = 13;

/** O que sai voando do estouro: pedaços grandes, que se reconhecem, giram, quicam e ficam um tempo no chão, e fagulhas compridas, que riscam o ar na direção em que vão. */
export class Pedacos {
  readonly grupo = new T.Group();
  private lotes = {} as Record<Tipo, Lote>;
  private riscos = new Lote(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffffff' }), TETO.fagulhas, { cores: true });
  private lista: Pedaco[] = []; private fagulhas: Fagulha[] = [];
  private apoio: Apoio; private o = new T.Object3D(); private v = new T.Vector3(); private dq = new T.Quaternion();
  private quente = [new T.Color('#fffbe0'), new T.Color('#ffd23f'), new T.Color('#ff6a1a')]; private cor = new T.Color();

  constructor(apoio: Apoio) {
    this.apoio = apoio; let i = 0;
    for (const t of Object.keys(FORMAS) as Tipo[]) { const mat = t === 'casca' ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide }) : MAT, l = new Lote(FORMAS[t](), mat, TETO.pedacos, { sombra: true, recebe: true }); marcarDono(l.malha, 41000 + i++ * 100); this.lotes[t] = l; this.grupo.add(l.malha); }
    this.grupo.add(this.riscos.malha);
  }
  limpar(): void { this.lista = []; this.fagulhas = []; }
  get quantos(): number { return this.lista.length + this.fagulhas.length; }

  lancar(x: number, y: number, z: number, r: Receita): void {
    const s = Math.random, n = r.pedacos.length, g0 = s() * 6.28;
    r.pedacos.forEach((tipo, i) => { const a = g0 + (i / n) * 6.28 + s() * 0.5, v = 1.8 + s() * 2.6; this.lista.push({ tipo, t: 0, x: x + Math.cos(a) * 0.5, y: y + 0.7, z: z + Math.sin(a) * 0.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 5.5 + s() * 3.5, q: new T.Quaternion().setFromEuler(new T.Euler(s() * 6, s() * 6, s() * 6)), eixo: new T.Vector3(s() - 0.5, s() - 0.5, s() - 0.5).normalize(), giro: 7 + s() * 9, parado: false }); });
    for (let i = 0; i < r.fagulhas; i++) { const a = s() * 6.28, alto = 0.15 + s() * 0.85, v = r.velFagulha * (0.55 + s() * 0.6), f = Math.sqrt(1 - alto * alto * 0.8); this.fagulhas.push({ t: 0, dur: 0.35 + s() * 0.5, x, y: y + r.meio, z, vx: Math.cos(a) * f * v, vy: alto * v, vz: Math.sin(a) * f * v, r: 0.05 + s() * 0.045 }); }
    if (this.lista.length > TETO.pedacos) this.lista.splice(0, this.lista.length - TETO.pedacos); if (this.fagulhas.length > TETO.fagulhas) this.fagulhas.splice(0, this.fagulhas.length - TETO.fagulhas);
  }

  atualizar(dt: number): void {
    const { o } = this; for (const l of Object.values(this.lotes)) l.limpar(); this.riscos.limpar();
    this.lista = this.lista.filter((p) => (p.t += dt) < TEMPO.pedaco);
    for (const p of this.lista) {
      if (!p.parado && dt > 0) this.voar(p, dt);
      o.position.set(p.x, p.y, p.z); o.quaternion.copy(p.q); o.scale.setScalar(Math.min(1, (TEMPO.pedaco - p.t) / TEMPO.some)); o.updateMatrix(); this.lotes[p.tipo].por(o.matrix);
    }
    this.fagulhas = this.fagulhas.filter((f) => (f.t += dt) < f.dur);
    for (const f of this.fagulhas) {
      f.vy -= G * 0.7 * dt; f.x += f.vx * dt; f.y = Math.max(this.apoio.altura(f.x, f.z) + 0.03, f.y + f.vy * dt); f.z += f.vz * dt;
      const u = f.t / f.dur, v = this.v.set(f.vx, f.vy, f.vz).length(); o.position.set(f.x, f.y, f.z); o.quaternion.setFromUnitVectors(EM_PE, this.v.normalize()); o.scale.set(f.r * (1 - u * 0.7), v * 0.075 * (1 - u * 0.6), f.r * (1 - u * 0.7)); o.updateMatrix();
      this.riscos.por(o.matrix, u < 0.4 ? this.cor.copy(this.quente[0]).lerp(this.quente[1], u / 0.4) : this.cor.copy(this.quente[1]).lerp(this.quente[2], (u - 0.4) / 0.6));
    }
    for (const l of Object.values(this.lotes)) l.fechar(); this.riscos.fechar();
  }
  private voar(p: Pedaco, dt: number): void {
    p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.q.premultiply(this.dq.setFromAxisAngle(p.eixo, p.giro * dt));
    const piso = this.apoio.altura(p.x, p.z) + DEITADO; if (p.y > piso) return;
    p.y = piso; if (p.vy > -2.2) { p.parado = true; this.apoio.inclinar(p.x, p.z, p.q).multiply(this.dq.setFromAxisAngle(EM_PE, p.giro)); return; } // assenta deitado no chão
    p.vy *= -0.36; p.vx *= 0.6; p.vz *= 0.6; p.giro *= 0.6;
  }
}
const EM_PE = new T.Vector3(0, 1, 0);
