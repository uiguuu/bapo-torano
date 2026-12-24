import * as T from 'three';
import type { Carro } from '../../sim/ambiente/carro.ts';
import type { Mundo } from '../../sim/mundo.ts';
import { malha, Molde } from '../malha.ts';
import { marcarDono } from '../pixel/dono.ts';
import { alturaDoEixo, MEIO, motor, pesar, situar } from './assento.ts';
import { conversivel } from './conversivel.ts';
import { carro } from './objetos.ts';

/** Cada vaga da fila tem a sua lataria, para dar para seguir um carro no meio dos outros. O do quarteirão é sempre o primeiro. */
const LATARIA: readonly [string, boolean][] = [['#3f6fc0', false], ['#d8432f', false], ['#e0a02c', true], ['#4f9a6a', false], ['#8a5fbf', false]];

/** Caminhãozinho dos bombeiros, do tamanho de um carro para caber na mesma pista. A frente aponta para +x. */
function viatura(m: Molde): void {
  const V = '#d3271c', B = '#fff3e0', P = '#26262c', C = '#bfe3ea', F = '#c9d0d6';
  m.caixa(P, 3.4, 0.2, 1.3, 0, 0.36, 0).caixa(V, 1.15, 1.0, 1.6, 1.2, 0.94, 0).caixa(V, 0.95, 0.42, 1.5, 1.15, 1.5, 0).caixa(C, 0.06, 0.42, 1.36, 1.77, 1.3, 0);
  for (const s of [-1, 1]) {
    m.caixa(C, 0.6, 0.38, 0.04, 1.25, 1.3, s * 0.8).caixa(B, 3.5, 0.14, 0.04, 0, 0.82, s * 0.815).caixa(F, 0.62, 0.5, 0.05, -0.35, 1.18, s * 0.8).caixa(F, 0.62, 0.5, 0.05, -1.25, 1.18, s * 0.8);
    m.tubo('#ffd45e', 0.12, 0.12, 0.06, -1.1, 0.6, s * 0.83, Math.PI / 2).caixa('#fff6cf', 0.05, 0.16, 0.26, 1.79, 0.72, s * 0.52);
    for (const x of [-1.15, 1.1]) m.tubo(P, 0.34, 0.34, 0.26, x, 0.34, s * 0.7, Math.PI / 2).tubo(F, 0.15, 0.15, 0.28, x, 0.34, s * 0.7, Math.PI / 2);
    m.caixa(F, 2.5, 0.07, 0.07, -0.6, 1.78, s * 0.28);
  }
  m.caixa(V, 2.3, 1.05, 1.6, -0.62, 1.05, 0).caixa(B, 2.32, 0.08, 1.62, -0.62, 1.6, 0).caixa(P, 0.3, 0.06, 1.1, 1.2, 1.71, 0);
  for (let i = 0; i < 7; i++) m.caixa(F, 0.06, 0.06, 0.56, -1.7 + i * 0.36, 1.78, 0);
}

