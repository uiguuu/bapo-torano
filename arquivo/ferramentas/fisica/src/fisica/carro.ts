import type { DynamicRayCastVehicleController } from '@dimforge/rapier3d-deterministic-compat';
import type { Boneco } from './boneco.ts';
import { GRUPO } from './boneco.ts';
import { cruz, eixo, girar, giroY, inv, limitar, mais, menos, qmul, type Q4, tam, UM, unit, type V3, v3, vezes } from './contas.ts';
import { type Mundo, peca } from './mundo.ts';
import type { Corpo, Forma, Peca } from './tipos.ts';

/** Peças que se soltam: onde ficam, o tamanho da caixa de colisão e quanto aguentam, em m/s de pancada somada. */
interface Solta { nome: string; p: V3; h: V3; massa: number; vida: number; peca: Peca; roda?: number }
const RODA_X = 1.116, RODA_Z = 0.72, RAIO = 0.27;
export const MASSA_CARRO = 620;
/** Onde cada pessoa senta, no referencial do carro. A origem do carro é o chão, embaixo do meio dele. */
export const BANCOS: V3[] = [v3(0.02, 0.36, -0.37), v3(0.02, 0.36, 0.37), v3(-0.92, 0.36, -0.37), v3(-0.92, 0.36, 0.37)];

/** O conversível do jogo com suspensão por raio, peças que caem e lataria que amassa onde bateu. */
export class Carro {
  readonly corpo: Corpo;
  readonly soltas: Solta[] = [];
  readonly gente: Boneco[] = [];
  /** Marcas de amassado, no referencial do carro. Só o desenho usa; a colisão continua a mesma caixa. */
  readonly amassos: { p: V3; d: V3; k: number }[] = [];
  motor = 0; freio = 0; volante = 0; cinto = false; maiorPancada = 0;
  private m: Mundo;
  private c: DynamicRayCastVehicleController;

