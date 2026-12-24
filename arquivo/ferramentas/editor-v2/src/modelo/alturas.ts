import { itemDoCatalogo } from './catalogo.ts';
import { acharModulo, contem, ehChao, paraFora, passagens, pegada } from './geometria.ts';
import { alturaDoTerreno } from './relevo.ts';
import type { Edificio, Forma, Instancia, Item, Ligacao, Mapa, Ponto, Ret } from './tipos.ts';

/** Construção onde se anda por dentro: um piso plano ou vários empilhados. */
export interface Plataforma { item: Edificio | Instancia; r: Ret; base: number; pe: number; /** Quantos pisos dá para pisar, contando o terraço. */ pisos: number }
const cm = (v: number) => { const r = Math.round(v * 100) / 100; return r === 0 ? 0 : r; };
const ALTURAS = new WeakMap<Mapa, Alturas>();
export const alturasDe = (m: Mapa): Alturas => { let a = ALTURAS.get(m); if (!a) ALTURAS.set(m, (a = new Alturas(m))); return a; };

export const andarDe = (i: Item): number => ('andar' in i && i.andar) || 0;
export const andaresDe = (e: Edificio): number => e.andares ?? 1;
export const ateDe = (l: Ligacao): number => l.ate ?? l.andar ?? 0;

/** Em que altura fica cada coisa. Sai do relevo, das cotas e dos pisos; nada disso é guardado nas peças. */
export class Alturas {
  readonly plataformas: readonly Plataforma[];
  /** Nada de relevo, cota nem segundo piso: tudo está no zero, como na V1. */
  readonly plano: boolean;
  private mapa: Mapa; private porId = new Map<string, Plataforma>();
  constructor(mapa: Mapa) {
    this.mapa = mapa; const lista: Plataforma[] = [];
    for (const i of mapa.itens) if (i.tipo === 'edificio' || (i.tipo === 'modulo' && !i.andar && (acharModulo(mapa, i.modulo)?.portas.length ?? 0) > 0)) {
      const p: Plataforma = { item: i, r: pegada(i, mapa), base: i.cota ?? this.assentar(i), pe: i.tipo === 'edificio' ? i.altura : 3, pisos: i.tipo === 'edificio' ? andaresDe(i) + (i.telhado === 'terraco' ? 1 : 0) : 1 }; lista.push(p); this.porId.set(i.id, p);
    }
    // Quem está dentro de outro vem primeiro: um módulo posto num galpão usa o próprio piso.
    const area = (p: Plataforma) => (p.r.x1 - p.r.x0) * (p.r.z1 - p.r.z0); this.plataformas = lista.sort((a, b) => area(a) - area(b));
    this.plano = !mapa.terreno.relevo && !mapa.itens.some((i) => i.tipo === 'ligacao') && lista.every((p) => p.base === 0 && p.pisos === 1);
  }
  /** Térreo na altura do terreno em frente à primeira entrada; sem entrada, na do meio. */
  private assentar(i: Edificio | Instancia): number {
    if (!this.mapa.terreno.relevo) return 0;
    const p = passagens(i, this.mapa).find((q) => !q.andar); return cm(p ? this.terreno(p.x + p.nx * 0.4, p.z + p.nz * 0.4) : this.terreno(i.x, i.z));
  }
  terreno(x: number, z: number): number { return alturaDoTerreno(this.mapa.terreno, x, z); }
  plataforma(id: string): Plataforma | undefined { return this.porId.get(id); }
  /** Construção com esse piso sob o ponto. */
  plataformaEm(x: number, z: number, andar = 0, folga = 0): Plataforma | null { for (const p of this.plataformas) if (andar < p.pisos && contem(p.r, x, z, folga)) return p; return null; }
  /** Altura do piso nesse andar, ou null se ali não há esse andar. No térreo, fora das construções, é o terreno. */
  superficie(x: number, z: number, andar = 0): number | null { const p = this.plataformaEm(x, z, andar); return p ? p.base + andar * p.pe : andar ? null : this.terreno(x, z); }
  /** Piso mais alto que existe no ponto, até o andar pedido. */
  ate(x: number, z: number, andar: number): { y: number; andar: number } { for (let k = andar; k > 0; k--) { const y = this.superficie(x, z, k); if (y !== null) return { y, andar: k }; } return { y: this.superficie(x, z, 0)!, andar: 0 }; }
  /** Onde a peça assenta. */
  de(i: Item): number {
    if (this.plano) return 0; const p = this.porId.get(i.id); if (p) return p.base;
    if (i.tipo === 'ligacao') return lanceDe(i, this.mapa).y0;
    if (i.tipo === 'modulo' && i.cota !== undefined) return i.cota;
    return this.superficie(i.x, i.z, andarDe(i)) ?? this.terreno(i.x, i.z);
  }
}