const QUARTO = Math.PI / 2, PULO = 0.62;
/** Um carro que passa. Rola em volta do próprio eixo quando capota, acompanha a descida e fica preto depois de queimar. */
class CarroNaRua {
  readonly grupo = new T.Group();
  private corpo = new T.Group();
  /** Giroflex, só na viatura. */
  private luzes: T.Mesh<T.BoxGeometry, T.MeshBasicMaterial>[] = [];
  private cede = 0; private velCede = 0; private lado = 0; private t = 0;
  /** Quando estourou. O carro dá um pulo só, torto, e assenta. */
  private estourou = -99; private antes: Carro['estado'] = 'fora';
  private mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });

  constructor(i: number, tipo: Carro['tipo'] = 'comum', aberto = false) {
    const m = new Molde(), [cor, perua] = LATARIA[i % LATARIA.length]; if (tipo === 'bombeiros') viatura(m); else if (aberto) conversivel(m, cor, perua); else carro(m, 0, 0, 3.6, 1.6, 1.36, cor, perua);
    if (tipo === 'bombeiros') for (const s of [0, 1]) { const luz = new T.Mesh(new T.BoxGeometry(0.2, 0.14, 0.42), new T.MeshBasicMaterial()); luz.position.set(1.2, 1.79 - MEIO, s ? 0.3 : -0.3); this.luzes.push(luz); this.corpo.add(luz); }
    const g = m.geometria(); g.translate(0, -MEIO, 0);
    const m3 = malha(g, this.mat); marcarDono(m3, 1900 + i); this.corpo.add(m3); this.grupo.add(this.corpo); this.grupo.visible = false;
  }
  atualizar(m: Mundo, c: Carro | undefined, k: number): void {
    if (m.t < this.t) { this.t = 0; this.estourou = -99; this.cede = this.velCede = this.lado = 0; this.antes = 'fora'; } // rodada nova ou volta no tempo: nada do que passou sobra
    this.grupo.visible = !!c && c.estado !== 'fora';
    if (!c || c.estado === 'fora') return;
    const bruto = c.ptomb + (c.tomb - c.ptomb) * k, tomb = pesar(bruto); situar(m, c, k, this.grupo.position, this.grupo.rotation);
    this.corpo.position.y = alturaDoEixo(tomb) + motor(m, c); this.corpo.rotation.x = tomb;
    // Cada lado que bate no chão afunda a suspensão e a lataria, que voltam aos poucos.
    const dt = Math.min(1 / 30, Math.max(0, m.t - this.t)), lado = Math.round(bruto / QUARTO); this.t = m.t; if (lado !== this.lado) { this.lado = lado; if (c.vtomb !== 0) this.velCede = -3.4; }
    this.velCede += (-this.cede * 320 - this.velCede * 13) * dt; this.cede += this.velCede * dt; const afunda = Math.max(-0.2, Math.min(0.08, this.cede)), emPe = Math.abs(Math.cos(tomb));
    this.corpo.scale.set(1 - afunda * 0.4, 1 - Math.min(0.16, c.dano * 0.003) + afunda * emPe, 1 + afunda * (1 - emPe)); // teto e lataria cedem com as pancadas
    this.corpo.position.y += afunda * 0.5;
    if (c.estado === 'queimado' && this.antes === 'parado' && dt > 0) this.estourou = m.t; this.antes = c.estado; const u = (m.t - this.estourou) / PULO;
    if (u >= 0 && u < 1) { const h = 4 * u * (1 - u); this.corpo.position.y += h * 1.15; this.corpo.rotation.x += h * 0.32; this.corpo.rotation.z = h * 0.2; } else this.corpo.rotation.z = 0;
    this.luzes.forEach((l, i) => l.material.color.set(c.estado === 'queimado' ? '#3a3230' : (Math.floor(m.t * 5) + i) % 2 ? '#ff3b2f' : '#ffe2d8'));
    this.mat.color.set(c.estado === 'queimado' ? '#4a403c' : '#ffffff');
  }
  descartar(): void { this.grupo.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); this.mat.dispose(); this.luzes.forEach((l) => l.material.dispose()); this.grupo.removeFromParent(); }
}

/** Um desenho para cada carro da rodada. */
export class CarrosNaRua {
  readonly grupo = new T.Group();
  private carros: CarroNaRua[] = []; private abertos = false;
  atualizar(m: Mundo, k: number): void {
    // Com moradores ao volante os carros não têm capota; e a viatura muda de lugar na fila conforme quantos carros há.
    if (this.abertos !== m.motoristas) { this.carros.forEach((c) => c.descartar()); this.carros = []; this.abertos = m.motoristas; }
    while (this.carros.length < m.carros.length) { const i = this.carros.length, c = new CarroNaRua(i, m.carros[i].tipo, m.motoristas); this.carros.push(c); this.grupo.add(c.grupo); }
    this.carros.forEach((c, i) => c.atualizar(m, m.carros[i], k));
  }
}