  constructor(m: Mundo, cor: string, p: V3, giro: number, v = 0) {
    this.m = m;
    const q = giroY(giro), frente = girar(q, v3(1, 0, 0));
    const formas: Forma[] = [
      { f: 'caixa', hx: 1.8, hy: 0.15, hz: 0.78, p: v3(0, 0.45, 0) }, { f: 'caixa', hx: 0.56, hy: 0.15, hz: 0.76, p: v3(1.24, 0.74, 0) }, { f: 'caixa', hx: 0.33, hy: 0.14, hz: 0.76, p: v3(-1.47, 0.74, 0) },
      { f: 'caixa', hx: 0.97, hy: 0.14, hz: 0.06, p: v3(-0.2, 0.73, 0.74) }, { f: 'caixa', hx: 0.97, hy: 0.14, hz: 0.06, p: v3(-0.2, 0.73, -0.74) },
    ];
    this.corpo = m.corpo({ nome: 'carro', tipo: 'carro', formas: [], pecas: [{ modelo: 'carro-corpo', cor }], massa: MASSA_CARRO, p, q, v: vezes(frente, v), amortece: 0.3, rapido: true });
    const pesos = [0.72, 0.16, 0.08, 0.02, 0.02];
    formas.forEach((f, i) => m.colisor(this.corpo, f, { massa: MASSA_CARRO * pesos[i], atrito: 0.35, quique: 0.12, avisa: true, limiar: 900, grupos: GRUPO.carro }));
    this.corpo.carro = this;
    this.c = m.w.createVehicleController(this.corpo.rb); this.c.indexUpAxis = 1; this.c.setIndexForwardAxis = 0;
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, j], n) => {
      this.c.addWheel(v3(i * RODA_X, 0.45, j * RODA_Z), v3(0, -1, 0), v3(0, 0, 1), 0.2, RAIO);
      this.c.setWheelSuspensionStiffness(n, 42); this.c.setWheelSuspensionCompression(n, 3.2); this.c.setWheelSuspensionRelaxation(n, 4.2); this.c.setWheelFrictionSlip(n, 1.5); this.c.setWheelMaxSuspensionTravel(n, 0.16);
      this.por({ nome: 'roda', p: v3(i * RODA_X, 0.27, j * RODA_Z), h: v3(RAIO, 0.1, RAIO), massa: 12, vida: 6.5, roda: n }, 'carro-roda', '#ffffff');
    });
    this.por({ nome: 'capô', p: v3(1.24, 0.9, 0), h: v3(0.55, 0.035, 0.74), massa: 14, vida: 5 }, 'carro-capo', cor);
    this.por({ nome: 'porta-malas', p: v3(-1.47, 0.89, 0), h: v3(0.32, 0.035, 0.74), massa: 9, vida: 5 }, 'carro-tampa', cor);
    for (const s of [1, -1]) this.por({ nome: 'porta', p: v3(-0.2, 0.74, s * 0.79), h: v3(0.6, 0.15, 0.035), massa: 12, vida: 5.5 }, 'carro-porta', cor);
    for (const s of [1, -1]) this.por({ nome: 'para-choque', p: v3(s * 1.86, 0.34, 0), h: v3(0.05, 0.06, 0.78), massa: 7, vida: 3 }, 'carro-parachoque', '#d8dde2');
    this.por({ nome: 'para-brisa', p: v3(0.74, 1.06, 0), h: v3(0.03, 0.2, 0.7), massa: 5, vida: 4 }, 'carro-parabrisa', '#ffffff');
    m.carros.push(this);
    if (v) for (let n = 0; n < 4; n++) this.c.setWheelBrake(n, 0);
  }
  private por(s: Omit<Solta, 'peca'>, modelo: string, cor: string): void { const x = peca({ modelo, cor, p: { ...s.p } }); this.corpo.pecas.push(x); this.soltas.push({ ...s, peca: x }); }
  embarcar(b: Boneco, banco: number): void { b.sentar(this.corpo, BANCOS[banco], giroY(Math.PI / 2)); this.gente.push(b); }

  /** Caiu da maquete. O controle do veículo precisa sair antes do corpo, senão o motor aborta. */
  sumir(): void { this.m.w.removeVehicleController(this.c); for (const b of this.gente.splice(0)) { b.assento = null; b.recolher(); } }

  passo(dt: number): void {
    if (this.corpo.dorme && !this.motor) return;
    const { c } = this;
    for (const s of this.soltas) if (s.roda !== undefined) {
      const n = s.roda;
      c.setWheelEngineForce(n, this.motor * 160); c.setWheelBrake(n, this.freio * 9); if (n < 2) c.setWheelSteering(n, this.volante);
    }
    c.updateVehicle(dt, undefined, undefined, (x) => this.m.dono(x.handle)?.corpo !== this.corpo && !this.m.dono(x.handle)?.corpo.boneco);
    for (const s of this.soltas) if (s.roda !== undefined) {
      const n = s.roda, y = 0.45 - (c.wheelSuspensionLength(n) ?? 0.2);
      s.peca.p.y = limitar(y, 0.18, 0.42); s.peca.q = qmul(giroY(c.wheelSteering(n) ?? 0), eixo(v3(0, 0, 1), -(c.wheelRotation(n) ?? 0)));
    }
  }

  /** Pancada num ponto do mundo. Amassa, solta o que estiver perto e joga para fora quem está sem cinto. */
  bateram(p: V3, direcao: V3, vn: number, outro: Corpo | null): void {
    const mo = !outro || outro.rb.isFixed() ? MASSA_CARRO : outro.boneco ? 40 : Math.min(MASSA_CARRO, outro.massa), dv = (vn * mo) / (mo + MASSA_CARRO) * 2;
    if (dv < 1.1) return;
    this.maiorPancada = Math.max(this.maiorPancada, dv);
    const lp = girar(inv(this.corpo.q), menos(p, this.corpo.p)), ld = girar(inv(this.corpo.q), direcao);
    if (this.amassos.length < 14) this.amassos.push({ p: lp, d: ld, k: limitar(dv * 0.045, 0.05, 0.42) });
    for (const s of [...this.soltas]) { const d = tam(menos(s.p, lp)); if (d < 1.5) { s.vida -= dv * (1 - d / 1.7); if (s.vida <= 0) this.soltarPeca(s, direcao, dv); } }
    if (dv > 4.2 && !this.cinto) for (const b of this.gente.splice(0)) {
      // Quem está dentro continua na velocidade que o carro tinha, com um salto para passar por cima da porta.
      const r = this.m.rng; b.arremessar(v3(r.sino() * 0.8, 2.2 + dv * 0.22, r.sino() * 0.8)); b.tonto = this.m.passo + 200;
    }
    this.motor = 0; this.freio = dv > 3 ? 0.25 : this.freio;
    if (dv > 5 && this.corpo.brasa) this.corpo.brasa.calor += dv * 0.06;
  }
  private soltarPeca(s: Solta, direcao: V3, dv: number): void {
    this.soltas.splice(this.soltas.indexOf(s), 1); this.corpo.pecas.splice(this.corpo.pecas.indexOf(s.peca), 1);
    const c = this.corpo, p = mais(c.p, girar(c.q, s.peca.p)), q: Q4 = qmul(c.q, s.peca.q), r = this.m.rng, fora = unit(girar(c.q, v3(s.p.x * 0.4, 0.8, s.p.z)));
    const v = mais(mais(mais(c.v, cruz(c.w, menos(p, c.p))), fora, 1.4 + dv * 0.25), direcao, dv * 0.12), w = vezes(v3(r.sino(), r.sino(), r.sino()), 3 + dv);
    if (s.roda !== undefined) { this.c.setWheelMaxSuspensionForce(s.roda, 0); this.c.setWheelFrictionSlip(s.roda, 0); this.c.setWheelEngineForce(s.roda, 0); }
    if (s.nome === 'para-brisa') this.m.eventos.push({ tipo: 'cacos', p, forca: dv, cor: '#d9f3f5' });
    if (!this.m.cabe()) return;
    const forma: Forma = s.roda !== undefined ? { f: 'cilindro', h: s.h.y, r: s.h.x, q: eixo(v3(1, 0, 0), Math.PI / 2) } : { f: 'caixa', hx: s.h.x, hy: s.h.y, hz: s.h.z };
    const n = this.m.corpo({ nome: s.nome, tipo: 'solto', formas: [], pecas: [{ ...s.peca, p: v3(), q: { ...UM } }], massa: s.massa, p, q, v, w, amortece: 0.7 });
    // Nasce encostada na lataria, então não bate no carro.
    this.m.colisor(n, forma, { massa: s.massa, atrito: 0.55, quique: s.roda !== undefined ? 0.45 : 0.2, grupos: (0x0004 << 16) | 0xfffd });
  }
  inclinacao(): number { return girar(this.corpo.q, v3(0, 1, 0)).y; }
}
