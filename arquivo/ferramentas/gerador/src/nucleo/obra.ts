import { itemDoCatalogo } from '../editor-v1/modelo/catalogo.ts';
import { centrado, girar, girarRet, mover, passagens } from '../editor-v1/modelo/geometria.ts';
import { arredondar, LIMITES } from '../editor-v1/modelo/limites.ts';
import type { Edificio, Giro, Item, Lado, Mapa, Modulo, PisoCalcada, PisoRua, PisoTerreno, Ret } from '../editor-v1/modelo/tipos.ts';
import { fundoDoLote, larguraDoLote, type Lugar } from './acervo.ts';
import { cx, cz, toca, type Quadra } from './tracado.ts';

export type TipoDeLote = 'comercio' | 'casa' | 'igreja' | 'praca';
/** Um endereço do bairro: o que é, onde fica e quem cabe nele. */
export interface Lote { tipo: TipoDeLote; nome: string; r: Ret; item: string; lugar?: Lugar; lotacao: number }

/** Uma testada: o lado de uma quadra que dá para a rua. */
export interface Frente { quadra: Quadra; lado: Lado; giro: Giro; nivel: 1 | 2; de: number; ate: number }
export const GIRO: Record<Lado, Giro> = { frente: 0, direita: 1, fundo: 2, esquerda: 3 };
export const deitado = (l: Lado): boolean => l === 'frente' || l === 'fundo';

/** Retângulo ao longo de uma testada: u corre no eixo da rua; a e b contam da linha das fachadas para dentro da quadra. */
export function naFrente(f: Frente, u0: number, u1: number, a: number, b: number): Ret {
  const m = f.quadra.miolo;
  switch (f.lado) {
    case 'frente': return { x0: u0, x1: u1, z0: m.z1 - b, z1: m.z1 - a };
    case 'fundo': return { x0: u0, x1: u1, z0: m.z0 + a, z1: m.z0 + b };
    case 'direita': return { z0: u0, z1: u1, x0: m.x1 - b, x1: m.x1 - a };
    case 'esquerda': return { z0: u0, z1: u1, x0: m.x0 + a, x1: m.x0 + b };
  }
}
export const inflar = (r: Ret, v: number): Ret => ({ x0: r.x0 - v, x1: r.x1 + v, z0: r.z0 - v, z1: r.z1 + v });
const cabeEm = (a: Ret, b: Ret): boolean => a.x0 >= b.x0 - 1e-6 && a.x1 <= b.x1 + 1e-6 && a.z0 >= b.z0 - 1e-6 && a.z1 <= b.z1 + 1e-6;

/** O canteiro de obras: recebe peças, sabe o que já está ocupado e o que precisa continuar livre. */
export class Obra {
  readonly itens: Item[] = [];
  readonly lotes: Lote[] = [];
  readonly quintais: Ret[] = [];
  private cheios: Ret[] = [];
  /** Frente de porta, chegada de faixa e pista: nada que barre alguém entra aqui. */
  private reservas: Ret[] = [];
  private terrenos: { quadra: Quadra; r: Ret }[] = [];
  private n = 0;
  readonly terreno: Ret; readonly modulos: readonly Modulo[];
  /** Folga para trajetos e para a pessoa ainda pôr coisas no editor. */
  static readonly TETO = LIMITES.itens - 200;
  constructor(terreno: Ret, modulos: readonly Modulo[]) { this.terreno = terreno; this.modulos = modulos; }
  get lotada(): boolean { return this.itens.length >= Obra.TETO; }
  private id(): string { return `p${++this.n}`; }

  rua(r: Ret, piso: PisoRua): void { this.itens.push({ id: this.id(), tipo: 'rua', ...medidas(r), piso }); }
  calcada(r: Ret, piso: PisoCalcada): string { const id = this.id(); this.itens.push({ id, tipo: 'calcada', ...medidas(r), piso }); return id; }
  reservar(r: Ret): void { this.reservas.push(r); }
  ocupar(r: Ret): void { this.cheios.push(r); }

  /** O terreno está livre e dentro da quadra? */
  vago(q: Quadra, r: Ret): boolean { return cabeEm(r, q.miolo) && !this.terrenos.some((t) => t.quadra === q && toca(t.r, r)); }
  lotear(q: Quadra, r: Ret): void { this.terrenos.push({ quadra: q, r }); }
  /** Primeiro pedaço vago de uma testada, andando de meio em meio metro a partir de uma ponta. */
  achar(f: Frente, largura: number, fundo: number, doFim: boolean, serve: (r: Ret) => boolean = () => true): Ret | null {
    for (let k = 0; k <= Math.floor((f.ate - f.de - largura) * 2 + 1e-6); k++) {
      const u = doFim ? f.ate - largura - k / 2 : f.de + k / 2, r = naFrente(f, u, u + largura, 0, fundo);
      if (this.vago(f.quadra, r) && serve(r)) return r;
    }
    return null;
  }

