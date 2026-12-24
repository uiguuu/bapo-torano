import type { Collider, ColliderDesc, EventQueue, World } from '@dimforge/rapier3d-deterministic-compat';
import { Rng } from '../do-jogo/sim/rng.ts';
import type { Boneco } from './boneco.ts';
import type { Carro } from './carro.ts';
import { dist, menos, ponto, type Q4, tam, UM, unit, type V3, v3, vezes } from './contas.ts';
import type { Estrutura } from './estrutura.ts';
import { Fogo } from './fogo.ts';
import { R } from './motor.ts';
import type { Corpo, Dono, Evento, Forma, Peca, Tipo } from './tipos.ts';

/** O jogo anda em 60 passos por segundo. Os subpassos só refinam a conta dentro de cada um. */
export const DT = 1 / 60;
/** Quem sai da maquete e cai para sempre deixa de existir abaixo daqui. */
const ABISMO = -14;

export interface Opcoes { subpassos: number; limite: number; gravidade: number; semente: number }
export const PADRAO: Opcoes = { subpassos: 2, limite: 450, gravidade: 9.8, semente: 7 };
export interface DescricaoCorpo {
  nome: string; tipo?: Tipo; formas: Forma[]; pecas: Omit<Peca, 'tisna' | 'visivel' | 'p' | 'q' | 'esc'>[] | Partial<Peca>[];
  massa: number; p: V3; q?: Q4; v?: V3; w?: V3; atrito?: number; quique?: number; fixo?: boolean; rapido?: boolean; avisa?: boolean; amortece?: number;
}
export interface Tempos { motor: number; regras: number }

export const peca = (o: Partial<Peca> & { modelo: string }): Peca => ({ cor: '#ffffff', esc: v3(1, 1, 1), p: v3(), q: { ...UM }, tisna: 0, visivel: true, ...o });

function descrever(f: Forma): ColliderDesc {
  const C = R.ColliderDesc;
  const d = f.f === 'caixa' ? C.cuboid(f.hx, f.hy, f.hz) : f.f === 'cilindro' ? C.cylinder(f.h, f.r) : f.f === 'capsula' ? C.capsule(f.h, f.r) : f.f === 'bola' ? C.ball(f.r) : C.convexHull(f.pontos);
  if (!d) throw new Error('contorno degenerado');
  if (f.p) d.setTranslation(f.p.x, f.p.y, f.p.z);
  if (f.q) d.setRotation(f.q);
  return d;
}
const alcance = (f: Forma): number => {
  const p = f.p ? tam(f.p) : 0;
  if (f.f === 'caixa') return p + Math.sqrt(f.hx ** 2 + f.hy ** 2 + f.hz ** 2);
  if (f.f === 'bola') return p + f.r;
  if (f.f === 'casco') { let m = 0; for (let i = 0; i < f.pontos.length; i += 3) m = Math.max(m, Math.sqrt(f.pontos[i] ** 2 + f.pontos[i + 1] ** 2 + f.pontos[i + 2] ** 2)); return p + m; }
  return p + f.h + f.r;
};

/**
 * A simulação inteira de uma cena. Não conhece tela nem relógio: quem chama decide quando dar o próximo passo.
 * Mesma cena, mesmos ajustes e mesmos comandos nos mesmos passos dão o mesmo resultado.
 */
export class Mundo {
  readonly w: World;
  readonly rng: Rng;
  readonly o: Opcoes;
  readonly corpos: Corpo[] = [];
  readonly bonecos: Boneco[] = [];
  readonly carros: Carro[] = [];
  readonly estruturas: Estrutura[] = [];
  readonly fogo: Fogo;
  /** Batidas do último passo. Quem desenha lê e esvazia. */
  readonly eventos: Evento[] = [];
  readonly tempos: Tempos = { motor: 0, regras: 0 };
  passo = 0;
  /** Quantos corpos já foram retirados para respeitar o limite. */
  aparados = 0;
  readonly base: Corpo;
  private fila: EventQueue;
  private porCorpo = new Map<number, Corpo>();
  private porColisor = new Map<number, Dono>();
  private proximo = 1;
  /** Regras que rodam antes de cada passo, na ordem em que foram postas. */
  readonly antes: (() => void)[] = [];

  constructor(o: Partial<Opcoes> = {}) {
    this.o = { ...PADRAO, ...o };
    this.w = new R.World(v3(0, -this.o.gravidade, 0));
    this.w.timestep = DT / this.o.subpassos;
    this.w.numSolverIterations = this.o.subpassos > 1 ? 4 : 8;
    this.rng = new Rng(this.o.semente);
    this.fila = new R.EventQueue(true);
    this.fogo = new Fogo(this);
    this.base = this.corpo({ nome: 'cenário', tipo: 'cenario', formas: [], pecas: [], massa: 0, p: v3(), fixo: true });
  }

