import { cruz, deBase, dist, girar, inv, limitar, mais, menos, qmul, type Q4, tam, UM, unit, type V3, v3, vezes } from './contas.ts';
import { MASSA_BONECO } from './boneco.ts';
import type { Mundo } from './mundo.ts';
import { peca } from './mundo.ts';
import type { Corpo, Dono, Forma, Peca } from './tipos.ts';
import { area, centroide, estrela, grade, type P2, voronoi } from './voronoi.ts';

/**
 * densidade em kg/m³. tenacidade, energia por área para soltar uma emenda numa pancada. aguenta, peso por área que a emenda sustenta parada.
 * energiaMinima ignora encostões. vQuebra é a velocidade em que um bloco já solto se parte ao cair.
 */
export interface Liga { densidade: number; tenacidade: number; aguenta: number; energiaMinima: number; alcance: number; vQuebra: number; lado: number; quique: number }
export const LIGA = {
  tijolo: { densidade: 650, tenacidade: 1700, aguenta: 1.5e5, energiaMinima: 110, alcance: 0.021, vQuebra: 3.4, lado: 0.55, quique: 0.04 },
  laje: { densidade: 800, tenacidade: 2300, aguenta: 6e4, energiaMinima: 220, alcance: 0.02, vQuebra: 3.2, lado: 0.85, quique: 0.03 },
  vidro: { densidade: 240, tenacidade: 9, aguenta: 4e4, energiaMinima: 110, alcance: 0.062, vQuebra: 2.2, lado: 0.4, quique: 0.05 },
  madeira: { densidade: 420, tenacidade: 5200, aguenta: 4.5e5, energiaMinima: 160, alcance: 0.016, vQuebra: 7, lado: 0.7, quique: 0.12 },
} satisfies Record<string, Liga>;
export type NomeLiga = keyof typeof LIGA;

/** Emenda entre dois pedaços. area em m². */
interface Emenda { a: Pedaco; b: Pedaco; area: number; viva: boolean }

export class Pedaco {
  peca: Peca; massa: number; ancora: boolean; estrutura: Estrutura; corpo: Corpo; dono!: Dono; liga: NomeLiga;
  forma: Forma; emendas: Emenda[] = [];
  /** 1 inteiro, perto de 0 quase queimado. */
  resiste = 1;
  /** Peso de coisas apoiadas em cima, em kg. */
  carga = 0;
  /** Vidro ainda inteiro: o painel que ele vira ao quebrar. */
  fratura: Painel | null = null;
  /** Conta interna da distribuição de peso. */
  longe = 0; acumulado = 0; painel = 0; vivo = true;
  constructor(e: Estrutura, corpo: Corpo, p: Peca, forma: Forma, massa: number, liga: NomeLiga, ancora: boolean) { this.estrutura = e; this.corpo = corpo; this.peca = p; this.forma = forma; this.massa = massa; this.liga = liga; this.ancora = ancora; }
  centro(): V3 { return mais(this.corpo.p, girar(this.corpo.q, this.peca.p)); }
}

/** Placa retangular no espaço: centro o, eixos u e v, espessura em n = u x v. */
export interface Painel {
  o: V3; u: V3; v: V3; w: number; h: number; esp: number; liga: NomeLiga; cor: string; miolo: string;
  /** Onde a placa está presa ao mundo. */
  presa: 'pe' | 'bordas' | 'nada'; lado?: number;
}

/**
 * Coisas que quebram. Cada placa é um conjunto de pedaços emendados. Pancada rompe emendas perto do ponto;
 * peso rompe emendas sobrecarregadas; o que perde o caminho até uma âncora cai, em bloco, e se parte de novo no chão.
 */
export class Estrutura {
  readonly m: Mundo;
  readonly base: Corpo;
  pedacos: Pedaco[] = [];
  /** Emendas rompidas por pancada e por excesso de peso. */
  rompidas = 0; cedeu = 0;
  /** Multiplica quanto as emendas aguentam. */
  firmeza: number;
  /** Reforço de obra: quem projeta garante que a construção inteira fica de pé com sobra. Ver assentar(). */
  private reforco = 1;
  private paineis = 0;
  private suja = false;
  private jaBateu = new Map<number, number>();