  /** Põe um módulo da biblioteca num lote, com a fachada na linha da calçada. */
  modulo(l: Lugar, f: Frente, lote: Ret): void {
    const m = l.modulo!, g = ((l.giro + f.giro) % 4) as Giro, inverte = f.lado === 'direita' || f.lado === 'fundo';
    const antes = inverte ? l.sobra.direita : l.sobra.esquerda, u = (deitado(f.lado) ? lote.x0 : lote.z0) + antes;
    const r = naFrente(f, u, u + l.largura, l.sobra.frente, l.sobra.frente + l.profundidade), id = this.id();
    this.itens.push({ id, tipo: 'modulo', modulo: m.id, x: arredondar(cx(r)), z: arredondar(cz(r)), giro: g });
    this.cheios.push(r); this.portas(id, l.deCarro);
    // O corredor de uma porta lateral ou de fundo não pode receber árvore.
    if (larguraDoLote(l) > l.largura + 0.5 || fundoDoLote(l) > l.profundidade + 0.5) this.reservar(lote);
    this.lotes.push({ tipo: l.moradia ? 'casa' : 'comercio', nome: l.nome, r, item: id, lugar: l, lotacao: l.lotacao });
  }
  /** Edifício comum do editor. Devolve a peça para quem for mobiliar. */
  edificio(tipo: TipoDeLote, f: Frente, r: Ret, o: Pick<Edificio, 'nome' | 'altura' | 'cor' | 'corPiso' | 'telhado'> & { porta: number; vao: number }, lotacao: number, lugar?: Lugar): Edificio {
    const w = deitado(f.lado) ? r.x1 - r.x0 : r.z1 - r.z0, d = deitado(f.lado) ? r.z1 - r.z0 : r.x1 - r.x0, { porta, vao, ...resto } = o;
    const e: Edificio = { id: this.id(), tipo: 'edificio', x: arredondar(cx(r)), z: arredondar(cz(r)), giro: f.giro, largura: w, profundidade: d, ...resto, portas: [{ lado: 'frente', posicao: porta, largura: vao }] };
    this.itens.push(e); this.cheios.push(...paredes(e)); this.portas(e.id, new Set());
    this.lotes.push({ tipo, nome: e.nome, r, item: e.id, lugar, lotacao }); return e;
  }
  /** Guarda o espaço de fora de cada porta, e o de dentro nos edifícios. */
  private portas(id: string, deCarro: ReadonlySet<number>): void {
    const mapa = this.mapa('', 'grama'), i = this.itens.find((q) => q.id === id)!;
    for (const p of passagens(i, mapa)) {
      const carro = deCarro.has(p.indice), fora = carro ? 6.2 : 1.75, meia = p.largura / 2 + (carro ? 0.6 : 0.35), dentro = i.tipo === 'edificio' ? 1.3 : 0;
      this.reservar(p.nx ? { x0: Math.min(p.x - p.nx * dentro, p.x + p.nx * fora), x1: Math.max(p.x - p.nx * dentro, p.x + p.nx * fora), z0: p.z - meia, z1: p.z + meia } : { z0: Math.min(p.z - p.nz * dentro, p.z + p.nz * fora), z1: Math.max(p.z - p.nz * dentro, p.z + p.nz * fora), x0: p.x - meia, x1: p.x + meia });
    }
  }

  /** Põe um móvel se ele couber sem bater em nada nem atrapalhar uma passagem. */
  movel(qual: string, x: number, z: number, giro: Giro = 0, folga = 0.06): boolean {
    const c = itemDoCatalogo(qual); if (!c || this.lotada) return false;
    const r = mover(girarRet(centrado(0, 0, c.largura, c.profundidade), giro), x, z);
    if (!cabeEm(r, this.terreno)) return false;
    if (!c.chao) {
      const s = c.solido ? mover(girarRet(centrado(0, 0, c.solido[0], c.solido[1]), giro), x, z) : null;
      if (s && this.reservas.some((q) => toca(q, s))) return false;
      const g = inflar(r, folga); if (this.cheios.some((q) => toca(q, g))) return false;
      this.cheios.push(r);
    }
    this.itens.push({ id: this.id(), tipo: 'movel', movel: qual, x: arredondar(x), z: arredondar(z), giro }); return true;
  }
  /** O mesmo, com a posição nas medidas de um edifício e o giro contado a partir do dele. */
  dentro(e: Edificio, qual: string, x: number, z: number, giro: Giro = 0, folga = 0.06): boolean {
    const [a, b] = girar(x, z, e.giro); return this.movel(qual, e.x + a, e.z + b, ((e.giro + giro) % 4) as Giro, folga);
  }
  mapa(nome: string, piso: PisoTerreno): Mapa {
    const usados = new Set(this.itens.map((i) => (i.tipo === 'modulo' ? i.modulo : ''))), t = this.terreno;
    return { nome, terreno: { largura: t.x1 - t.x0, profundidade: t.z1 - t.z0, piso }, itens: this.itens, modulos: this.modulos.filter((m) => usados.has(m.id)), trajetos: [] };
  }
}
const medidas = (r: Ret) => ({ x: arredondar(cx(r)), z: arredondar(cz(r)), largura: arredondar(r.x1 - r.x0), profundidade: arredondar(r.z1 - r.z0) });
function paredes(e: Edificio): Ret[] {
  const w = e.largura / 2, d = e.profundidade / 2, p = 0.2;
  return [{ x0: -w, x1: w, z0: -d, z1: -d + p }, { x0: -w, x1: w, z0: d - p, z1: d }, { x0: -w, x1: -w + p, z0: -d, z1: d }, { x0: w - p, x1: w, z0: -d, z1: d }].map((r) => mover(girarRet(r, e.giro), e.x, e.z));
}