/** Uma ligação já medida: onde começa e acaba, e quanto sobe. */
export interface Lance { pe: Ponto; topo: Ponto; y0: number; y1: number; sobe: number; /** Metros em rampa, sem o patamar. */ corre: number; inclinacao: number; degraus: number; /** Altura do piso que o topo procurava; null se ali não há esse piso. */ alvo: number | null; achou: boolean }
const FOLGA = 0.3;
export function lanceDe(l: Ligacao, mapa: Mapa): Lance {
  const a = alturasDe(mapa), d = l.profundidade / 2, no = (z: number): Ponto => { const [x, w] = paraFora(l, 0, z); return { x, z: w }; }, em = (z: number, andar: number) => { const p = no(z); return a.superficie(p.x, p.z, andar); };
  const de = l.andar ?? 0, ate = ateDe(l), pe = no(d), topo = no(-d), meio = a.plataformaEm(l.x, l.z, ate);
  const y0 = em(d + FOLGA, de) ?? em(d - 0.1, de) ?? em(0, de) ?? a.terreno(pe.x, pe.z);
  let alvo = em(-d - FOLGA, ate) ?? em(-d + 0.1, ate);
  // Escada encostada na parede: vale o piso da construção ao lado do topo.
  if (alvo === null && ate) { const p = a.plataformaEm(topo.x, topo.z, ate, 1.2 + l.largura / 2); if (p) alvo = p.base + ate * p.pe; }
  if (l.forma === 'elevador' && meio && ate !== de) alvo = meio.base + ate * meio.pe;
  const y1 = l.altura !== undefined ? y0 + l.altura : alvo ?? y0, sobe = y1 - y0, corre = Math.max(0.1, l.profundidade - (l.patamar ?? 0));
  return { pe, topo, y0, y1, sobe, corre, inclinacao: Math.abs(sobe) / corre, degraus: Math.max(1, Math.round(Math.abs(sobe) / 0.18)), alvo, achou: alvo !== null && Math.abs(alvo - y1) < 0.2 };
}
/** Altura da escada ou rampa num ponto dela, z medido na própria peça. */
export function alturaNoLance(l: Ligacao, k: Lance, z: number): number { return k.y0 + k.sobe * Math.min(1, Math.max(0, (l.profundidade / 2 - z) / k.corre)); }
/** Pisos em que o elevador para. Dentro de um prédio, todos entre o pé e o topo; na rua, embaixo pela frente e em cima pelo fundo. */
export function paradas(l: Ligacao, mapa: Mapa): { andar: number; y: number; x: number; z: number }[] {
  const a = alturasDe(mapa), k = lanceDe(l, mapa), de = l.andar ?? 0, ate = ateDe(l), p = a.plataformaEm(l.x, l.z, 0), d = l.profundidade / 2 + 0.45, [fx, fz] = paraFora(l, 0, d), [tx, tz] = paraFora(l, 0, -d);
  if (p && ate > de) return Array.from({ length: ate - de + 1 }, (_, n) => ({ andar: de + n, y: p.base + (de + n) * p.pe, x: fx, z: fz }));
  return [{ andar: de, y: k.y0, x: fx, z: fz }, { andar: ate, y: k.y1, x: tx, z: tz }];
}
/** Vãos abertos na laje desse andar para passar escada, rampa ou elevador, no lugar deles no mapa. */
export const vaosDaLaje = (mapa: Mapa, r: Ret, andar: number): Ret[] => mapa.itens.filter((i) => i.tipo === 'ligacao' && andar > (i.andar ?? 0) && andar <= ateDe(i) && contem(r, i.x, i.z)).map((i) => pegada(i, mapa));

/** A peça aparece quando se olha esse andar? Some o que está acima dele e o que ficou debaixo de uma laje. Com so, some tudo que não é dele. */
export function aparece(i: Item, mapa: Mapa, andar: number, so = false): boolean {
  if (i.tipo === 'edificio') return !so || andar < andaresDe(i) + (i.telhado === 'terraco' ? 1 : 0);
  if (ehChao(i) && !andarDe(i)) return true; const de = andarDe(i), ate = i.tipo === 'ligacao' ? Math.max(de, ateDe(i)) : de;
  if (de > andar) return false; if (ate >= andar) return true; return !so && alturasDe(mapa).ate(i.x, i.z, andar).andar <= ate;
}
/** A peça continua no andar dela se ele existe no lugar novo; senão, desce até o piso que houver. */
export function reassentar(mapa: Mapa, ids: ReadonlySet<string>, antes: Mapa = mapa): Mapa {
  const a = alturasDe(mapa), era = new Map(antes.itens.map((i) => [i.id, andarDe(i)])); let mudou = false;
  const itens = mapa.itens.map((i) => { if (!ids.has(i.id) || (i.tipo !== 'movel' && i.tipo !== 'modulo') || ehChao(i)) return i; const n = a.ate(i.x, i.z, era.get(i.id) ?? 0).andar; if (n === andarDe(i)) return i; mudou = true; const { andar: _, ...resto } = i; return (n ? { ...resto, andar: n } : resto) as Item; });
  return mudou ? { ...mapa, itens } : mapa;
}

export const NOME_DO_ANDAR = (n: number): string => (n === 0 ? 'Térreo' : `${n}º andar`);
export const NOME_DA_FORMA: Record<Forma, string> = { escada: 'Escada', rampa: 'Rampa', elevador: 'Elevador' };
export const alturaDaPeca = (i: Item): number => (i.tipo === 'movel' ? itemDoCatalogo(i.movel)?.altura ?? 1 : i.tipo === 'edificio' ? i.altura * andaresDe(i) : 0.1);
