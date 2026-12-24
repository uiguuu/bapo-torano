import type { ImpulseJoint } from '@dimforge/rapier3d-deterministic-compat';
import { CAB, ESCALA as E, JUNTA } from '../do-jogo/cena/modelos/medidas.ts';
import { giroY, giroZ, girar, limitar, mais, menos, qmul, type Q4, tam, UM, type V3, v3, vezes } from './contas.ts';
import type { Mundo } from './mundo.ts';
import { R } from './motor.ts';
import type { Corpo, Forma } from './tipos.ts';

/** O braço do boneco de pelúcia não cai colado no corpo. */
const ABERTO = 0.42;
/** O motor aceita limite e músculo por eixo em junta esférica, mas a camada em JavaScript 0.21 devolve uma junta genérica sem esses métodos. */
interface Cru { jointSetLimits(h: number, e: number, a: number, b: number): void; jointConfigureMotorModel(h: number, e: number, m: number): void; jointConfigureMotorPosition(h: number, e: number, alvo: number, rigidez: number, amortece: number): void }
const cru = (j: ImpulseJoint) => (j as unknown as { rawSet: Cru }).rawSet;
type Parte = 'tronco' | 'cabeca' | 'bracoE' | 'bracoD' | 'pernaE' | 'pernaD';
/** Quanto cada junta gira para cada lado, em radianos, em x, y e z. */
interface Junta { filho: Parte; noTronco: V3; noFilho: V3; limites: [number, number][]; rigidez: number }
const JUNTAS: Junta[] = [
  { filho: 'cabeca', noTronco: v3(0, 0.79 * E, 0), noFilho: v3(0, (0.79 - JUNTA.cabeca) * E, 0), limites: [[-0.55, 0.6], [-0.9, 0.9], [-0.45, 0.45]], rigidez: 1.5 },
  { filho: 'bracoE', noTronco: v3(JUNTA.ombroX * E, JUNTA.ombroY * E, 0), noFilho: v3(), limites: [[-2.4, 1.1], [-0.7, 0.7], [-0.1, 1.7]], rigidez: 0.6 },
  { filho: 'bracoD', noTronco: v3(-JUNTA.ombroX * E, JUNTA.ombroY * E, 0), noFilho: v3(), limites: [[-2.4, 1.1], [-0.7, 0.7], [-1.7, 0.1]], rigidez: 0.6 },
  { filho: 'pernaE', noTronco: v3(JUNTA.quadrilX * E, JUNTA.quadrilY * E, 0), noFilho: v3(), limites: [[-1.6, 0.7], [-0.4, 0.4], [-0.15, 0.7]], rigidez: 1 },
  { filho: 'pernaD', noTronco: v3(-JUNTA.quadrilX * E, JUNTA.quadrilY * E, 0), noFilho: v3(), limites: [[-1.6, 0.7], [-0.4, 0.4], [-0.7, 0.15]], rigidez: 1 },
];
const MASSA: Record<Parte, number> = { tronco: 16, cabeca: 9, bracoE: 3, bracoD: 3, pernaE: 4.5, pernaD: 4.5 };
export const MASSA_BONECO = 40;

/** Números do tombo. O arquivo testes/tombo.ts varre estes valores. */
export const BONECO = { atrito: 0.9, quique: 0.3, quiqueCabeca: 0.35, amortece: 0.1, mola0: 4, mola: 500, freio0: 0.6, freio: 4, rodopio: 2, encolhe: 1 };

/** A cabeça low poly vista por 26 direções: barata e rola aos trancos, como a original facetada. */
function cascoCabeca(): Float32Array {
  const p: number[] = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    if (!x && !y && !z) continue;
    const n = Math.sqrt(x * x + y * y + z * z), a = Math.abs(x / n), b = Math.abs(y / n), c = Math.abs(z / n), s = (a ** CAB.curva + b ** CAB.curva + c ** CAB.curva) ** (-1 / CAB.curva);
    p.push((x / n) * s * CAB.x * E, (y / n) * s * CAB.y * E, (z / n) * s * CAB.z * E);
  }
  return new Float32Array(p);
}
/** Uma forma por parte: seis colisores por pessoa. */
export const FORMA_PARTE: Record<Parte, Forma> = {
  cabeca: { f: 'casco', pontos: cascoCabeca() },
  tronco: { f: 'capsula', h: 0.045 * E, r: 0.215 * E, p: v3(0, 0.55 * E, 0) },
  bracoE: { f: 'capsula', h: 0.15 * E, r: 0.085 * E, p: v3(0, -0.26 * E, 0) }, bracoD: { f: 'capsula', h: 0.15 * E, r: 0.085 * E, p: v3(0, -0.26 * E, 0) },
  pernaE: { f: 'caixa', hx: 0.1 * E, hy: 0.115 * E, hz: 0.145 * E, p: v3(0, -0.22 * E, 0.045 * E) }, pernaD: { f: 'caixa', hx: 0.1 * E, hy: 0.115 * E, hz: 0.145 * E, p: v3(0, -0.22 * E, 0.045 * E) },
};

