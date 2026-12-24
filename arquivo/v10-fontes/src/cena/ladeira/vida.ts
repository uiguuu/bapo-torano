import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import { hostil } from '../../sim/estados.ts';
import { ALTO } from '../../sim/ladeira/terreno.ts';
import { Lote } from '../lote.ts';
import { malha, MAT, Molde } from '../malha.ts';

/** O bairro além das pessoas: pombos que voam quando a briga chega perto, um vira-lata caramelo na calçada, bandeirinhas e roupa no varal. Só desenho: a simulação não sabe que existem. */

const BANDOS = [{ x: -7.4, z: 1.7 }, { x: 9.2, z: 19.5 }, { x: 14.8, z: -5 }], POR_BANDO = 5, SUSTO = 3.4, VOLTA = 9, VOO = 1.5;
interface Pombo { x: number; z: number; fase: number; fugiu: number; rumo: number }

const geoPombo = () => new Molde().bola('#8d93a3', 0.1, 0, 0.13, 0).bola('#6d7386', 0.062, 0, 0.23, 0.08).caixa('#e0a02c', 0.02, 0.02, 0.05, 0, 0.225, 0.155).caixa('#5b6072', 0.09, 0.03, 0.13, 0, 0.14, -0.12).geometria();
const geoAsa = () => new Molde().caixa('#b9bfcc', 0.17, 0.015, 0.11, 0.11, 0, 0).geometria();
const C = '#c98a3f', B = '#f0d9ae', P = '#2a1c14';
const geoCao = () => new Molde().caixa(C, 0.2, 0.2, 0.46, 0, 0.36, 0).caixa(B, 0.14, 0.05, 0.36, 0, 0.255, 0.02).caixa(C, 0.2, 0.19, 0.19, 0, 0.53, 0.28).caixa(B, 0.1, 0.09, 0.12, 0, 0.49, 0.42).caixa(P, 0.05, 0.04, 0.03, 0, 0.52, 0.485)
  .caixa('#8f5c26', 0.05, 0.12, 0.06, -0.1, 0.62, 0.25, 0, 0, 0.3).caixa('#8f5c26', 0.05, 0.12, 0.06, 0.1, 0.62, 0.25, 0, 0, -0.3).caixa(P, 0.03, 0.03, 0.02, -0.05, 0.56, 0.38).caixa(P, 0.03, 0.03, 0.02, 0.05, 0.56, 0.38).geometria();
const geoPata = () => new Molde().caixa(C, 0.055, 0.28, 0.06, 0, -0.13, 0).geometria();
const geoRabo = () => new Molde().caixa(C, 0.05, 0.24, 0.05, 0, 0.1, 0).geometria();

/** Fio de bandeirinhas na fachada de baixo do bar e roupa secando na laje de trás. Ficam contra parede e telhado, nunca na frente de alguém. */
function enfeites(): T.Mesh {
  const m = new Molde(), COR = ['#d8432f', '#ffd45e', '#2f9d63', '#3f7fd0', '#f5f0e2'];
  for (const [x0, x1] of [[-3.6, 4], [4, 11.6]]) for (let i = 0; i < 15; i++) { const u = i / 14, y = ALTO - 0.32 - Math.sin(u * Math.PI) * 0.3; m.por(new T.ConeGeometry(0.13, 0.24, 3), COR[i % 5], x0 + (x1 - x0) * u, y, 4.46, Math.PI, 0, 0); }
  const y = ALTO + 4.25; for (const x of [0.4, 5.4]) m.tubo('#8a8f98', 0.03, 0.03, 1.1, x, y - 0.4, -6.4, 0, 0, 0, 6);
  m.caixa('#e8e8e8', 5, 0.02, 0.02, 2.9, y, -6.4); ['#f5f0e2', '#3f7fd0', '#d8432f', '#ffd45e', '#f5f0e2', '#2f9d63'].forEach((c, i) => m.caixa(c, 0.5, i % 2 ? 0.42 : 0.62, 0.03, 0.9 + i * 0.8, y - (i % 2 ? 0.22 : 0.32), -6.4));
  return malha(m.geometria());
}

export class Vida {
  readonly grupo = new T.Group();
  private corpos = new Lote(geoPombo(), MAT, BANDOS.length * POR_BANDO, { sombra: true });
  private asas = new Lote(geoAsa(), MAT, BANDOS.length * POR_BANDO * 2, { sombra: true });
  private pombos: Pombo[] = BANDOS.flatMap((b, i) => Array.from({ length: POR_BANDO }, (_, j) => ({ x: b.x + Math.cos(j * 2.4 + i) * (0.4 + j * 0.16), z: b.z + Math.sin(j * 2.4 + i) * (0.35 + j * 0.12), fase: j * 1.9 + i, fugiu: -99, rumo: j * 1.3 })));
  private cao = new T.Group(); private patas: T.Mesh[] = []; private rabo: T.Mesh;
  private x = -8; private alvo = 9; private t = 0; private dir = Math.PI / 2; private descanso = 0;
  private o = new T.Object3D(); private semente = -1;

