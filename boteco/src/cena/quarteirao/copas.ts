import * as T from 'three';
import { hostil } from '../../sim/estados.ts';
import type { Mundo } from '../../sim/mundo.ts';
import type { Ret } from '../../sim/planta.ts';
import type { Pessoa } from '../../sim/tipos.ts';
import type { Relevo } from '../../sim/relevo.ts';
import { DESVIO_POR_ALTURA } from '../camera.ts';
import { malha } from '../malha.ts';
import { pintarMoveis } from './objetos.ts';

/** O que é alto o bastante para tapar uma briga: copas e a cobertura do ponto de ônibus. Fica quase transparente quando a ação passa por trás. */
const ALTOS: Readonly<Record<string, { altura: number; raio: number }>> = { arvore: { altura: 2.4, raio: 1.05 }, coqueiro: { altura: 2.5, raio: 1.25 }, ponto: { altura: 2.3, raio: 1.7 } };
export const TAPAM: ReadonlySet<string> = new Set(Object.keys(ALTOS));
const SOBRA = 0.22;

const interessa = (p: Pessoa) => hostil(p) || p.estado === 'segurado' || p.estado === 'voando' || p.estado === 'carregado' || p.estado === 'cambaleando' || (p.envolvido && p.estado === 'caido');

export class Copas {
  readonly grupo = new T.Group();
  private pecas: { x: number; z: number; fundo: number; raio: number; mat: T.MeshStandardMaterial; malha: T.Mesh; pe: T.Vector3; vai: number; vel: number }[] = [];
  private vistas = new Map<number, number>(); private t = 0;

  constructor(fixos: readonly Ret[], relevo: Relevo | null = null) {
    for (const r of fixos) {
      const a = ALTOS[r.nome]; if (!a) continue;
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), pe = new T.Vector3((r.x0 + r.x1) / 2, r.base ?? 0, (r.z0 + r.z1) / 2), corpo = malha(pintarMoveis([r], new Set(), relevo).translate(-pe.x, -pe.y, -pe.z), mat), h = (r.base ?? 0) + a.altura - 0.8; // 0,8 é o meio do corpo de quem passa
      corpo.position.copy(pe); this.pecas.push({ pe, vai: 0, vel: 0, fundo: relevo ? (r.z0 + r.z1) / 2 + 0.3 : Infinity, x: (r.x0 + r.x1) / 2 + DESVIO_POR_ALTURA.x * h, z: (r.z0 + r.z1) / 2 + DESVIO_POR_ALTURA.z * h, raio: a.raio, mat, malha: corpo }); this.grupo.add(corpo);
    }
  }
  /** Explosão por perto verga a copa para longe e ela volta balançando, presa pelo pé. */
  private balancar(m: Mundo): void {
    const pulou = m.t - this.t > 0.5, dt = Math.min(1 / 20, Math.max(0, m.t - this.t)); if (m.t < this.t) { this.vistas.clear(); for (const c of this.pecas) c.vai = c.vel = 0; } this.t = m.t;
    const novos: [number, number, number][] = []; m.botijoes.forEach((b, i) => { if (b.estado === 'explodiu' && !this.vistas.has(i)) { this.vistas.set(i, m.t); if (!pulou) novos.push([b.x, b.z, 5]); } });
    m.carros.forEach((c, i) => { if (c.estado !== 'queimado') this.vistas.delete(1000 + i); else if (!this.vistas.has(1000 + i)) { this.vistas.set(1000 + i, m.t); if (!pulou) novos.push([c.x, c.z, 7]); } });
    for (const c of this.pecas) {
      for (const [x, z, alcance] of novos) { const d = Math.hypot(c.pe.x - x, c.pe.z - z); if (d < alcance) c.vel += (c.pe.x >= x ? -1 : 1) * 2.6 * (1 - d / alcance); }
      if (!c.vel && !c.vai) continue;
      c.vel += (-c.vai * 95 - c.vel * 3.4) * dt; c.vai += c.vel * dt; if (Math.abs(c.vai) < 5e-4 && Math.abs(c.vel) < 5e-3) c.vai = c.vel = 0; c.malha.rotation.z = c.vai;
    }
  }
  atualizar(m: Mundo, selecionado: number): void {
    this.balancar(m);
    for (const c of this.pecas) {
      const tapa = m.pessoas.some((p) => (p.id === selecionado || interessa(p)) && p.z < c.fundo && Math.hypot(p.x + DESVIO_POR_ALTURA.x * m.chao(p.x, p.z) - c.x, (p.z + DESVIO_POR_ALTURA.z * m.chao(p.x, p.z) - c.z) * 0.72) < c.raio), quer = tapa ? SOBRA : 1;
      if (Math.abs(c.mat.opacity - quer) < 0.01) { if (c.mat.opacity !== quer) { c.mat.opacity = quer; if (quer === 1) { c.mat.transparent = false; c.mat.depthWrite = true; c.mat.needsUpdate = true; } } continue; }
      if (!c.mat.transparent) { c.mat.transparent = true; c.mat.depthWrite = false; c.mat.needsUpdate = true; }
      c.mat.opacity += (quer - c.mat.opacity) * 0.14;
    }
  }
}