// Grupos de colisão: quem acabou de ser arremessado do carro não bate no carro de onde saiu.
export const GRUPO = { tudo: 0xffffffff, carro: (0x0002 << 16) | 0xffff, saindo: (0x0004 << 16) | 0xfffd, gente: (0x0001 << 16) | 0xffff } as const;

/**
 * Um Bapinho de seis corpos e cinco juntas esféricas. De pé ele é parado e não custa nada;
 * quando algo chega perto com velocidade, amolece um passo antes do contato e recebe o impulso inteiro.
 */
export class Boneco {
  readonly partes = {} as Record<Parte, Corpo>;
  readonly lista: Corpo[] = [];
  private juntas: { j: ImpulseJoint; rigidez: number; alvo: number; dobra: number }[] = [];
  emPe = true;
  /** Preso num assento: não colide nem simula até ser arremessado. */
  assento: { corpo: Corpo; p: V3; q: Q4 } | null = null;
  /** De 0, mole como pano, a 1, duro como boneco de vinil. */
  firmeza: number;
  tonto = 0;
  /** Maior pancada na cabeça e no corpo, em m/s, para os testes e o painel. */
  pancada = 0;
  /** Passo em que caiu, para medir quanto o tombo durou. */
  caiuEm = -1;
  private saindoAte = -1;
  private m: Mundo;

  constructor(m: Mundo, p: V3, giro = 0, firmeza = 0.35) {
    this.m = m; this.firmeza = firmeza;
    const q = giroY(giro);
    const por = (parte: Parte, local: V3, lq: Q4 = UM) => {
      const pecas = parte === 'cabeca' ? [{ modelo: 'bapinho-cabeca' }, { modelo: 'bapinho-olhos-abertos' }, { modelo: 'bapinho-olhos-fechados', visivel: false }] : [{ modelo: `bapinho-${parte.startsWith('perna') ? 'perna' : parte}` }];
      for (const x of pecas) Object.assign(x, { esc: v3(E, E, E) });
      const c = m.corpo({ nome: `Bapinho ${m.bonecos.length + 1}`, tipo: 'boneco', formas: [], pecas, massa: MASSA[parte], p: mais(p, girar(q, local)), q: qmul(q, lq), fixo: true, amortece: BONECO.amortece });
      m.colisor(c, FORMA_PARTE[parte], { massa: MASSA[parte], atrito: BONECO.atrito, quique: parte === 'cabeca' ? BONECO.quiqueCabeca : BONECO.quique, avisa: parte === 'cabeca' || parte === 'tronco', limiar: 220, grupos: GRUPO.gente });
      c.boneco = this; this.partes[parte] = c; this.lista.push(c);
    };
    por('tronco', v3());
    por('cabeca', v3(0, JUNTA.cabeca * E, 0));
    por('bracoE', JUNTAS[1].noTronco, giroZ(ABERTO)); por('bracoD', JUNTAS[2].noTronco, giroZ(-ABERTO));
    por('pernaE', JUNTAS[3].noTronco); por('pernaD', JUNTAS[4].noTronco);
    for (const d of JUNTAS) {
      const j = m.w.createImpulseJoint(R.JointData.spherical(d.noTronco, d.noFilho), this.partes.tronco.rb, this.partes[d.filho].rb, false);
      j.setContactsEnabled(false);
      d.limites.forEach(([a, b], i) => cru(j).jointSetLimits(j.handle, R.JointAxis.AngX + i, a, b));
      this.juntas.push({ j, rigidez: d.rigidez, alvo: d.filho === 'bracoE' ? ABERTO : d.filho === 'bracoD' ? -ABERTO : 0, dobra: d.filho === 'cabeca' ? 0.5 : -1.35 });
    }
    this.musculos();
    m.bonecos.push(this);
  }
  get tronco(): Corpo { return this.partes.tronco; }
  centro(): V3 { return mais(this.tronco.p, girar(this.tronco.q, v3(0, 0.55 * E, 0))); }
  velocidade(): V3 { let s = v3(); for (const c of this.lista) s = mais(s, c.v, c.massa / MASSA_BONECO); return s; }

