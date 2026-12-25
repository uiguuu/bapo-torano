import * as T from 'three';
import type { Vidraca } from '../../sim/bairro/tipos.ts';
import type { Mundo } from '../../sim/mundo.ts';
import { Molde, tela } from '../malha.ts';

/** Os materiais das vidraças. São os únicos assim no jogo: jogá-los fora a cada bairro faria a placa preparar tudo de novo, no começo da rodada e no primeiro vidro trincado. */
export interface DeVidro { vidro: T.Material; trinca: T.Material; caco: T.Material }
export function deVidro(): DeVidro {
  const vidro = new T.MeshStandardMaterial({ color: '#bfeaf5', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: T.DoubleSide, depthWrite: false });
  const risco = tela(256, 256, (c) => {
    c.strokeStyle = '#fff'; c.lineWidth = 2.4;
    for (let i = 0; i < 13; i++) { const a = i * 0.483 + 0.1; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * (70 + (i * 37) % 60), 128 + Math.sin(a) * (70 + (i * 53) % 60)); c.stroke(); }
    for (const r of [22, 44, 70]) { c.beginPath(); for (let i = 0; i <= 13; i++) { const a = i * 0.483 + 0.1; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.stroke(); }
  });
  const trinca = new T.MeshBasicMaterial({ map: risco, transparent: true, side: T.DoubleSide, depthWrite: false }), caco = new T.MeshStandardMaterial({ color: '#d5f3f5', roughness: 0.1, transparent: true, opacity: 0.8 });
  return { vidro, trinca, caco };
}

/** As vidraças: inteiras refletem, trincadas mostram a teia, quebradas somem e deixam cacos na soleira. */
export class Vidros {
  readonly grupo = new T.Group();
  private folhas: { folha: T.Mesh; teia: T.Mesh; cacos: T.Mesh }[];
  private estado: number[];

  constructor(vidros: readonly Vidraca[], { vidro, trinca, caco }: DeVidro = deVidro()) {
    this.estado = vidros.map(() => -1);
    this.folhas = vidros.map((v) => {
      const x = (v.x0 + v.x1) / 2, z = (v.z0 + v.z1) / 2, w = v.eixo === 'x' ? v.x1 - v.x0 : v.z1 - v.z0, giro = v.eixo === 'x' ? 0 : Math.PI / 2, ALTO = 1.42, y = v.base ?? 0;
      const folha = new T.Mesh(new T.PlaneGeometry(w - 0.1, ALTO), vidro), teia = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), trinca), m = new Molde();
      for (let i = 0; i < w * 9; i++) { const u = ((i * 0.618) % 1 - 0.5) * (w - 0.1), f = ((i * 0.381) % 1 - 0.5) * 1.5; m.por(new T.TetrahedronGeometry(0.05 + (i % 4) * 0.02), '#ffffff', u, 0.05, f * (i % 5 ? 0.35 : 1), i, i * 2, 0, 1, 0.3, 1.4); }
      const cacos = new T.Mesh(m.geometria(), caco);
      folha.position.set(x, y + ALTO / 2 + 0.07, z); teia.position.set(x, y + 0.85, z); cacos.position.set(x, y, z);
      for (const o of [folha, teia, cacos]) { o.rotation.y = giro; o.renderOrder = 2; this.grupo.add(o); }
      return { folha, teia, cacos };
    });
  }
  atualizar(m: Mundo): void {
    for (let i = 0; i < this.folhas.length; i++) {
      const v = m.vidros[i], e = v.quebrado ? 2 : v.trinca > 0 ? 1 : 0, f = this.folhas[i];
      if (e === this.estado[i]) continue;
      this.estado[i] = e; f.folha.visible = e < 2; f.teia.visible = e === 1; f.cacos.visible = e === 2;
    }
  }
}