  constructor() {
    const parte = (g: T.BufferGeometry) => { const p = malha(g); this.cao.add(p); return p; }; parte(geoCao());
    for (const [x, z] of [[-0.07, 0.17], [0.07, 0.17], [-0.07, -0.17], [0.07, -0.17]]) { const p = parte(geoPata()); p.position.set(x, 0.28, z); this.patas.push(p); }
    this.rabo = parte(geoRabo()); this.rabo.position.set(0, 0.44, -0.22); this.grupo.add(this.corpos.malha, this.asas.malha, this.cao, enfeites());
  }

  atualizar(m: Mundo): void {
    if (m.semente !== this.semente || m.t < this.t) { this.semente = m.semente; for (const p of this.pombos) p.fugiu = -99; this.x = -8; this.alvo = 9; this.descanso = 0; this.t = m.t; }
    const dt = Math.min(0.1, m.t - this.t); this.t = m.t; this.voar(m); this.andar(m, dt);
  }
  private voar(m: Mundo): void {
    const { o } = this; this.corpos.limpar(); this.asas.limpar();
    for (const p of this.pombos) {
      if (m.t - p.fugiu > VOLTA && m.gentePerto.perto(p.x, p.z).some((i) => { const q = m.pessoas[i]; return (hostil(q) || q.estado === 'fugindo' || q.estado === 'voando') && Math.hypot(q.x - p.x, q.z - p.z) < SUSTO; })) p.fugiu = m.t;
      const u = (m.t - p.fugiu) / VOO, volta = (p.fugiu + VOLTA - m.t) / VOO, k = u < 1 ? u : volta < 1 && volta > 0 ? volta : u < VOLTA / VOO ? 2 : 0; if (k > 1) continue; // está longe
      const anda = k ? 0 : Math.sin(m.t * 0.5 + p.fase) * 0.35, giro = p.rumo + (k ? 0 : Math.sin(m.t * 0.23 + p.fase) * 2), x = p.x + Math.sin(giro) * anda * 0.4 + Math.sin(p.rumo) * k * 4.5, z = p.z + Math.cos(giro) * anda * 0.4 - k * 3;
      const y = m.chao(p.x, p.z) + k * 5, bica = k ? 0 : Math.max(0, Math.sin(m.t * 3.1 + p.fase * 3)) * 0.5; o.position.set(x, y, z); o.rotation.set(bica, giro, 0, 'YXZ'); o.scale.setScalar(1.25); o.updateMatrix(); this.corpos.por(o.matrix);
      for (const s of [0, Math.PI]) { o.position.set(x, y + 0.2, z); o.rotation.set(0, giro + s, k ? Math.sin(m.t * 38 + p.fase) * 0.9 : -1.25, 'YXZ'); o.updateMatrix(); this.asas.por(o.matrix); }
    }
    this.corpos.fechar(); this.asas.fechar();
  }
  /** Vai e vem na calçada de baixo. Com briga por perto, dispara para o outro lado; sem, para e abana o rabo. */
  private andar(m: Mundo, dt: number): void {
    const z = 13.5, perto = m.gentePerto.perto(this.x, z).map((i) => m.pessoas[i]).find((q) => hostil(q) && Math.hypot(q.x - this.x, q.z - z) < 3.6);
    if (perto) { this.alvo = Math.max(-10.5, Math.min(11, this.x + (this.x > perto.x ? 9 : -9))); if (Math.abs(this.alvo - this.x) < 2) this.alvo = this.x > 0 ? -9 : 10; this.descanso = 0; }
    const falta = this.alvo - this.x, v = perto || m.t - m.tViolencia < 1 ? 4.2 : 1.1; this.descanso -= dt;
    if (Math.abs(falta) < 0.15) { this.descanso = 5; this.alvo = this.x > 0 ? -9.5 + (m.tick % 5) : 5 + (m.tick % 6); }
    const andando = this.descanso <= 0, passo = andando ? Math.sign(falta) * v * dt : 0; this.x += Math.abs(passo) > Math.abs(falta) ? falta : passo;
    if (andando) this.dir += ((falta > 0 ? Math.PI / 2 : -Math.PI / 2) - this.dir) * Math.min(1, dt * 8);
    const corre = andando ? Math.sin(m.t * (v > 2 ? 24 : 11)) * (v > 2 ? 0.85 : 0.45) : 0;
    this.cao.position.set(this.x, m.chao(this.x, z) + Math.abs(corre) * 0.05, z); this.cao.rotation.y = this.dir; this.cao.scale.setScalar(1.25);
    this.patas.forEach((p, i) => { p.rotation.x = i === 0 || i === 3 ? corre : -corre; }); this.rabo.rotation.set(-0.5, 0, Math.sin(m.t * (andando ? 7 : 16)) * 0.6);
  }
}