  /** Um resto de força que puxa cada junta para a pose de pelúcia, ou para se encolher enquanto rola. Aceleração, não força: não depende da massa. */
  private musculos(encolhe = 0): void {
    const k = this.firmeza;
    this.encolhido = encolhe > 0;
    for (const { j, rigidez, alvo, dobra } of this.juntas) for (const e of [R.JointAxis.AngX, R.JointAxis.AngY, R.JointAxis.AngZ]) {
      cru(j).jointConfigureMotorModel(j.handle, e, R.MotorModel.AccelerationBased);
      cru(j).jointConfigureMotorPosition(j.handle, e, e === R.JointAxis.AngZ ? alvo : e === R.JointAxis.AngX ? dobra * encolhe : 0, (BONECO.mola0 + BONECO.mola * k * k) * (encolhe || rigidez !== 1 ? rigidez : 0.12), BONECO.freio0 + BONECO.freio * k);
    }
  }

  /** Entalado sob uma laje, o músculo empurra sem parar e a pilha nunca dorme. Quieto há um segundo, ele só segura as juntas; se for mexido, volta. */
  private descansar(): void {
    const quieto = this.lista.every((c) => c.lento > 60);
    if (quieto && !this.descansa) { this.descansa = true; for (const { j } of this.juntas) for (const e of [R.JointAxis.AngX, R.JointAxis.AngY, R.JointAxis.AngZ]) cru(j).jointConfigureMotorPosition(j.handle, e, 0, 0, 60); }
    else if (this.descansa && tam(this.tronco.v) > 0.6) { this.descansa = false; this.musculos(); }
  }
  private descansa = false;

  /** Perde o equilíbrio. v soma ao que cada parte já tinha. */
  soltar(v: V3 = v3()): void {
    if (this.assento) { this.arremessar(v); return; }
    if (!this.emPe) return;
    this.emPe = false; this.caiuEm = this.m.passo;
    for (const c of this.lista) { c.rb.setBodyType(R.RigidBodyType.Dynamic, true); c.rb.setLinvel(v, true); this.m.reler(c); }
    if (BONECO.encolhe) this.musculos(BONECO.encolhe * Math.min(1, this.firmeza * 3));
  }
  /** Um tranco no alto do corpo, para tombar em vez de deslizar. alto vai de 0, nos pés, a 1, na cabeça. */
  empurrar(v: V3, alto = 0.75): void {
    this.soltar();
    for (const c of this.lista) {
      const h = (c.rb.worldCom().y - this.tronco.p.y) / 1.38, k = 0.35 + 1.3 * Math.max(0, 1 - Math.abs(h - alto) * 1.6);
      c.rb.applyImpulse(vezes(v, c.massa * k), true); c.rb.setAngvel(mais(c.w, v3(v.z, 0, -v.x), BONECO.rodopio), true); this.m.reler(c);
    }
  }
  /** Algo acertou uma parte do corpo. Quem estava de pé, e portanto fixo, recebe o tranco que não pôde sentir. */
  bateram(c: Corpo, vn: number, direcao: V3, outro: Corpo): void {
    this.pancada = Math.max(this.pancada, vn);
    if (this.emPe) { if (!this.assento && outro.massa * vn > 9 && !outro.rb.isFixed()) this.empurrar(vezes(direcao, Math.min(6, (vn * outro.massa * 1.3) / (outro.massa + MASSA_BONECO))), 0.6); return; }
    if (c === this.partes.cabeca && vn > 2.4) this.tonto = this.m.passo + 150;
  }

