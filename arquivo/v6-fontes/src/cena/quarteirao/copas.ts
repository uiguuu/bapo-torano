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
  private pecas: { x: number; z: number; fundo: number; raio: number; mat: T.MeshStandardMaterial; malha: T.Mesh }[] = [];

  constructor(fixos: readonly Ret[], relevo: Relevo | null = null) {
    for (const r of fixos) {
      const a = ALTOS[r.nome]; if (!a) continue;
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), corpo = malha(pintarMoveis([r], new Set(), relevo), mat), h = (r.base ?? 0) + a.altura - 0.8; // 0,8 é o meio do corpo de quem passa
      this.pecas.push({ fundo: relevo ? (r.z0 + r.z1) / 2 + 0.3 : Infinity, x: (r.x0 + r.x1) / 2 + DESVIO_POR_ALTURA.x * h, z: (r.z0 + r.z1) / 2 + DESVIO_POR_ALTURA.z * h, raio: a.raio, mat, malha: corpo }); this.grupo.add(corpo);
    }
  }
  atualizar(m: Mundo, selecionado: number): void {
    for (const c of this.pecas) {
      const tapa = m.pessoas.some((p) => (p.id === selecionado || interessa(p)) && p.z < c.fundo && Math.hypot(p.x + DESVIO_POR_ALTURA.x * m.chao(p.x, p.z) - c.x, (p.z + DESVIO_POR_ALTURA.z * m.chao(p.x, p.z) - c.z) * 0.72) < c.raio), quer = tapa ? SOBRA : 1;
      if (Math.abs(c.mat.opacity - quer) < 0.01) { if (c.mat.opacity !== quer) { c.mat.opacity = quer; if (quer === 1) { c.mat.transparent = false; c.mat.depthWrite = true; c.mat.needsUpdate = true; } } continue; }
      if (!c.mat.transparent) { c.mat.transparent = true; c.mat.depthWrite = false; c.mat.needsUpdate = true; }
      c.mat.opacity += (quer - c.mat.opacity) * 0.14;
    }
  }
}