  corpo(d: DescricaoCorpo): Corpo {
    const b = d.fixo ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic();
    b.setTranslation(d.p.x, d.p.y, d.p.z).setRotation(d.q ?? UM);
    if (d.v) b.setLinvel(d.v.x, d.v.y, d.v.z);
    if (d.w) b.setAngvel(d.w);
    b.setCcdEnabled(!!d.rapido).setAngularDamping(d.amortece ?? 0.15).setLinearDamping(0.02);
    const rb = this.w.createRigidBody(b), q = { ...(d.q ?? UM) };
    const c: Corpo = {
      id: this.proximo++, tipo: d.tipo ?? 'solto', nome: d.nome, rb, massa: d.massa, raio: 0, p: { ...d.p }, q, pa: { ...d.p }, qa: { ...q },
      v: { ...(d.v ?? v3()) }, w: { ...(d.w ?? v3()) }, pecas: (d.pecas as Peca[]).map((x) => peca(x)), nasceu: this.passo, vivo: true, dorme: false, lento: 0, some: 1,
    };
    this.corpos.push(c); this.porCorpo.set(rb.handle, c);
    // A massa se divide entre as formas pelo volume, para o centro de massa cair no lugar certo.
    const vol = d.formas.map((f) => (f.f === 'caixa' ? 8 * f.hx * f.hy * f.hz : f.f === 'bola' ? 4.19 * f.r ** 3 : f.f === 'casco' ? 1 : 6.28 * f.r ** 2 * f.h)), soma = vol.reduce((a, x) => a + x, 0);
    d.formas.forEach((f, i) => { this.colisor(c, f, { massa: (d.massa * vol[i]) / soma, atrito: d.atrito, quique: d.quique, avisa: d.avisa }); });
    return c;
  }
  colisor(c: Corpo, f: Forma, o: { massa?: number; atrito?: number; quique?: number; avisa?: boolean; limiar?: number; grupos?: number } = {}): Dono {
    const d = descrever(f).setFriction(o.atrito ?? 0.6).setRestitution(o.quique ?? 0.08);
    if (o.massa !== undefined) d.setMass(o.massa);
    if (o.avisa) d.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(o.limiar ?? 60);
    if (o.grupos !== undefined) d.setCollisionGroups(o.grupos);
    const col = this.w.createCollider(d, c.rb), dono: Dono = { corpo: c, col };
    this.porColisor.set(col.handle, dono); c.raio = Math.max(c.raio, alcance(f));
    return dono;
  }
  tirarColisor(d: Dono): void { this.porColisor.delete(d.col.handle); this.w.removeCollider(d.col, true); }
  dono(handle: number): Dono | undefined { return this.porColisor.get(handle); }

  /** Bloco parado do cenário. O que se vê é o que bate. */
  bloco(cor: string, w: number, h: number, d: number, x: number, y: number, z: number, o: { q?: Q4; atrito?: number; fantasma?: boolean; modelo?: string } = {}): void {
    if (!o.fantasma) this.colisor(this.base, { f: 'caixa', hx: w / 2, hy: h / 2, hz: d / 2, p: v3(x, y, z), q: o.q }, { atrito: o.atrito ?? 0.75 });
    this.base.pecas.push(peca({ modelo: o.modelo ?? 'bloco', cor, esc: v3(w, h, d), p: v3(x, y, z), q: { ...(o.q ?? UM) } }));
  }

  remover(c: Corpo): void {
    if (!c.vivo) return;
    c.vivo = false; this.porCorpo.delete(c.rb.handle);
    for (let i = 0; i < c.rb.numColliders(); i++) this.porColisor.delete(c.rb.collider(i).handle);
    if (c.carro) { c.carro.sumir(); this.carros.splice(this.carros.indexOf(c.carro), 1); }
    this.w.removeRigidBody(c.rb);
    this.corpos.splice(this.corpos.indexOf(c), 1);
    this.fogo.esquecer(c);
  }

