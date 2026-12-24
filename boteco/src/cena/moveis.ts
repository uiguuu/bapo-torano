import * as T from 'three';
import type { Mundo } from '../sim/mundo.ts';
import type { Objeto, Pessoa } from '../sim/tipos.ts';
import { Lote } from './lote.ts';
import { MAT, Molde } from './malha.ts';
import { marcarDono } from './pixel/dono.ts';

/** Cadeiras, mesas e garrafas: formas e como cada uma aparece parada, na mão, no ar e tombada. */

function geoCadeira(cor: string, leve: boolean): T.BufferGeometry {
  const m = new Molde(leve);
  m.macia(cor, 0.44, 0.05, 0.42, 0.02, 0, 0.42, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.tubo(cor, 0.028, 0.02, 0.43, x * 0.18, 0.21, z * 0.17, z * 0.06, 0, -x * 0.06, 8);
  m.macia(cor, 0.44, 0.1, 0.04, 0.02, 0, 0.83, -0.22, -0.12);
  for (let i = 0; i < 4; i++) m.caixa(cor, 0.05, 0.36, 0.025, -0.16 + i * 0.107, 0.63, -0.2, -0.12);
  for (const x of [-1, 1]) m.macia(cor, 0.045, 0.04, 0.36, 0.015, x * 0.22, 0.6, -0.02).tubo(cor, 0.018, 0.018, 0.19, x * 0.22, 0.51, 0.13, 0, 0, 0, 6);
  return m.geometria();
}
function geoMesa(cor: string, claro: string, leve: boolean): T.BufferGeometry {
  const m = new Molde(leve);
  m.macia(cor, 0.86, 0.06, 0.86, 0.025, 0, 0.72, 0).macia(claro, 0.5, 0.012, 0.5, 0.005, 0, 0.752, 0, 0, Math.PI / 4);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.tubo(cor, 0.035, 0.028, 0.7, x * 0.34, 0.35, z * 0.34, z * 0.05, 0, -x * 0.05, 8);
  return m.geometria();
}
function geoGarrafa(cor: string, rot: string, leve: boolean): T.BufferGeometry {
  return new Molde(leve).tubo(cor, 0.055, 0.06, 0.24, 0, 0.12, 0, 0, 0, 0, 12).tubo(cor, 0.024, 0.052, 0.08, 0, 0.28, 0, 0, 0, 0, 12).tubo(cor, 0.022, 0.024, 0.09, 0, 0.36, 0, 0, 0, 0, 10)
    .tubo('#f7d25a', 0.028, 0.028, 0.025, 0, 0.41, 0, 0, 0, 0, 10).tubo(rot, 0.061, 0.063, 0.1, 0, 0.13, 0, 0, 0, 0, 12).geometria();
}
const MODELOS: Record<Objeto['tipo'], (leve: boolean) => T.BufferGeometry[]> = {
  cadeira: (l) => [geoCadeira('#f5f0e2', l), geoCadeira('#f3b92f', l), geoCadeira('#d9422f', l)],
  mesa: (l) => [geoMesa('#f3b92f', '#d9422f', l), geoMesa('#d9422f', '#f7d9a0', l), geoMesa('#f5f0e2', '#3a8fb5', l)],
  garrafa: (l) => [geoGarrafa('#7a4318', '#fff1c9', l), geoGarrafa('#2f7d47', '#ffffff', l)],
};
const variante = (o: Objeto) => (o.tipo === 'cadeira' ? (o.mesa + 1) % 3 : o.tipo === 'mesa' ? o.mesa % 3 : o.id % 2);
/** Meia altura: o ponto em torno do qual a peça gira. */
const MEIO: Record<Objeto['tipo'], number> = { cadeira: 0.4, mesa: 0.4, garrafa: 0.2 };
/** Altura do centro quando está tombada no chão. */
const TOMBADO: Record<Objeto['tipo'], number> = { cadeira: 0.25, mesa: 0.44, garrafa: 0.2 };

const Y = new T.Vector3(0, 1, 0), UM = new T.Vector3(1, 1, 1);

/** Informa onde está a mão direita de alguém. */
export type AcharMao = (id: number, pos: T.Vector3, giro: T.Quaternion) => void;

/** O que a câmera alcança. O que está fora do quadro não é enviado; de longe, vai a forma simples. */
export interface Vista { ve: (x: number, y: number, z: number) => boolean; longe: boolean; /** Cada Bapinho ocupa tão poucos pixels que o corpo simples dá a mesma imagem. */ pequenos?: boolean; /** O corpo desta pessoa mudou de pose neste quadro? Sem isto, sempre. */ mudou?: (id: number) => boolean }

/** Um móvel e como ele foi desenhado pela última vez. quieto: chegou à posição de repouso, e a matriz guardada serve enquanto ninguém mexer nele. */
interface Peca { lote: Lote[]; q: T.Quaternion; centro: number; quieto: boolean; matriz: T.Matrix4; estado: Objeto['estado'] | null; x: number; y: number; z: number; rot: number; tomb: number; parado: number }
const mesmoLugar = (o: Objeto, p: Peca) => o.estado === p.estado && o.x === p.x && o.px === p.x && o.z === p.z && o.pz === p.z && o.y === p.y && o.py === p.y && o.rot === p.rot && o.prot === p.rot && o.tomb === p.tomb && o.ptomb === p.tomb;

export class Moveis {
  readonly grupo = new T.Group();
  private lotes: Lote[] = [];
  /** lote[0] é a forma detalhada, lote[1] a de longe. */
  private pecas: Peca[];
  // rascunhos reaproveitados a cada quadro
  private eixo = new T.Vector3(); private alvo = new T.Quaternion(); private giroY = new T.Quaternion(); private euler = new T.Euler();
  private pos = new T.Vector3(); private empunhar = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2); 

  constructor(objetos: Objeto[]) {
    const porTipo = {} as Record<Objeto['tipo'], Lote[][]>;
    for (const tipo of ['mesa', 'cadeira', 'garrafa'] as const) {
      const quantas = (v: number) => Math.max(1, objetos.filter((o) => o.tipo === tipo && variante(o) === v).length), formas = [false, true].map((leve) => MODELOS[tipo](leve).map((geo, v) => new Lote(geo.translate(0, -MEIO[tipo], 0), MAT, quantas(v), { sombra: true, recebe: true })));
      porTipo[tipo] = formas[0].map((_, v) => formas.map((f) => f[v])); this.lotes.push(...formas.flat());
    }
    this.lotes.forEach((l, i) => { this.grupo.add(l.malha); marcarDono(l.malha, 2000 + i * 1000); });
    this.pecas = objetos.map((o) => ({ lote: porTipo[o.tipo][variante(o)], q: new T.Quaternion().setFromAxisAngle(Y, o.rot), centro: MEIO[o.tipo], quieto: false, matriz: new T.Matrix4(), estado: null, x: 0, y: 0, z: 0, rot: 0, tomb: 0, parado: 0 }));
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
    this.pos.set(o.px + (o.x - o.px) * k, o.py + (o.y - o.py) * k, o.pz + (o.z - o.pz) * k); Object.assign(p, { estado: o.estado, x: o.x, y: o.y, z: o.z, rot: o.rot, tomb: o.tomb });
    if (o.estado === 'mao' && o.tipo === 'garrafa') { acharMao(o.reserva, this.pos, p.q); p.q.multiply(this.empunhar); p.centro = 0; p.matriz.compose(this.pos, p.q, UM); return; } // acompanha a mão sem atraso
    const centro = this.posar(m, o, k);
    // No ar segue o giro exato. Fora dele, chega suave na posição de repouso.
    const a = o.estado === 'voando' ? 1 : dt <= 0 ? 0 : 1 - Math.exp(-20 * dt);
    p.q.slerp(this.alvo, a); p.centro += (centro - p.centro) * a;
    if (o.estado !== 'voando' && o.estado !== 'mao' && mesmoLugar(o, p) && p.q.angleTo(this.alvo) < 1e-3 && Math.abs(centro - p.centro) < 1e-4) { p.q.copy(this.alvo); p.centro = centro; p.quieto = true; }
    this.pos.y += p.centro; p.matriz.compose(this.pos, p.q, UM);
  }

  /** Deixa em this.alvo a orientação desejada e devolve a altura do centro. */
  private posar(m: Mundo, o: Objeto, k: number): number {
    const rot = o.prot + (o.rot - o.prot) * k, t = o.ptomb + (o.tomb - o.ptomb) * k;
    if (o.estado === 'voando') { // cambalhota no sentido do voo
      const d = Math.hypot(o.vx, o.vz) || 1;
      this.eixo.set(o.vz / d, 0.25, -o.vx / d).normalize();
      this.alvo.setFromAxisAngle(this.eixo, rot).multiply(this.giroY.setFromAxisAngle(Y, o.id));
      return 0;
    }
    if (o.estado === 'mao') return this.cadeiraNaMao(m.pessoas[o.reserva], rot);
    this.giroY.setFromAxisAngle(Y, rot);
    this.eixo.set(Math.cos(o.tombDir), 0, -Math.sin(o.tombDir)); // tomba em torno do eixo perpendicular à queda
    this.alvo.setFromAxisAngle(this.eixo, t * (Math.PI / 2) * (o.tipo === 'mesa' ? 1.06 : 1)).multiply(this.giroY);
    return MEIO[o.tipo] + (TOMBADO[o.tipo] - MEIO[o.tipo]) * t + Math.sin(t * Math.PI) * 0.12;
  }

  /** Desce em arco por cima da cabeça até a frente do corpo. No passo do contato ela já está embaixo. */
  private cadeirada(p: Pessoa, fx: number, fz: number, dir: number): number {
    const u = p.estado === 'golpeando' ? 1 : Math.max(0, (p.tEstado / (p.dur || 1) - 0.6) / 0.4), a = -0.75 + u * 2.35, longe = Math.sin(a) * 0.95; // de trás da nuca até o alvo
    this.pos.x += fx * longe; this.pos.z += fz * longe; this.pos.y = p.y + 0.62 + Math.cos(a) * 0.95;
    this.alvo.setFromEuler(this.euler.set(Math.PI + 0.1 + a, dir + Math.PI, 0, 'YXZ')); return 0;
  }

  private cadeiraNaMao(p: Pessoa, dir: number): number {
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
