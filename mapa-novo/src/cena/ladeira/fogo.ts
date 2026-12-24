import * as T from 'three';
import { VIATURA } from '../../sim/ambiente/carro.ts';
import type { Chama } from '../../sim/fogo/chama.ts';
import type { Jato } from '../../sim/fogo/jato.ts';
import type { Mundo } from '../../sim/mundo.ts';
import { difAng } from '../../sim/util.ts';
import { Apoio } from '../apoio.ts';
import { Lote } from '../lote.ts';

/** Fogo, água e mangueira. Poucas cópias de formas simples; a dança das chamas é só do desenho e não toca na rodada. */
const LINGUAS = 7, GOTAS = 44, GOMOS = 16;
const BASE = new T.Color('#ffe45c'), MEIO = new T.Color('#ff9a1f'), PONTA = new T.Color('#e8431b');

function lingua(): T.BufferGeometry {
  const g = new T.ConeGeometry(0.2, 0.8, 6, 4).translate(0, 0.4, 0), y = g.getAttribute('position'), cores = new Float32Array(y.count * 3), c = new T.Color();
  for (let i = 0; i < y.count; i++) { const u = y.getY(i) / 0.8; (u < 0.5 ? c.lerpColors(BASE, MEIO, u * 2) : c.lerpColors(MEIO, PONTA, u * 2 - 1)).toArray(cores, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(cores, 3));
  return g;
}

export class Fogo {
  readonly grupo = new T.Group();
  private linguas = new Lote(lingua(), new T.MeshBasicMaterial({ vertexColors: true }), 9 * LINGUAS);
  private clarao = new Lote(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff9a2e', transparent: true, opacity: 0.24, depthWrite: false }), 9, { ordem: 1 });
  private gotas = new Lote(new T.IcosahedronGeometry(0.075, 0), new T.MeshStandardMaterial({ color: '#cfeeff', emissive: '#5fb4e6', emissiveIntensity: 0.45, roughness: 0.2 }), 2 * GOTAS);
  private gomos = new Lote(new T.CylinderGeometry(0.045, 0.045, 1, 6).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#e9d9a8', roughness: 0.8 }), 2 * (GOMOS + 1), { sombra: true, recebe: true });
  private o = new T.Object3D(); private apoio = new Apoio(); private a = new T.Vector3(); private b = new T.Vector3();
  constructor() { this.grupo.add(this.linguas.malha, this.clarao.malha, this.gotas.malha, this.gomos.malha); }

  atualizar(m: Mundo, k: number): void {
    const lotes = [this.linguas, this.clarao, this.gotas, this.gomos]; for (const l of lotes) l.limpar();
    if (m.chamas.length || m.brigada) this.apoio.situar(m.planta);
    for (const c of m.chamas) this.arder(m, c);
    for (const j of m.brigada?.jatos ?? []) { this.mangueira(m, j, k); if (j.ligado) this.agua(m, j, k); }
    for (const l of lotes) l.fechar();
  }

  private arder(m: Mundo, c: Chama): void {
    const { o } = this, noCarro = m.carros.some((q) => q.estado === 'queimado' && Math.hypot(q.x - c.x, q.z - c.z) < 1), base = c.y + (noCarro ? 0.85 : 0), f = 0.25 + c.forca * 0.95;
    for (let i = 0; i < LINGUAS; i++) {
      const a = i * 2.4 + c.x, r = i ? 0.13 + (i % 3) * 0.1 : 0, t = m.t * (7 + (i % 4)) + i * 1.9 + c.z;
      o.position.set(c.x + Math.cos(a) * r * (noCarro ? 2 : 1.2) * f, base, c.z + Math.sin(a) * r * f); o.rotation.set(Math.sin(t) * 0.16, t * 0.1, Math.cos(t * 0.8) * 0.16);
      const e = f * (i ? 0.85 : 1.35); o.scale.set(e, e * (1 + Math.sin(t * 1.3) * 0.28), e); o.updateMatrix(); this.linguas.por(o.matrix);
    }
    this.apoio.deitar(o, c.x, c.z, 0.035); o.scale.setScalar((0.9 + Math.sin(m.t * 11 + c.x) * 0.07) * (0.4 + f)); o.updateMatrix(); this.clarao.por(o.matrix);
  }

  /** Do esguicho até a viatura, largada no chão com folga. */
  private mangueira(m: Mundo, j: Jato, k: number): void {
    const p = m.pessoas[j.quem], v = m.carros[m.brigada!.viatura], { o, a, b } = this, x = p.px + (p.x - p.px) * k, z = p.pz + (p.z - p.pz) * k, dir = j.ligado ? j.dir : p.pdir + difAng(p.dir, p.pdir) * k;
    const y = p.y + (p.estado === 'caido' ? 0.2 : 0.62), fx = Math.sin(dir), fz = Math.cos(dir);
    o.position.set(x + fx * 0.42, y, z + fz * 0.42); o.rotation.set(0, dir, 0); o.scale.set(1.5, 1.5, 0.34); o.updateMatrix(); this.gomos.por(o.matrix);
    if (!v || v.estado === 'fora') return;
    const lado = z < v.z ? -1 : 1, tx = v.x - VIATURA.tomada, tz = v.z + lado * 0.8, dx = tx - x, dz = tz - z, n = Math.hypot(dx, dz) || 1;
    a.set(x + fx * 0.28, y, z + fz * 0.28);
    for (let i = 1; i <= GOMOS; i++) {
      const u = i / GOMOS, s = Math.sin(u * Math.PI * 3 + j.quem) * 0.35 * Math.sin(u * Math.PI), qx = x + dx * u - (dz / n) * s, qz = z + dz * u + (dx / n) * s;
      b.set(qx, i === GOMOS ? v.y + 0.55 : this.apoio.altura(qx, qz) + 0.05, qz);
      o.position.addVectors(a, b).multiplyScalar(0.5); o.scale.set(1, 1, a.distanceTo(b)); o.rotation.set(0, 0, 0); o.lookAt(b); o.updateMatrix(); this.gomos.por(o.matrix); a.copy(b);
    }
  }

  private agua(m: Mundo, j: Jato, k: number): void {
    const p = m.pessoas[j.quem], { o } = this, x = p.px + (p.x - p.px) * k, z = p.pz + (p.z - p.pz) * k, fx = Math.sin(j.dir), fz = Math.cos(j.dir), y0 = p.y + 0.62, fim = this.apoio.altura(x + fx * j.alcance, z + fz * j.alcance);
    for (let i = 0; i < GOTAS; i++) {
      const u = (i / GOTAS + m.t * 1.7) % 1, d = 0.55 + u * Math.max(0, j.alcance - 0.55), abre = u * 0.26, a = i * 2.4 + m.t * 5;
      o.position.set(x + fx * d + Math.cos(a) * abre, y0 + (fim - y0) * u * u + Math.sin(u * Math.PI) * 0.42 + Math.sin(a) * abre * 0.6, z + fz * d + Math.sin(a) * abre * 0.5);
      o.rotation.set(0, j.dir, 0); o.scale.set(0.8 + u * 0.9, 0.8 + u * 0.7, 2.6 - u * 1.2); o.updateMatrix(); this.gotas.por(o.matrix);
    }
  }
}