  /** Um passo de jogo. */
  avancar(): void {
    const t0 = performance.now();
    this.fogo.passo(); for (const f of this.antes) f();
    for (const b of this.bonecos) b.passo();
    let motor = 0;
    for (const c of this.corpos) if (!c.dorme || c.pa.x !== c.p.x || c.pa.y !== c.p.y || c.pa.z !== c.p.z) { Object.assign(c.pa, c.p); Object.assign(c.qa, c.q); }
    for (let s = 0; s < this.o.subpassos; s++) {
      for (const c of this.carros) c.passo(DT / this.o.subpassos);
      const t = performance.now(); this.w.step(this.fila); motor += performance.now() - t;
      this.contatos(); // compara a velocidade de antes com a de agora, então vem antes de ler a nova
      this.ler();
    }
    this.acalmar(); for (const e of this.estruturas) e.passo();
    this.limpar(); this.passo++;
    this.tempos.motor = motor; this.tempos.regras = performance.now() - t0 - motor;
  }

  private ler(): void {
    for (const c of this.corpos) {
      if (c.rb.isFixed()) continue;
      const dorme = c.rb.isSleeping();
      if (dorme && c.dorme) continue;
      c.dorme = dorme;
      c.rb.translation(c.p); c.rb.rotation(c.q); c.rb.linvel(c.v); c.rb.angvel(c.w);
    }
  }
  /** Lata que rola devagar para sempre e braço que treme não deixam a pilha dormir. Quem fica quase parado por meio segundo é freado até dormir. */
  private acalmar(): void {
    for (const c of this.corpos) {
      if (c.dorme || c.massa > 60 || c.carro || !c.rb.isDynamic()) continue;
      const v = c.v.x * c.v.x + c.v.y * c.v.y + c.v.z * c.v.z, w = c.w.x * c.w.x + c.w.y * c.w.y + c.w.z * c.w.z;
      c.lento = v < 0.05 && w < 14 ? c.lento + 1 : 0;
      if (c.lento > 30) { c.rb.setLinvel(vezes(c.v, 0.8), false); c.rb.setAngvel(vezes(c.w, 0.75), false); }
      // Caco torto que só treme no lugar dorme à força. Boneco não: dormir com as juntas tensas faz a pilha saltar depois.
      if (c.lento > 180 && !c.boneco) { c.rb.sleep(); c.lento = 0; }
    }
  }
  /** Depois de mexer na pose ou no tipo de um corpo por fora do passo. */
  reler(c: Corpo): void { c.rb.translation(c.p); c.rb.rotation(c.q); c.rb.linvel(c.v); c.rb.angvel(c.w); c.dorme = false; }

  private lista: { a: Dono; b: Dono; f: number }[] = [];
  private contatos(): void {
    const { lista } = this; lista.length = 0;
    this.fila.drainContactForceEvents((e) => { const a = this.porColisor.get(e.collider1()), b = this.porColisor.get(e.collider2()); if (a && b) lista.push({ a, b, f: e.totalForceMagnitude() }); });
    if (!lista.length) return;
    lista.sort((x, y) => x.a.col.handle - y.a.col.handle || x.b.col.handle - y.b.col.handle);
    for (const { a, b, f } of lista) {
      if (!a.corpo.vivo || !b.corpo.vivo || !a.col.isValid() || !b.col.isValid()) continue;
      const c = this.contato(a.col, b.col); if (!c) continue;
      const rel = menos(this.chegada(b.corpo, c.p), this.chegada(a.corpo, c.p)), vn = Math.abs(ponto(rel, c.n));
      if (vn < 0.6) continue;
      if (vn > 2.2 && f > 250) this.eventos.push({ tipo: 'batida', p: c.p, forca: Math.min(12, vn) });
      for (const [eu, outro, sinal] of [[a, b, 1], [b, a, -1]] as const) {
        if (!eu.col.isValid() || !eu.corpo.vivo) continue;
        // direcao aponta de quem bate para quem apanha
        const direcao = vezes(rel, sinal);
        if (eu.pedaco) eu.pedaco.estrutura.bateram(eu, outro, c.p, unit(direcao), vn);
        else if (eu.corpo.carro) eu.corpo.carro.bateram(c.p, unit(direcao), vn, outro.corpo);
        else if (eu.corpo.boneco) eu.corpo.boneco.bateram(eu.corpo, vn, unit(direcao), outro.corpo);
      }
    }
  }
  private chegada(c: Corpo, p: V3): V3 { const r = menos(p, c.p), { v, w } = c; return v3(v.x + w.y * r.z - w.z * r.y, v.y + w.z * r.x - w.x * r.z, v.z + w.x * r.y - w.y * r.x); }
  private contato(a: Collider, b: Collider): { p: V3; n: V3 } | null {
    let r: { p: V3; n: V3 } | null = null, fundo = Infinity;
    this.w.contactPair(a, b, (m) => {
      for (let i = 0; i < m.numSolverContacts(); i++) { const d = m.solverContactDist(i); if (d < fundo) { fundo = d; r = { p: { ...m.solverContactPoint(i)! }, n: { ...m.normal() } }; } }
    });
    return r;
  }

