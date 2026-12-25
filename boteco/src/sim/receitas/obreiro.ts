import type { Limite, Mesa, Solto } from '../planta.ts';
import type { Rng } from '../rng.ts';
import type { Gesto } from '../tipos.ts';
import { dist, lim, type Ponto } from '../util.ts';
import type { Cores, DoBar, Lado, Obra, Parar, Peca, Pedido, Tapete, Vao } from './tipos.ts';

/**
 * Ajudante das receitas. Elas trabalham num quadro próprio: u corre ao longo da parede nobre (a do balcão, do altar, da tela) e v se afasta dela.
 * A parede nobre fica ao fundo ou à esquerda, que são os lados que a câmera vê de frente; por isso móvel alto nunca tapa o resto do lugar.
 * Lados do quadro: N nobre, L longe dela, E e D as pontas.
 */
export type Face = 'N' | 'L' | 'E' | 'D';
type Nobre = 'norte' | 'oeste';
export const PAREDE = 0.3;
/** Para onde se olha, no quadro. */
export const PARA_NOBRE = Math.PI, DE_COSTAS = 0, PARA_D = Math.PI / 2, PARA_E = -Math.PI / 2;
const VIRA: Record<Face, number> = { N: 0, E: 1, L: 2, D: 3 };
const FACE: Record<Nobre, Record<Lado, Face>> = {
  norte: { norte: 'N', sul: 'L', oeste: 'E', leste: 'D' }, oeste: { oeste: 'N', leste: 'L', sul: 'E', norte: 'D' },
};
const LADOS: readonly Lado[] = ['norte', 'sul', 'leste', 'oeste'];
/** Chão livre atrás de cada porta e o trecho junto à parede nobre que as portas laterais evitam. */
const ENTRADA = 1.3, COZINHA = 3.5;

const cruza = (a: Limite, b: Limite, f = 0) => a.x0 < b.x1 + f && a.x1 > b.x0 - f && a.z0 < b.z1 + f && a.z1 > b.z0 - f;
const ateRet = (r: Limite, x: number, z: number) => dist({ x, z }, { x: lim(x, r.x0, r.x1), z: lim(z, r.z0, r.z1) });
/** Retângulo no quadro: x é u e z é v. */
export const ret = (u0: number, u1: number, v0: number, v1: number): Limite => ({ x0: u0, x1: u1, z0: v0, z1: v1 });

export class Obreiro {
  readonly pedido: Pedido; readonly r: Rng; readonly nobre: Nobre;
  /** Comprimento da parede nobre e distância dela até a parede em frente, por dentro. */
  readonly C: number; readonly F: number; readonly rua: Face;
  /** Trecho da parede nobre sem porta. */
  util: [number, number];
  pecas: Peca[] = []; tapetes: Tapete[] = []; mesas: Mesa[] = []; garrafas: Ponto[] = []; soltos: Solto[] = []; botijoes: Ponto[] = [];
  paradas: Parar[] = []; postos: (Ponto & { dir: number })[] = [];
  /** Chão que precisa continuar livre. */
  reservas: Limite[] = [];
  private vaos: { face: Face; de: number; ate: number; vidro: boolean }[] = [];

  constructor(pedido: Pedido, r: Rng, nobres: readonly Nobre[] = ['norte', 'oeste']) {
    this.pedido = pedido; this.r = r;
    const pode = nobres.filter((n) => n !== pedido.rua && (n === 'oeste' || pedido.rua !== 'norte'));
    this.nobre = pode.length > 1 ? (r.chance(0.68) ? 'norte' : 'oeste') : pode[0] ?? 'oeste';
    const w = pedido.larg - 2 * PAREDE, d = pedido.prof - 2 * PAREDE;
    this.C = this.nobre === 'norte' ? w : d; this.F = this.nobre === 'norte' ? d : w; this.rua = this.face(pedido.rua); this.util = [0, this.C];
  }
  private face(l: Lado): Face { return FACE[this.nobre][l]; }
  private lado(f: Face): Lado { return LADOS.find((l) => this.face(l) === f)!; }
  comp(f: Face): number { return f === 'N' || f === 'L' ? this.C : this.F; }
  /** Móvel alto só chega ao teto encostado em parede inteira; senão para na altura do peito. */
  teto(f: Face, h: number): number { return this.pedido.altas?.includes(this.lado(f)) ? h : Math.min(h, 1.5); }

  // ---------------------------------------------------------------- portas e vidros

