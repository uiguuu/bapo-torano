import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import { Apoio } from '../apoio.ts';
import { Molde, malha } from '../malha.ts';

/** Botijões azuis. Parados quando inteiros; chiando, pulam, incham e avermelham até estourar. */
export class Botijoes {
  readonly grupo = new T.Group();
  private pecas: { corpo: T.Mesh; queimado: T.Mesh; mat: T.MeshStandardMaterial }[] = [];

  private montar(m: Mundo): void {
    this.grupo.clear();
    const corpo = new Molde().tubo('#3f7fd0', 0.2, 0.2, 0.36, 0, 0.26, 0, 0, 0, 0, 12).bola('#3f7fd0', 0.2, 0, 0.44, 0, 1, 0.55, 1).bola('#3f7fd0', 0.2, 0, 0.09, 0, 1, 0.4, 1).tubo('#2f63c9', 0.12, 0.12, 0.14, 0, 0.58, 0, 0, 0, 0, 8).tubo('#e0a02c', 0.045, 0.045, 0.08, 0, 0.64, 0, 0, 0, 0, 6).geometria();
    const apoio = new Apoio(), marca = new T.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2), preto = new T.MeshBasicMaterial({ color: '#2a1d18', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); apoio.situar(m.planta);
    this.pecas = m.botijoes.map((b) => {
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ff3b1f', emissiveIntensity: 0 }), c = malha(corpo, mat), q = new T.Mesh(marca, preto);
      c.position.set(b.x, b.y, b.z); apoio.deitar(q, b.x, b.z, m.planta.relevo ? 0.035 : 0.012); q.visible = false; this.grupo.add(c, q);
      return { corpo: c, queimado: q, mat };
    });
  }
  atualizar(m: Mundo): void {
    if (this.pecas.length !== m.botijoes.length) this.montar(m);
    m.botijoes.forEach((b, i) => {
      const p = this.pecas[i], falta = b.tEstoura - m.t, s = b.estado === 'vazando' ? 1 - Math.min(1, falta / 2.6) : 0;
      p.corpo.visible = b.estado !== 'explodiu'; p.queimado.visible = b.estado === 'explodiu';
      p.corpo.position.y = b.y + (s > 0 ? Math.abs(Math.sin(m.t * (16 + s * 16))) * (0.05 + s * 0.12) : 0); p.corpo.rotation.z = s > 0 ? Math.sin(m.t * 31) * 0.1 * (0.4 + s) : 0;
      p.corpo.scale.setScalar(1 + s * 0.22 + (s > 0 ? Math.sin(m.t * 26) * 0.04 : 0)); p.mat.emissiveIntensity = s * 0.8;
    });
  }
}
