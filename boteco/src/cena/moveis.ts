import * as T from 'three';
import type { Mundo } from '../sim/mundo.ts';
import { type TipoObjeto, TIPOS_DE_OBJETO } from '../sim/objetos/fichas.ts';
import type { Objeto, Pessoa } from '../sim/tipos.ts';
import { Lote } from './lote.ts';
import { MAT } from './malha.ts';
import { DESENHOS } from './objetos.ts';
import { marcarDono } from './pixel/dono.ts';

/** Os objetos soltos: como cada um aparece parado, na mão, no ar e tombado. A forma de cada tipo está em objetos.ts. */

const Y = new T.Vector3(0, 1, 0), UM = new T.Vector3(1, 1, 1);

/** Informa onde está a mão direita de alguém. */
export type AcharMao = (id: number, pos: T.Vector3, giro: T.Quaternion) => void;

/** O que a câmera alcança. O que está fora do quadro não é enviado; de longe, vai a forma simples. */
export interface Vista {
  ve: (x: number, y: number, z: number) => boolean; longe: boolean;
  /** Cada Bapinho ocupa tão poucos pixels que o corpo simples dá a mesma imagem. */
  pequenos?: boolean;
  /** O corpo desta pessoa mudou de pose neste quadro? Sem isto, sempre. */
  mudou?: (id: number) => boolean;
}

/** Um objeto e como ele foi desenhado pela última vez. */
interface Peca {
  /** lote[0] é a forma detalhada, lote[1] a de longe. */
  lote: Lote[]; q: T.Quaternion; centro: number; matriz: T.Matrix4;
  /** Chegou à posição de repouso, e a matriz guardada serve enquanto ninguém mexer nele. */
  quieto: boolean;
  estado: Objeto['estado'] | null; x: number; y: number; z: number; rot: number; tomb: number; parado: number;
}
const mesmoLugar = (o: Objeto, p: Peca) => o.estado === p.estado
  && o.x === p.x && o.px === p.x && o.z === p.z && o.pz === p.z && o.y === p.y && o.py === p.y
  && o.rot === p.rot && o.prot === p.rot && o.tomb === p.tomb && o.ptomb === p.tomb;