  /** Abre a rua, as saídas pedidas e as janelas. centro põe a primeira porta no meio da fachada. */
  abrir(
    { portas = 1, largura = [2.3, 3], centro = false, vidro = true, cozinha = COZINHA }: {
      portas?: number; largura?: readonly [number, number]; centro?: boolean; vidro?: boolean; cozinha?: number
    } = {}
  ): void {
    const { r } = this, [a, b] = this.trecho(this.rua, cozinha), passo = (b - a) / portas;
    for (let i = 0; i < portas; i++) {
      const w = Math.min(r.entre(largura[0], largura[1]), passo - 0.5), folga = (passo - w) / 2 - 0.1;
      this.porta(this.rua, centro && portas === 1 ? (a + b) / 2 : a + (i + 0.5) * passo + r.entre(-folga, folga), w);
    }
    for (const l of this.pedido.saidas ?? []) {
      const f = this.face(l), w = r.entre(2, 2.4); if (f === this.rua) continue;
      if (f === 'N') {
        const noFim = r.chance(0.5); this.porta('N', noFim ? this.C - w / 2 - 0.35 : w / 2 + 0.35, w);
        this.util = noFim ? [0, this.C - w - 0.8] : [w + 0.8, this.C];
      } else {
        const [de, ate] = this.trecho(f, cozinha); this.porta(f, r.entre(de + w / 2, Math.max(de + w / 2, ate - w / 2)), w);
      }
    }
    if (vidro) this.vidrar(this.rua); for (const l of this.pedido.janelas ?? []) this.vidrar(this.face(l));
  }
  private trecho(f: Face, cozinha: number): [number, number] {
    const c = this.comp(f); return [f === 'E' || f === 'D' ? Math.min(cozinha, Math.max(0.35, c - 3.2)) : 0.35, c - 0.35];
  }
  porta(face: Face, meio: number, w: number): void {
    const c = this.comp(face), de = lim(meio - w / 2, 0.25, c - w - 0.25), v = { face, de, ate: de + w, vidro: false };
    if (this.vaos.some((o) => o.face === face && o.de < v.ate + 0.5 && o.ate > v.de - 0.5)) return;
    this.vaos.push(v); this.reservas.push(this.junto(face, v.de - 0.1, v.ate + 0.1, -1, ENTRADA));
  }
  private vidrar(face: Face): void {
    const c = this.comp(face), portas = this.vaos.filter((v) => v.face === face).sort((a, b) => a.de - b.de); let de = 0.4;
    for (const p of [...portas, { de: c - 0.1, ate: c }]) {
      const w = p.de - 0.3 - de, n = Math.ceil(w / 3.3);
      if (w >= 1.3) for (let i = 0; i < n; i++) {
        const l = w / n; this.vaos.push({ face, de: de + i * l + (i ? 0.15 : 0), ate: de + (i + 1) * l - (i < n - 1 ? 0.15 : 0), vidro: true });
      }
      de = p.ate + 0.3;
    }
  }
  /** Meio de cada porta de uma parede, ao longo dela. */
  portasDe(f: Face): number[] { return this.vaos.filter((v) => v.face === f && !v.vidro).map((v) => (v.de + v.ate) / 2); }

  // ---------------------------------------------------------------- móveis