  constructor(m: Mundo, firmeza = 1) {
    this.m = m; this.firmeza = firmeza;
    this.base = m.corpo({ nome: 'estrutura', tipo: 'estrutura', formas: [], pecas: [], massa: 0, p: v3(), fixo: true });
    this.base.estrutura = this; m.estruturas.push(this);
  }

  private juntar(p: Peca, forma: Forma, massa: number, liga: NomeLiga, ancora: boolean, corpo: Corpo, painel: number): Pedaco {
    const x = new Pedaco(this, corpo, p, forma, massa, liga, ancora);
    x.painel = painel; this.pedacos.push(x); corpo.pecas.push(p); this.prender(x, corpo);
    return x;
  }
  private prender(x: Pedaco, corpo: Corpo): void {
    x.corpo = corpo;
    x.dono = this.m.colisor(corpo, { ...x.forma, p: x.peca.p, q: x.peca.q }, { massa: x.massa, atrito: x.liga === 'vidro' ? 0.35 : 0.75, quique: LIGA[x.liga].quique, avisa: true, limiar: 90 + x.massa * 45 });
    x.dono.pedaco = x;
  }
  private emendar(a: Pedaco, b: Pedaco, area: number): void { const e: Emenda = { a, b, area, viva: true }; a.emendas.push(e); b.emendas.push(e); }

