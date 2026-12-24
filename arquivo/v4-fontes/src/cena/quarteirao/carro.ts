import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import { difAng } from '../../sim/util.ts';
import { malha, Molde } from '../malha.ts';
import { marcarDono } from '../pixel/pixel.ts';
import { carro } from './objetos.ts';

const MEIO = 0.8;
/** O carro que passa. Rola em volta do próprio eixo quando capota e fica preto depois de queimar. */
export class CarroNaRua {
  readonly grupo = new T.Group();
  private corpo = new T.Group();
  private mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });

  constructor() {
    const m = new Molde(); carro(m, 0, 0, 3.6, 1.6, 1.36, '#3f6fc0', false);
    const g = m.geometria(); g.translate(0, -MEIO, 0);
    const m3 = malha(g, this.mat); marcarDono(m3, 1900); this.corpo.add(m3); this.grupo.add(this.corpo); this.grupo.visible = false;
  }
  atualizar(m: Mundo, k: number): void {
    const c = m.carro; this.grupo.visible = !!c && c.estado !== 'fora';
    if (!c || c.estado === 'fora') return;
    const tomb = c.ptomb + (c.tomb - c.ptomb) * k;
    this.grupo.position.set(c.px + (c.x - c.px) * k, 0, c.pz + (c.z - c.pz) * k); this.grupo.rotation.y = c.pdir + difAng(c.dir, c.pdir) * k - Math.PI / 2;
    const aceso = c.estado === 'parado' && c.tEstoura < Infinity, treme = aceso ? Math.sin(m.t * 40) * 0.02 : c.estado === 'andando' ? Math.sin(m.t * 30) * 0.006 : 0;
    this.corpo.position.y = MEIO * (Math.abs(Math.cos(tomb)) + Math.abs(Math.sin(tomb))) + treme; this.corpo.rotation.x = tomb;
    this.mat.color.set(c.estado === 'queimado' ? '#4a403c' : '#ffffff');
  }
}