  /** Retângulo encostado numa parede: s ao longo dela, t para dentro. */
  junto(f: Face, s0: number, s1: number, t0: number, t1: number): Limite {
    return f === 'N' ? ret(s0, s1, t0, t1) : f === 'L' ? ret(s0, s1, this.F - t1, this.F - t0) : f === 'E' ? ret(t0, t1, s0, s1)
      : ret(this.C - t1, this.C - t0, s0, s1);
  }
  cabe(r: Limite, folga = 0): boolean {
    return r.x0 > -0.01 && r.x1 < this.C + 0.01 && r.z0 > -0.01 && r.z1 < this.F + 0.01 && !this.reservas.some((q) => cruza(r, q))
      && !this.pecas.some((q) => cruza(r, q, folga - 0.01)) && this.mesas.every((m) => ateRet(r, m.x, m.z) > 1.15);
  }
  /** Põe sem perguntar. Quem errar a conta cai na conferência, e a receita tenta outra variação. */
  por(nome: string, r: Limite, h: number, vira = 0): Peca { const p = { nome, h, vira, k: this.r.int(1000), ...r }; this.pecas.push(p); return p; }
  tapete(nome: string, r: Limite, vira = 0): void { this.tapetes.push({ nome, vira, k: this.r.int(1000), ...r }); }
  /** Procura lugar numa das paredes, sem tapar porta nem, se for alto, janela. */
  encostar(nome: string, w: number, d: number, h: number, faces: readonly Face[], { frente = 0.85, de = 0, ate = 1, folga = 0.1 } = {}): Peca | null {
    for (let i = 0; i < 24; i++) {
      const f = this.r.um(faces), c = this.comp(f), s = this.r.entre(c * de + 0.02, c * ate - w - 0.02), alto = this.teto(f, h); if (s < 0) continue;
      const r = this.junto(f, s, s + w, 0, d);
      if (
        this.vaos.some((v) => v.face === f && (!v.vidro || alto > 1) && s < v.ate + 0.1 && s + w > v.de - 0.1) || !this.cabe(r, folga)
          || !this.cabe(this.junto(f, s, s + w, 0, d + frente))
      ) continue;
      return this.por(nome, r, alto, VIRA[f]);
    }
    return null;
  }
  /** Móvel solto no meio do salão, com corredor em volta. */
  ilha(nome: string, w: number, d: number, h: number, onde: Limite, folga = 1.05, vira?: number): Peca | null {
    for (let i = 0; i < 24; i++) {
      const q = vira ?? this.r.int(2), [a, b] = q % 2 ? [d, w] : [w, d]; if (onde.x1 - onde.x0 < a || onde.z1 - onde.z0 < b) continue;
      const u = this.r.entre(onde.x0, onde.x1 - a), v = this.r.entre(onde.z0, onde.z1 - b), r = ret(u, u + a, v, v + b);
      if (this.cabe(r, folga) && this.cabe(ret(u - folga * 0.8, u + a + folga * 0.8, v - folga * 0.8, v + b + folga * 0.8))) return this.por(nome, r, h, q);
    }
    return null;
  }
  /** Mesas no espaço que sobrou, alinhadas com um pouco de desleixo. */
  porMesas(onde: Limite, quantas: number, lugares: readonly number[] = [2, 3, 3, 4], passo = 2.5): number {
    const { r } = this, du = r.entre(0, 0.6), dv = r.entre(0, 0.6), l: Ponto[] = []; let n = 0;
    for (let v = Math.max(onde.z0, 0) + 1.15 + dv; v < Math.min(onde.z1, this.F) - 1.1; v += passo)
      for (let u = Math.max(onde.x0, 0) + 1.15 + du; u < Math.min(onde.x1, this.C) - 1.1; u += passo)
        l.push({ x: u + r.entre(-0.15, 0.15), z: v + r.entre(-0.15, 0.15) });
    for (const p of r.embaralhar(l)) {
      if (n >= quantas) break;
      if (
        this.pecas.some((q) => ateRet(q, p.x, p.z) < 1.4) || this.reservas.some((q) => ateRet(q, p.x, p.z) < 0.95) || this.mesas.some((m) => dist(m, p) < 2.35)
      ) continue;
      this.mesas.push({ ...p, lugares: r.um(lugares), garrafas: 1 + r.int(2) }); n++;
    }
    return n;
  }
  parada(u: number, v: number, dir: number, gestos: readonly Gesto[]): void { this.paradas.push({ x: u, z: v, dir, gestos }); }
  posto(u: number, v: number, dir: number): void { this.postos.push({ x: u, z: v, dir }); }

  // ---------------------------------------------------------------- do quadro para o lote

  entregar(nome: string, placa: string, estilo: string, cores: Cores, equipe: number, tentativa: number, bar?: DoBar): Obra {
    const { larg, prof } = this.pedido, X = -larg / 2 + PAREDE, noFundo = this.nobre === 'norte', Z = noFundo ? -prof / 2 + PAREDE : prof / 2 - PAREDE,
      giro = noFundo ? 0 : 1;
    const ponto = <T extends Ponto>(p: T): T => (noFundo ? { ...p, x: X + p.x, z: Z + p.z } : { ...p, x: X + p.z, z: Z - p.x }),
      olha = <T extends Ponto & { dir: number }>(p: T): T => ({ ...ponto(p), dir: p.dir + giro * PARA_D });
    const area = <T extends Limite & { vira: number }>(r: T): T => {
      const a = ponto({ x: r.x0, z: r.z0 }), b = ponto({ x: r.x1, z: r.z1 });
      return { ...r, x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), vira: (r.vira + giro) % 4 };
    };
    const vao = (v: (typeof this.vaos)[number]): Vao => {
      const lado = this.lado(v.face), emX = lado === 'norte' || lado === 'sul', o = emX ? X : noFundo ? Z : -Z;
      return { lado, vidro: v.vidro, ...(emX || noFundo ? { de: o + v.de, ate: o + v.ate } : { de: -o - v.ate, ate: -o - v.de }) };
    };
    return {
      pedido: this.pedido, tentativa, nome, placa, estilo, cores, equipe, vaos: this.vaos.map(vao), pecas: this.pecas.map(area),
      tapetes: this.tapetes.map(area), mesas: this.mesas.map(ponto), garrafas: this.garrafas.map(ponto), soltos: this.soltos.map(ponto),
      botijoes: this.botijoes.map(ponto), paradas: this.paradas.map(olha), postos: this.postos.map(olha),
      ...(bar && { bar: {
        balcao: bar.balcao.map(ponto), dono: bar.dono.map(ponto), sinuca: bar.sinuca.map(ponto), refugios: bar.refugios.map(ponto),
        mesaSinuca: ponto(bar.mesaSinuca), voltas: bar.voltas.map(olha)
      } })
    };
  }
}