export class Moveis {
  readonly grupo = new T.Group();
  private lotes: Lote[] = [];
  private pecas: Peca[];
  // rascunhos reaproveitados a cada quadro
  private eixo = new T.Vector3(); private alvo = new T.Quaternion(); private giroY = new T.Quaternion(); private euler = new T.Euler();
  private pos = new T.Vector3(); private empunhar = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2); 

  constructor(objetos: Objeto[]) {
    const porTipo = {} as Record<TipoObjeto, Lote[][]>;
    for (const tipo of TIPOS_DE_OBJETO) {
      const { formas, variante, meio } = DESENHOS[tipo], deste = objetos.filter((o) => o.tipo === tipo);
      if (!deste.length) continue;
      const quantas = (v: number) => Math.max(1, deste.filter((o) => variante(o) === v).length);
      const lotes = [false, true].map(
        (leve) => formas(leve).map((geo, v) => new Lote(geo.translate(0, -meio, 0), MAT, quantas(v), { sombra: true, recebe: true }))
      );
      porTipo[tipo] = lotes[0].map((_, v) => lotes.map((f) => f[v])); this.lotes.push(...lotes.flat());
    }
    this.lotes.forEach((l, i) => { this.grupo.add(l.malha); marcarDono(l.malha, 2000 + i * 1000); });
    this.pecas = objetos.map((o) => ({
      lote: porTipo[o.tipo][DESENHOS[o.tipo].variante(o)], q: new T.Quaternion().setFromAxisAngle(Y, o.rot), centro: DESENHOS[o.tipo].meio,
      quieto: false, matriz: new T.Matrix4(), estado: null, x: 0, y: 0, z: 0, rot: 0, tomb: 0, parado: 0,
    }));
  }

  atualizar(m: Mundo, k: number, dt: number, acharMao: AcharMao, vista: Vista): void {
    for (const l of this.lotes) l.limpar();
    const forma = vista.longe ? 1 : 0;
    for (let i = 0; i < m.objetos.length; i++) {
      const o = m.objetos[i];
      if (o.estado === 'quebrada') continue;
      const p = this.pecas[i], naMao = o.estado === 'mao', dono = naMao ? m.pessoas[o.reserva] : o; p.parado += dt;
      if (!vista.ve(dono.x, dono.y, dono.z)) { if (!p.quieto) p.estado = null; continue; }
      const serve = naMao ? p.estado === 'mao' && !(vista.mudou?.(o.reserva) ?? true) : p.quieto && mesmoLugar(o, p);
      if (!serve) this.refazer(m, o, p, k, acharMao);
      p.lote[forma].por(p.matriz);
    }
    for (const l of this.lotes) l.fechar();
  }

  private refazer(m: Mundo, o: Objeto, p: Peca, k: number, acharMao: AcharMao): void {
    const voltou = p.estado === null, dt = voltou ? 1 : p.parado; p.parado = 0; p.quieto = false; // quem ficou fora da tela já aparece assentado
    this.pos.set(o.px + (o.x - o.px) * k, o.py + (o.y - o.py) * k, o.pz + (o.z - o.pz) * k);
    Object.assign(p, { estado: o.estado, x: o.x, y: o.y, z: o.z, rot: o.rot, tomb: o.tomb });
    if (o.estado === 'mao' && DESENHOS[o.tipo].segura === 'uma-mao') { // acompanha a mão sem atraso
      acharMao(o.reserva, this.pos, p.q); p.q.multiply(this.empunhar); p.centro = 0; p.matriz.compose(this.pos, p.q, UM); return;
    }
    const centro = this.posar(m, o, k);
    // No ar segue o giro exato. Fora dele, chega suave na posição de repouso.
    const a = o.estado === 'voando' ? 1 : dt <= 0 ? 0 : 1 - Math.exp(-20 * dt);
    p.q.slerp(this.alvo, a); p.centro += (centro - p.centro) * a;
    if (o.estado !== 'voando' && o.estado !== 'mao' && mesmoLugar(o, p) && p.q.angleTo(this.alvo) < 1e-3 && Math.abs(centro - p.centro) < 1e-4) {
      p.q.copy(this.alvo); p.centro = centro; p.quieto = true;
    }
    this.pos.y += p.centro; p.matriz.compose(this.pos, p.q, UM);
  }

  /** Deixa em this.alvo a orientação desejada e devolve a altura do centro. */
  private posar(m: Mundo, o: Objeto, k: number): number {
    const { meio, tombado, deita } = DESENHOS[o.tipo], rot = o.prot + (o.rot - o.prot) * k, t = o.ptomb + (o.tomb - o.ptomb) * k;
    if (o.estado === 'voando') { // cambalhota no sentido do voo
      const d = Math.hypot(o.vx, o.vz) || 1;
      this.eixo.set(o.vz / d, 0.25, -o.vx / d).normalize();
      this.alvo.setFromAxisAngle(this.eixo, rot).multiply(this.giroY.setFromAxisAngle(Y, o.id));
      return 0;
    }
    if (o.estado === 'mao') return this.erguido(m.pessoas[o.reserva], rot);
    this.giroY.setFromAxisAngle(Y, rot);
    this.eixo.set(Math.cos(o.tombDir), 0, -Math.sin(o.tombDir)); // tomba em torno do eixo perpendicular à queda
    this.alvo.setFromAxisAngle(this.eixo, t * (Math.PI / 2) * deita).multiply(this.giroY);
    return meio + (tombado - meio) * t + Math.sin(t * Math.PI) * 0.12;
  }

  /** Desce em arco por cima da cabeça até a frente do corpo. No passo do contato ela já está embaixo. */
  private cadeirada(p: Pessoa, fx: number, fz: number, dir: number): number {
    // de trás da nuca até o alvo
    const u = p.estado === 'golpeando' ? 1 : Math.max(0, (p.tEstado / (p.dur || 1) - 0.6) / 0.4), a = -0.75 + u * 2.35, longe = Math.sin(a) * 0.95;
    this.pos.x += fx * longe; this.pos.z += fz * longe; this.pos.y = p.y + 0.62 + Math.cos(a) * 0.95;
    this.alvo.setFromEuler(this.euler.set(Math.PI + 0.1 + a, dir + Math.PI, 0, 'YXZ')); return 0;
  }

  /** Nas duas mãos: descendo num golpe, na frente do corpo ou por cima da cabeça. */
  private erguido(p: Pessoa, dir: number): number {
    const s = p.estado === 'mirando' ? Math.min(1, p.tEstado / (p.dur || 1)) : 0, fx = Math.sin(dir), fz = Math.cos(dir);
    if (p.acao === 'cadeirada' && (p.estado === 'preparando' || p.estado === 'golpeando')) return this.cadeirada(p, fx, fz, dir);
    if (p.estado === 'defendendo') { // pernas da cadeira apontadas para o perigo
      this.pos.x += fx * 0.6; this.pos.z += fz * 0.6; this.pos.y = p.y + 0.68;
      this.alvo.setFromEuler(this.euler.set(-Math.PI / 2 + 0.2, dir, 0, 'YXZ'));
      return 0;
    }
    // Acima da cabeça, de pernas para cima e encosto atrás da nuca. Vai para trás antes de soltar.
    const tras = 0.18 + s * 0.24;
    this.pos.x -= fx * tras; this.pos.z -= fz * tras; this.pos.y += 0.03 - s * 0.05;
    this.alvo.setFromEuler(this.euler.set(Math.PI + 0.08 + s * 0.55, dir + Math.PI, 0, 'YXZ'));
    return 0;
  }

  descartar(): void { for (const l of this.lotes) { l.malha.geometry.dispose(); l.descartar(); } }
}