  /** Empurrão de explosão: decai com a distância, levanta um pouco, quebra estrutura e derruba quem está de pé. */
  explodir(p: V3, raio: number, forca: number): void {
    this.eventos.push({ tipo: 'explosao', p: { ...p }, forca });
    for (const e of [...this.estruturas]) e.estouro(p, raio, forca);
    for (const b of this.bonecos) if (b.emPe && dist(b.centro(), p) < raio) b.soltar();
    for (const c of [...this.corpos]) {
      if (!c.rb.isDynamic() || !c.rb.isEnabled()) continue;
      const d = dist(c.p, p); if (d > raio) continue;
      const u = unit(menos(c.p, p)), k = (1 - d / raio) ** 1.2 * forca;
      // Mira em variação de velocidade; objeto leve não vira projétil infinito.
      const dv = Math.min(15, (k * 10) / Math.sqrt(Math.max(1, c.boneco ? 40 : c.massa)));
      c.rb.applyImpulse(vezes(unit(v3(u.x, u.y + 0.55, u.z)), dv * c.massa), true);
      c.rb.applyTorqueImpulse(vezes(v3(this.rng.sino(), this.rng.sino(), this.rng.sino()), dv * c.massa * c.raio * 0.12), true);
      if (c.brasa) c.brasa.calor += (1 - d / raio) * 1.3;
      if (c.carro) c.carro.bateram(p, u, dv, null);
    }
  }

  /** Quem está de pé já conta: pode cair a qualquer hora. */
  get soltos(): number { let n = 0; for (const c of this.corpos) if (c.boneco || !c.rb.isFixed()) n++; return n; }
  get acordados(): number { let n = 0; for (const c of this.corpos) if (!c.rb.isFixed() && !c.dorme && c.rb.isEnabled()) n++; return n; }
  /** Cabe mais um corpo? Quem não couber vira só poeira. */
  cabe(n = 1): boolean { return this.soltos + n <= this.o.limite; }

  /** Tira na hora o menor caco antigo. Nunca o corpo que está se partindo agora. */
  abrirLugar(poupa: Corpo): boolean {
    let pior: Corpo | null = null;
    for (const c of this.corpos) if (c.tipo === 'caco' && c !== poupa && c.nasceu < this.passo && (!pior || c.massa < pior.massa)) pior = c;
    if (!pior) return false;
    this.remover(pior); this.aparados++; return true;
  }
  private limpar(): void {
    for (const c of [...this.corpos]) {
      if (c.p.y < ABISMO && !c.rb.isFixed()) { if (c.boneco) { if (c.boneco.tronco === c) c.boneco.recolher(); } else this.remover(c); continue; }
      if (c.some < 1) { c.some -= DT * 2; if (c.some <= 0) { this.remover(c); this.aparados++; } }
    }
    // Perto do limite, os cacos mais miúdos e mais velhos vão embora antes de faltar lugar.
    if (this.passo % 15 === 0) {
      const sobra = this.soltos - this.o.limite * 0.9;
      if (sobra > 0) {
        const lixo = this.corpos.filter((c) => c.tipo === 'caco' && c.some === 1).sort((a, b) => a.massa - b.massa || a.nasceu - b.nasceu);
        for (const c of lixo.slice(0, Math.ceil(sobra))) c.some = 0.999;
      }
    }
  }

  /** Resumo da pose de tudo. Dois mundos iguais dão o mesmo número. */
  assinatura(): string {
    let h = 2166136261; const f = new Float32Array(1), u = new Uint32Array(f.buffer);
    const por = (x: number) => { f[0] = x; h = Math.imul(h ^ u[0], 16777619) >>> 0; };
    por(this.passo); por(this.corpos.length);
    for (const c of this.corpos) { por(c.id); por(c.p.x); por(c.p.y); por(c.p.z); por(c.q.x); por(c.q.y); por(c.q.z); por(c.q.w); }
    return h.toString(16).padStart(8, '0');
  }
  /** Algum número virou infinito ou indefinido? */
  sao(): boolean { return this.corpos.every((c) => Number.isFinite(c.p.x + c.p.y + c.p.z + c.q.w + c.v.x + c.v.y + c.v.z)); }
  descartar(): void { this.fila.free(); this.w.free(); }
}