  /** Põe sentado num corpo que anda. */
  sentar(corpo: Corpo, p: V3, q: Q4): void {
    this.assento = { corpo, p, q };
    for (const c of this.lista) c.rb.setEnabled(false);
    this.acompanhar();
  }
  private acompanhar(): void {
    const a = this.assento!, bq = qmul(a.corpo.q, a.q), bp = mais(a.corpo.p, girar(a.corpo.q, a.p));
    const por = (c: Corpo, local: V3, lq: Q4) => { c.p = mais(bp, girar(bq, local)); c.q = qmul(bq, lq); };
    const mao = (s: number) => qmul(giroZ(s * 0.15), eixoX(-1.15));
    por(this.partes.tronco, v3(), UM); por(this.partes.cabeca, v3(0, JUNTA.cabeca * E, 0), UM);
    por(this.partes.bracoE, JUNTAS[1].noTronco, mao(1)); por(this.partes.bracoD, JUNTAS[2].noTronco, mao(-1));
    por(this.partes.pernaE, JUNTAS[3].noTronco, eixoX(-1.35)); por(this.partes.pernaD, JUNTAS[4].noTronco, eixoX(-1.35));
  }
  /** Sai do assento com a velocidade do veículo mais v. */
  arremessar(v: V3): void {
    if (!this.assento) return;
    this.acompanhar(); const { corpo } = this.assento;
    this.assento = null; this.emPe = false; this.caiuEm = this.m.passo; this.saindoAte = this.m.passo + 22;
    for (const c of this.lista) {
      c.rb.setEnabled(true); c.rb.setBodyType(R.RigidBodyType.Dynamic, true); c.rb.setTranslation(c.p, true); c.rb.setRotation(c.q, true); c.rb.setLinvel(mais(corpo.v, v), true);
      for (let i = 0; i < c.rb.numColliders(); i++) c.rb.collider(i).setCollisionGroups(GRUPO.saindo);
      this.m.reler(c);
    }
  }
  /** Caiu da maquete: para de simular e some. */
  recolher(): void { for (const c of this.lista) { c.rb.setEnabled(false); c.dorme = true; c.p.y = -12; for (const x of c.pecas) x.visivel = false; } this.fora = true; }
  fora = false;
  private encolhido = false; private lento = 0;

  passo(): void {
    if (this.fora) return;
    if (this.assento) { this.acompanhar(); return; }
    if (this.saindoAte >= 0 && this.m.passo > this.saindoAte) { this.saindoAte = -1; for (const c of this.lista) for (let i = 0; i < c.rb.numColliders(); i++) c.rb.collider(i).setCollisionGroups(GRUPO.gente); }
    if (this.emPe) { this.vigiar(); return; }
    // Quem rola se encolhe por reflexo; quando o corpo perde embalo, relaxa e se esparrama.
    if (this.encolhido) { this.lento = tam(this.tronco.v) + tam(this.tronco.w) * 0.2 < 1.1 ? this.lento + 1 : 0; if (this.lento > 12 || this.m.passo - this.caiuEm > 360) this.musculos(); }
    this.descansar();
    const fechado = this.m.passo < this.tonto, [, abertos, fechados] = this.partes.cabeca.pecas;
    abertos.visivel = !fechado; fechados.visivel = fechado;
  }
  /** Quem está de pé olha em volta: algo rápido e pesado chegando perto, ou o chão que sumiu. */
  private vigiar(): void {
    const eu = this.tronco.p;
    for (const c of this.m.corpos) {
      if (c.dorme || c.massa < 1.5 || c.boneco === this || !c.rb.isDynamic() || !c.rb.isEnabled()) continue;
      const dy = c.p.y - eu.y; if (dy < -0.6 - c.raio || dy > 1.6 + c.raio) continue;
      const dx = eu.x - c.p.x, dz = eu.z - c.p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > c.raio + 1.2) continue;
      const v = tam(c.v), chega = (dx * c.v.x + dz * c.v.z) / (d || 1);
      if (v * c.massa < 6 || v < 0.8 || (chega < 0.4 && d > 0.6)) continue;
      // Distância de verdade entre o corpo que vem e o eixo da pessoa. Para carro e placa, o raio engana.
      const col = c.rb.collider(0), perto = proximo(c, v3(eu.x, limitar(c.p.y, eu.y + 0.2, eu.y + 1.2), eu.z)) ?? col.translation();
      const e = menos(perto, eu); if (Math.sqrt(e.x * e.x + e.z * e.z) < 0.42 + v / 60 * 1.5) { this.soltar(); return; }
    }
    if (this.m.passo > 3 && (this.m.passo + this.tronco.id) % 6 === 0) { // antes do primeiro passo o motor ainda não sabe responder a raios
      const raio = new R.Ray(v3(eu.x, eu.y + 0.25, eu.z), v3(0, -1, 0));
      if (!this.m.w.castRay(raio, 0.6, true, undefined, undefined, undefined, undefined, (c) => this.m.dono(c.handle)?.corpo.boneco !== this)) this.soltar();
    }
  }
}
const eixoX = (a: number): Q4 => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
function proximo(c: Corpo, p: V3): V3 | null {
  let r: V3 | null = null, m = Infinity;
  for (let i = 0; i < c.rb.numColliders(); i++) {
    const x = c.rb.collider(i).projectPoint(p, true); if (!x) continue;
    const d = tam(menos(x.point, p)); if (d < m) { m = d; r = { ...x.point }; }
  }
  return r;
}
