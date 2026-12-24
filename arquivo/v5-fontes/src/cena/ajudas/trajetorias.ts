import * as T from 'three';
import { hostil } from '../../sim/estados.ts';
import type { Mundo } from '../../sim/mundo.ts';
import type { Evento } from '../../sim/tipos.ts';
import { Lote } from '../lote.ts';

interface Rastro { obj: number; pts: T.Vector3[]; fim: number }
const DURA = 1.6, VERMELHO = new T.Color('#ff4a36'), LARANJA = new T.Color('#ff6a3c'), CLARO = new T.Color('#fff3d6');

/** Ajuda de diagnóstico: caminho dos arremessos, quem culpou quem, quem está em briga e quem apagou. */
export class Trajetorias {
  readonly grupo = new T.Group();
  private rastros: Rastro[] = [];
  private setas: { de: number; para: number; t: number }[] = [];
  private pontos = new Lote(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial(), 900, { cores: true });
  private aneis = new Lote(new T.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), 300, { cores: true, ordem: 2 });
  private estrelas = new Lote(new T.OctahedronGeometry(0.06), new T.MeshBasicMaterial({ color: '#ffd23f' }), 600);
  private o = new T.Object3D();
  private t = 0;

  constructor() { this.grupo.add(this.pontos.malha, this.aneis.malha, this.estrelas.malha); }
  limpar(): void { this.rastros = []; this.setas = []; }

  receber(e: Evento): void {
    if (e.tipo === 'arremesso') this.rastros.push({ obj: e.obj!, pts: [], fim: -1 });
    else if (e.tipo === 'motivo') this.setas.push({ de: e.a, para: e.b, t: 0 });
  }

  private por(l: Lote, x: number, y: number, z: number, e: number, cor?: T.Color): void {
    this.o.position.set(x, y, z); this.o.scale.setScalar(e); this.o.updateMatrix(); l.por(this.o.matrix, cor);
  }

  atualizar(m: Mundo, k: number, dt: number): void {
    this.t += dt;
    for (const l of [this.pontos, this.aneis, this.estrelas]) l.limpar();
    this.rastros = this.rastros.filter((r) => r.fim < 0 || this.t - r.fim < DURA);
    for (const r of this.rastros) this.rastro(m, r);
    this.setas = this.setas.filter((s) => (s.t += dt) < 1.7);
    for (const s of this.setas) {
      const a = m.pessoas[s.de], b = m.pessoas[s.para], n = Math.min(24, Math.floor(Math.hypot(b.x - a.x, b.z - a.z) / 0.24));
      for (let i = 1; i <= n && i / (n + 1) < s.t / 0.35; i++) { const u = i / (n + 1); this.por(this.pontos, a.x + (b.x - a.x) * u, 0.06 + a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u, 1, VERMELHO); }
      this.por(this.aneis, b.x, b.y + 0.03, b.z, 1.15, VERMELHO);
    }
    for (const p of m.pessoas) {
      if (hostil(p)) this.por(this.aneis, p.px + (p.x - p.px) * k, p.y + 0.028, p.pz + (p.z - p.pz) * k, 0.95, LARANJA);
      if (p.estado !== 'desmaiado') continue;
      for (let i = 0; i < 3; i++) { const a = this.t * 3.4 + i * 2.094; this.por(this.estrelas, p.x + Math.sin(p.queda) * 0.5 + Math.cos(a) * 0.4, p.y + 0.95, p.z + Math.cos(p.queda) * 0.5 + Math.sin(a) * 0.4, 1.15); }
    }
    for (const l of [this.pontos, this.aneis, this.estrelas]) l.fechar();
  }

  /** De onde saiu, por onde passou e onde bateu. */
  private rastro(m: Mundo, r: Rastro): void {
    const o = m.objetos[r.obj], ultimo = r.pts[r.pts.length - 1];
    if (r.fim < 0 && !o.ativo) r.fim = this.t;
    if (r.fim < 0 && (!ultimo || Math.hypot(o.x - ultimo.x, o.y - ultimo.y, o.z - ultimo.z) > 0.17)) r.pts.push(new T.Vector3(o.x, o.y, o.z));
    const some = r.fim < 0 ? 1 : Math.max(0, 1 - (this.t - r.fim) / DURA);
    r.pts.forEach((p, i) => this.por(this.pontos, p.x, p.y, p.z, (0.6 + 0.8 * (i / r.pts.length)) * Math.min(1, some * 1.6), CLARO));
    if (r.pts[0]) this.por(this.aneis, r.pts[0].x, m.chao(r.pts[0].x, r.pts[0].z) + 0.025, r.pts[0].z, 1.1 * some + 0.1, CLARO);
    if (r.fim >= 0 && ultimo) this.por(this.aneis, ultimo.x, m.chao(ultimo.x, ultimo.z) + 0.025, ultimo.z, (0.7 + (this.t - r.fim) * 0.8) * Math.min(1, some * 2), VERMELHO);
  }
}