  /** Placa já dividida em pedaços. */
  placa(d: Painel): Pedaco[] { return this.cortar(d, grade(d.w, d.h, d.lado ?? LIGA[d.liga].lado, this.m.rng), this.base); }
  /** Vidro inteiro: uma peça só até a primeira pancada. */
  vidraca(d: Painel): Pedaco {
    const q = deBase(d.u, d.v, cruz(d.u, d.v)), { w, h } = d;
    const p = peca({ modelo: 'prisma', cor: d.cor, miolo: d.miolo, vidro: d.liga === 'vidro', p: { ...d.o }, q, esc: v3(1, 1, d.esp), poligono: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] });
    const x = this.juntar(p, { f: 'caixa', hx: w / 2, hy: h / 2, hz: d.esp / 2 }, w * h * d.esp * LIGA[d.liga].densidade, d.liga, true, this.base, ++this.paineis);
    x.fratura = d; return x;
  }
  /** Peça avulsa de madeira ou concreto, em caixa. */
  viga(liga: NomeLiga, cor: string, w: number, h: number, d: number, p: V3, ancora = false, q: Q4 = UM): Pedaco {
    return this.juntar(peca({ modelo: 'bloco', cor, esc: v3(w, h, d), p, q: { ...q } }), { f: 'caixa', hx: w / 2, hy: h / 2, hz: d / 2 }, w * h * d * LIGA[liga].densidade, liga, ancora, this.base, ++this.paineis);
  }

  private cortar(d: Painel, sementes: P2[], corpo: Corpo): Pedaco[] {
    const n = cruz(d.u, d.v), q = deBase(d.u, d.v, n), cel = voronoi(sementes, d.w, d.h), id = ++this.paineis, liga = LIGA[d.liga], novos = new Map<number, Pedaco>();
    cel.forEach((c, i) => {
      const a = c.contorno.length > 2 ? area(c.contorno) : 0; if (a < 0.0012) return;
      const [cx, cy] = centroide(c.contorno), poli = c.contorno.map(([x, y]): P2 => [x - cx, y - cy]), pts: number[] = [];
      for (const s of [-1, 1]) for (const [x, y] of poli) pts.push(x * 0.985, y * 0.985, (s * d.esp) / 2);
      const pos = mais(mais(d.o, d.u, cx), d.v, cy);
      // Num corpo que já anda, a placa está no referencial dele.
      const local = girar(inv(corpo.q), menos(pos, corpo.p)), lq = qmul(inv(corpo.q), q);
      const preso = d.presa === 'bordas' ? c.vizinhos.includes(-1) : d.presa === 'pe' && c.contorno.some(([, y]) => y < -d.h / 2 + 0.01);
      novos.set(i, this.juntar(peca({ modelo: 'prisma', cor: d.cor, miolo: d.miolo, vidro: d.liga === 'vidro', p: local, q: lq, esc: v3(1, 1, d.esp), poligono: poli }), { f: 'casco', pontos: new Float32Array(pts) }, a * d.esp * liga.densidade, d.liga, preso, corpo, id));
    });
    cel.forEach((c, i) => c.vizinhos.forEach((j, k) => {
      if (j <= i || !novos.has(i) || !novos.has(j)) return;
      const [x0, y0] = c.contorno[k], [x1, y1] = c.contorno[(k + 1) % c.contorno.length], t = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2);
      if (t > 0.01) this.emendar(novos.get(i)!, novos.get(j)!, t * d.esp);
    }));
    return [...novos.values()];
  }

  /** Emenda peças de placas diferentes que se encostam. Chamar uma vez, depois de pôr tudo. */
  costurar(folga = 0.05): void {
    const caixas = this.pedacos.map((x) => {
      const pts: V3[] = []; const f = x.forma;
      if (f.f === 'casco') for (let i = 0; i < f.pontos.length; i += 3) pts.push(v3(f.pontos[i], f.pontos[i + 1], f.pontos[i + 2]));
      else if (f.f === 'caixa') for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) pts.push(v3(a * f.hx, b * f.hy, c * f.hz));
      const m = pts.map((p) => mais(x.peca.p, girar(x.peca.q, p)));
      return { a: v3(Math.min(...m.map((p) => p.x)), Math.min(...m.map((p) => p.y)), Math.min(...m.map((p) => p.z))), b: v3(Math.max(...m.map((p) => p.x)), Math.max(...m.map((p) => p.y)), Math.max(...m.map((p) => p.z))) };
    });
    for (let i = 0; i < caixas.length; i++) for (let j = i + 1; j < caixas.length; j++) {
      if (this.pedacos[i].painel === this.pedacos[j].painel) continue;
      const A = caixas[i], B = caixas[j], s = (['x', 'y', 'z'] as const).map((e) => Math.min(A.b[e], B.b[e]) - Math.max(A.a[e], B.a[e]) + folga);
      if (s.some((v) => v <= 0)) continue;
      s.sort((a, b) => b - a); this.emendar(this.pedacos[i], this.pedacos[j], Math.max(0.004, s[0] * s[1]));
    }
  }
  /** Fim da obra: mede a emenda mais carregada e reforça tudo por igual até sobrar folga, seja qual for o sorteio dos pedaços. */
  assentar(): void { this.reforco = 1; this.reforco = Math.max(1, (this.esforco * this.firmeza) / 0.55); }
  /** Conta o peso de um objeto que começa apoiado aqui. */
  apoiar(c: Corpo): void {
    let melhor: Pedaco | null = null, d = Infinity;
    for (const x of this.pedacos) { const p = x.centro(), e = (p.x - c.p.x) ** 2 + (p.z - c.p.z) ** 2 + (p.y > c.p.y ? 99 : (c.p.y - p.y) * 0.1); if (e < d) { d = e; melhor = x; } }
    if (melhor) melhor.carga += c.massa;
  }

  /** Alguém bateu num pedaço. direcao é para onde quem bateu ia. */
  bateram(eu: Dono, outro: Dono, p: V3, direcao: V3, vn: number): void {
    const x = eu.pedaco!, liga = LIGA[x.liga], o = outro.corpo, preso = eu.corpo === this.base;
    if (outro.pedaco?.estrutura === this && preso && !o.rb.isDynamic()) return;
    if (this.jaBateu.get(eu.corpo.id * 4096 + (o.id % 4096)) === this.m.passo) return;
    const mo = o.rb.isFixed() ? Infinity : o.boneco ? MASSA_BONECO * 0.8 : o.massa, me = preso ? Infinity : eu.corpo.massa;
    const M = mo === Infinity ? me : me === Infinity ? mo : (mo * me) / (mo + me); if (M === Infinity) return;
    const energia = 0.5 * M * vn * vn;
    if (energia < liga.energiaMinima * this.firmeza) return;
    if (!preso && (vn < liga.vQuebra || this.nele(eu.corpo).length < 2)) return;
    this.jaBateu.set(eu.corpo.id * 4096 + (o.id % 4096), this.m.passo);
    const va = { ...o.v }, solta = this.golpe(x, p, energia, direcao, vn);
    // A batida no vidro ou no tijolo que cedeu não devolve quem bateu: ele segue, mais devagar, conforme o peso que levou junto.
    if (solta > 0 && preso && o.rb.isDynamic()) {
      const k = limitar(1 - (solta * 0.75) / (solta + mo), 0.25, 0.97);
      for (const c of o.boneco ? o.boneco.lista : [o]) { c.rb.setLinvel(vezes(c === o ? va : c.v, k), true); if (c === o) c.rb.setAngvel(vezes(c.w, 0.8), true); }
    }
  }
  nele(c: Corpo): Pedaco[] { return this.pedacos.filter((x) => x.corpo === c); }

  /** Rompe emendas em volta de p. Devolve a massa que se soltou por ali. */
  golpe(alvo: Pedaco, p: V3, energia: number, direcao: V3, v: number): number {
    const { corpo } = alvo;
    if (alvo.fratura) this.estilhacar(alvo, p);
    const liga = LIGA[alvo.liga], raio = 0.3 + liga.alcance * Math.sqrt(energia), quebradas = this.romper(corpo, p, energia, raio);
    if (!quebradas) return 0;
    this.m.eventos.push({ tipo: alvo.liga === 'vidro' ? 'cacos' : 'poeira', p: { ...p }, forca: Math.min(10, v), cor: alvo.peca.miolo ?? alvo.peca.cor });
    let massa = 0;
    for (const c of this.separar(corpo)) {
      const d = dist(c.p, p); if (d > raio * 1.3) continue;
      const perto = 1 - d / (raio * 1.3); massa += c.massa * perto; const k = perto * v * (alvo.liga === 'vidro' ? 0.95 : 0.55) * Math.min(1, 14 / (4 + c.massa * 0.25)), fora = unit(menos(c.p, p)), r = this.m.rng;
      c.rb.setLinvel(mais(mais(c.v, direcao, k), fora, k * 0.22), true);
      c.rb.setAngvel(mais(c.w, v3(r.sino(), r.sino(), r.sino()), k * 1.1), true); this.m.reler(c);
    }
    return massa;
  }
  private romper(corpo: Corpo, p: V3, energia: number, raio: number): number {
    let n = 0;
    for (const x of this.pedacos) {
      // Vidraça ainda inteira só se parte quando batem nela, e não na vizinha.
      if (x.corpo !== corpo || x.fratura) continue;
      const cx = x.centro(); if (dist(cx, p) > raio + 0.8) continue;
      for (const e of x.emendas) {
        if (!e.viva || e.a !== x) continue;
        const cb = e.b.centro(), meio = vezes(mais(cx, cb), 0.5), d = dist(meio, p); if (d > raio) continue;
        const chega = energia * (1 - d / raio) ** 2;
        if (chega > LIGA[x.liga].tenacidade * e.area * this.firmeza * Math.min(e.a.resiste, e.b.resiste)) { e.viva = false; n++; }
      }
      // Preso no chão ou na moldura também se solta, se a pancada for em cima dele.
      if (x.ancora) { const d = dist(cx, p); if (d < raio && energia * (1 - d / raio) ** 2 > LIGA[x.liga].tenacidade * 0.09 * this.firmeza) { x.ancora = false; n++; } }
    }
    this.rompidas += n; if (n) this.suja = true;
    return n;
  }
  estouro(p: V3, raio: number, forca: number): void {
    for (const c of new Set(this.pedacos.map((x) => x.corpo))) {
      let perto: Pedaco | null = null, d = raio;
      for (const x of this.pedacos) if (x.corpo === c) { const e = dist(x.centro(), p); if (e < d) { d = e; perto = x; } }
      for (const x of this.pedacos.filter((q) => q.corpo === c && q.fratura && q !== perto)) { const u = menos(x.centro(), p), q = tam(u); if (q < raio) this.golpe(x, mais(p, u, 0.5), forca * 1000 * (1 - q / raio), unit(u), forca * 0.8); }
      if (perto) this.golpe(perto, mais(p, menos(perto.centro(), p), 0.5), forca * 1000 * (1 - d / raio), unit(menos(perto.centro(), p)), forca * 0.8);
    }
  }

  private estilhacar(x: Pedaco, p: V3): void {
    const d = x.fratura!, r = menos(p, d.o), c: P2 = [limitar(r.x * d.u.x + r.y * d.u.y + r.z * d.u.z, -d.w / 2 + 0.05, d.w / 2 - 0.05), limitar(r.x * d.v.x + r.y * d.v.y + r.z * d.v.z, -d.h / 2 + 0.05, d.h / 2 - 0.05)];
    this.apagar(x);
    this.cortar(d, estrela(c, d.w, d.h, limitar(Math.round(d.w * d.h * 9), 14, 52), this.m.rng), this.base);
  }
  private apagar(x: Pedaco): void {
    x.vivo = false; this.m.tirarColisor(x.dono); this.pedacos.splice(this.pedacos.indexOf(x), 1);
    x.corpo.pecas.splice(x.corpo.pecas.indexOf(x.peca), 1);
    for (const e of x.emendas) e.viva = false;
  }

  /** Acha os grupos que perderam o caminho até uma âncora e os transforma em corpos soltos. */
  private separar(corpo: Corpo): Corpo[] {
    const meus = this.nele(corpo), visto = new Set<Pedaco>(), grupos: Pedaco[][] = [], fixo = corpo === this.base;
    const encher = (x: Pedaco) => { const g = [x]; visto.add(x); for (let i = 0; i < g.length; i++) for (const e of g[i].emendas) if (e.viva) { const o = e.a === g[i] ? e.b : e.a; if (!visto.has(o)) { visto.add(o); g.push(o); } } return g; };
    if (fixo) for (const x of meus) if (x.ancora && !visto.has(x)) encher(x);
    for (const x of meus) if (!visto.has(x)) grupos.push(encher(x));
    if (!fixo) { if (grupos.length < 2) return []; grupos.sort((a, b) => b.length - a.length || a[0].dono.col.handle - b[0].dono.col.handle); grupos.shift(); }
    const novos: Corpo[] = [];
    for (const g of grupos) { const c = this.desprender(g, corpo); if (c) novos.push(c); }
    if (!fixo) { corpo.massa = this.nele(corpo).reduce((s, x) => s + x.massa, 0); this.arrumarRaio(corpo); }
    return novos;
  }
  private arrumarRaio(c: Corpo): void { c.raio = 0; for (const x of this.nele(c)) c.raio = Math.max(c.raio, tam(x.peca.p) + 0.45); }

  private desprender(g: Pedaco[], de: Corpo): Corpo | null {
    const massa = g.reduce((s, x) => s + x.massa, 0), p = vezes(g.reduce((s, x) => mais(s, x.centro(), x.massa), v3()), 1 / massa);
    // Sem lugar: sai o caco mais miúdo que já estava solto. Se não houver nenhum, este vira poeira.
    if (!this.m.cabe() && !this.m.abrirLugar(de)) { for (const x of g) this.apagar(x); this.m.eventos.push({ tipo: 'poeira', p, forca: 1 }); this.m.aparados++; return null; }
    const r = menos(p, de.p), v = mais(de.v, cruz(de.w, r)), c = this.m.corpo({ nome: 'pedaço', tipo: 'caco', formas: [], pecas: [], massa, p, q: de.q, v, w: de.w, amortece: 0.4 });
    c.estrutura = this;
    for (const x of g) {
      const mundo = x.centro(); this.m.tirarColisor(x.dono); de.pecas.splice(de.pecas.indexOf(x.peca), 1);
      x.peca.p = girar(inv(c.q), menos(mundo, p)); x.ancora = false; x.carga = 0; c.pecas.push(x.peca); this.prender(x, c);
    }
    this.arrumarRaio(c); this.m.reler(c); return c;
  }

  /** O fogo tira resistência de um pedaço, ou o consome. */
  enfraquecer(x: Pedaco, resiste: number): void { x.resiste = resiste; if (x.corpo === this.base) this.suja = true; }
  consumir(x: Pedaco): void { if (!x.vivo) return; const { corpo } = x; this.apagar(x); if (corpo !== this.base && !this.nele(corpo).length) this.m.remover(corpo); else this.separar(corpo); this.suja = true; }

  passo(): void {
    this.arrumar();
    if (this.suja && this.m.passo % 5 === 0) this.suja = this.conferirPeso();
  }
  /** Corpos retirados pelo limite levam os pedaços junto. */
  private arrumar(): void { for (let i = this.pedacos.length - 1; i >= 0; i--) if (!this.pedacos[i].corpo.vivo) { this.pedacos[i].vivo = false; this.pedacos.splice(i, 1); } }

  /**
   * Cada pedaço passa o próprio peso para os vizinhos mais perto do chão. Emenda por cima de outra peça aguenta mais que emenda de lado,
   * e de lado mais que pendurada. Rompe só as piores de cada vez, para a queda se espalhar em vez de acontecer num quadro só.
   */
  private forcas(): { e: Emenda; k: number }[] {
    const meus = this.nele(this.base), g = this.m.o.gravidade;
    for (const x of meus) { x.longe = Infinity; x.acumulado = x.massa + x.carga; }
    const fila = meus.filter((x) => x.ancora); for (const x of fila) x.longe = 0;
    // Caminho mais curto até o chão, em que andar de lado custa mais que descer.
    for (let i = 0; i < fila.length; i++) { const x = fila[i]; for (const e of x.emendas) { if (!e.viva) continue; const o = e.a === x ? e.b : e.a, t = x.longe + this.jeito(o, x).custo + 0.015 / e.area; if (t < o.longe - 1e-9) { o.longe = t; fila.push(o); } } }
    const ordem = meus.filter((x) => x.longe < Infinity).sort((a, b) => b.longe - a.longe || a.dono.col.handle - b.dono.col.handle), ruins: { e: Emenda; k: number }[] = [];
    for (const x of ordem) {
      if (!x.longe) continue;
      const braco = 1 + 0.22 * Math.max(0, x.longe - 2), vias = x.emendas.filter((e) => e.viva).map((e) => { const o = e.a === x ? e.b : e.a, j = this.jeito(x, o); return { e, o, cabe: LIGA[x.liga].aguenta * this.reforco * e.area * j.forca * this.firmeza * Math.min(x.resiste, o.resiste) }; }).filter((y) => y.o.longe < x.longe);
      const soma = vias.reduce((s, y) => s + y.cabe, 0); if (!soma) continue;
      const k = (x.acumulado * g * braco) / soma;
      for (const y of vias) { y.o.acumulado += (x.acumulado * y.cabe) / soma; ruins.push({ e: y.e, k }); }
    }
    return ruins.sort((a, b) => b.k - a.k);
  }
  /** Quanto a emenda mais carregada usa do que aguenta. Acima de 1, cede. */
  get esforco(): number { return this.forcas()[0]?.k ?? 0; }
  private conferirPeso(): boolean {
    const ruins = this.forcas().filter((r) => r.k > 1);
    if (!ruins.length) return false;
    for (const { e } of ruins.slice(0, 8)) { e.viva = false; this.cedeu++; this.m.eventos.push({ tipo: 'poeira', p: vezes(mais(e.a.centro(), e.b.centro()), 0.5), forca: 2, cor: e.a.peca.miolo ?? e.a.peca.cor }); }
    this.separar(this.base);
    return true;
  }
  /** De x para o apoio o: em cima dele, ao lado ou pendurado. */
  private jeito(x: Pedaco, o: Pedaco): { custo: number; forca: number } {
    const d = menos(x.peca.p, o.peca.p), s = d.y / (tam(d) || 1);
    return s > 0.45 ? { custo: 1, forca: 1 } : s > -0.45 ? { custo: 2.2, forca: 0.3 } : { custo: 4, forca: 0.16 };
  }
  /** Fração da massa que ainda está de pé. */
  get dePe(): number { let a = 0, t = 0; for (const x of this.pedacos) { t += x.massa; if (x.corpo === this.base) a += x.massa; } return t ? a / t : 0; }
}
