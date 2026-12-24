import { alturaNoLance, alturasDe, lanceDe, paradas, vaosDaLaje, type Alturas } from '../modelo/alturas.ts';
import { contem, paraDentro, passagens, pegada, retDoTerreno } from '../modelo/geometria.ts';
import { INCLINACAO, PEDESTRE } from '../modelo/limites.ts';
import { caixaDosPontos, dentroDaMancha, ehMancha, manchas } from '../modelo/manchas.ts';
import type { Ligacao, Mapa, Ret } from '../modelo/tipos.ts';
import { solidosDe, type Solido } from './solidos.ts';

export const CELULA = 0.25;
/** O que há no chão de cada célula. */
export const CHAO = { terreno: 0, calcada: 1, rua: 2, faixa: 3, dentro: 4 } as const;
/** Quanto o corpo sobe de uma célula para outra: andando normalmente e numa escada. */
const SOBE = 0.2, SOBE_NA_ESCADA = 0.36;
/** Espera mais viagem de um elevador, em segundos. */
export const ESPERA_DO_ELEVADOR = 8;

/**
 * O mapa em quadradinhos de 25 cm, uma camada por andar: onde cabe o corpo de um Bapinho, em que altura fica o chão e quais lugares se ligam.
 * A camada 0 é o térreo com o terreno. Uma célula é o número do quadradinho mais a camada vezes o tamanho dela. Mapa plano tem uma camada só.
 */
export class Malha {
  readonly nx: number; readonly nz: number; readonly n: number; readonly camadas: number;
  readonly limite: Ret;
  readonly solidos: readonly Solido[];
  readonly livre: Uint8Array; readonly chao: Uint8Array;
  /** Altura do chão de cada célula. null: tudo no zero. */
  readonly y: Float32Array | null;
  /** Células em cima de escada ou rampa. */
  private lance: Uint8Array;
  /** Passagens que não são andando: o elevador. */
  readonly saltos = new Map<number, number[]>();
  /** Andares em que a porta de cada elevador está tapada. */
  readonly tapados = new Map<string, number[]>();
  /** Número da região ligada de cada célula livre; 0 onde não cabe ninguém. */
  readonly regiao: Int32Array;
  /** Regiões de onde o público pode vir, e que chão serviu de referência. */
  readonly publicas = new Set<number>();
  readonly referencia: 'calcada' | 'rua' | 'borda';

  constructor(mapa: Mapa) {
    const l = (this.limite = retDoTerreno(mapa)), alt = alturasDe(mapa);
    this.nx = Math.max(1, Math.round((l.x1 - l.x0) / CELULA)); this.nz = Math.max(1, Math.round((l.z1 - l.z0) / CELULA));
    const n = (this.n = this.nx * this.nz); this.camadas = alt.plano ? 1 : Math.max(1, ...alt.plataformas.map((p) => p.pisos)); const tudo = n * this.camadas;
    this.livre = new Uint8Array(tudo).fill(1, 0, n); this.chao = new Uint8Array(tudo); this.regiao = new Int32Array(tudo); this.lance = new Uint8Array(alt.plano ? 0 : tudo); this.y = alt.plano ? null : new Float32Array(tudo);
    if (this.y) this.erguer(mapa, alt);
    this.solidos = mapa.itens.flatMap((i) => solidosDe(i, mapa));
    const r = PEDESTRE.raio - 1e-6;
    for (const s of this.solidos) this.varrer(s, r, (i, x, z) => {
      const dx = Math.max(s.x0 - x, 0, x - s.x1), dz = Math.max(s.z0 - z, 0, z - s.z1);
      if (dx * dx + dz * dz < r * r) for (let c = i; c < tudo; c += n) if (this.livre[c] && this.barra(s, c)) this.livre[c] = 0;
    });
    this.pintar(mapa);
    for (const i of mapa.itens) if (i.tipo === 'ligacao' && i.forma === 'elevador') this.ligarElevador(i, mapa);
    this.ligar();
    this.referencia = this.temChao(CHAO.calcada) ? 'calcada' : this.temChao(CHAO.rua) ? 'rua' : 'borda';
    const alvo = this.referencia === 'calcada' ? CHAO.calcada : CHAO.rua;
    for (let i = 0; i < n; i++) if (this.regiao[i] && (this.referencia === 'borda' ? this.naBorda(i) : this.chao[i] === alvo)) this.publicas.add(this.regiao[i]);
  }
  private temChao(t: number): boolean { return this.chao.some((c, i) => c === t && this.livre[i] === 1); }
  private naBorda(i: number): boolean { const x = i % this.nx, z = (i / this.nx) | 0; return x === 0 || z === 0 || x === this.nx - 1 || z === this.nz - 1; }

  /** Dá a altura de cada célula: terreno, pisos das construções, vãos nas lajes e, por cima, escadas e rampas. */
  private erguer(mapa: Mapa, alt: Alturas): void {
    const { nx, nz, n, livre, lance } = this, y = this.y!, relevo = mapa.terreno.relevo;
    if (relevo) {
      for (let i = 0; i < n; i++) y[i] = alt.terreno(...this.centro(i));
      for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) { const a = k ? i - 1 : i, b = k < nx - 1 ? i + 1 : i, c = j ? i - nx : i, d = j < nz - 1 ? i + nx : i, m = INCLINACAO.encosta * CELULA; if (((y[b] - y[a]) / (b - a || 1)) ** 2 + ((y[d] - y[c]) / ((d - c) / nx || 1)) ** 2 > m * m + 1e-6) livre[i] = 0; }
    }
    // Da maior para a menor: quem está dentro de outra fica com o próprio piso.
    for (let q = alt.plataformas.length - 1; q >= 0; q--) { const p = alt.plataformas[q]; for (let k = 0; k < p.pisos; k++) this.varrer(p.r, 0, (i) => { const c = i + k * n; y[c] = p.base + k * p.pe; livre[c] = 1; if (k) this.chao[c] = CHAO.dentro; }); }
    for (const p of alt.plataformas) for (let k = 1; k < p.pisos; k++) for (const v of vaosDaLaje(mapa, p.r, k)) this.varrer(v, 0, (i) => { livre[i + k * n] = 0; });
    for (const l of mapa.itens) if (l.tipo === 'ligacao' && l.forma !== 'elevador') {
      const k = lanceDe(l, mapa), camada = Math.min(this.camadas - 1, l.andar ?? 0) * n, serve = k.inclinacao <= SOBE_NA_ESCADA / CELULA - 0.2;
      this.varrer(pegada(l, mapa), 0, (i, x, z) => { const c = i + camada; y[c] = alturaNoLance(l, k, paraDentro(l, x, z)[1]); livre[c] = serve ? 1 : 0; lance[c] = 1; });
    }
  }
  private barra(s: Solido, c: number): boolean { const h = this.y ? this.y[c] : 0, sobe = this.y && this.lance[c] ? SOBE_NA_ESCADA : PEDESTRE.degrau; return s.y1 > h + sobe + 1e-6 && s.y0 < h + PEDESTRE.altura - 1e-6; }

  /** Terreno sem calçamento e íngreme, mas ainda possível de subir. */
  barranco(c: number): boolean {
    const { y, nx, n } = this; if (!y || c >= n || this.chao[c] !== CHAO.terreno || this.lance[c]) return false; const i = c % nx, a = i ? c - 1 : c, b = i < nx - 1 ? c + 1 : c, d = c >= nx ? c - nx : c, e = c < n - nx ? c + nx : c;
    return ((y[b] - y[a]) / (b - a || 1)) ** 2 + ((y[e] - y[d]) / ((e - d) / nx || 1)) ** 2 > (INCLINACAO.barranco * CELULA) ** 2;
  }
  private pintar(mapa: Mapa): void {
    const { chao } = this, poe = (tipo: number, r: Ret, serve: (x: number, z: number, c: number) => boolean = () => true) => this.varrer(r, 0, (c, x, z) => { if (serve(x, z, c)) chao[c] = tipo; });
    const pinta = (tipo: number, serve: (t: Mapa['itens'][number]) => boolean) => { for (const i of mapa.itens) if (serve(i)) poe(tipo, pegada(i, mapa)); };
    const aos = (classe: 'rua' | 'calcada' | 'faixa', quem: 'via' | 'cruzamento') => { for (const i of mapa.itens) if (i.tipo === quem && ehMancha(i)) for (const m of manchas(i)) if (m.classe === classe) poe(CHAO[classe], caixaDosPontos(m.poli), (x, z) => dentroDaMancha(m.poli, x, z)); };
    pinta(CHAO.rua, (i) => i.tipo === 'rua'); aos('rua', 'via'); pinta(CHAO.calcada, (i) => i.tipo === 'calcada'); aos('calcada', 'via'); aos('rua', 'cruzamento'); aos('calcada', 'cruzamento'); aos('faixa', 'cruzamento');
    for (const i of mapa.itens) if (i.tipo === 'movel' && i.movel === 'faixa' && !i.andar) poe(CHAO.faixa, pegada(i, mapa), (_x, _z, c) => chao[c] === CHAO.rua);
    if (this.y) for (let c = 0; c < this.n; c++) if (this.lance[c]) chao[c] = CHAO.terreno;
    pinta(CHAO.dentro, (i) => i.tipo === 'edificio' || (i.tipo === 'modulo' && !i.andar && passagens(i, mapa).length > 0));
  }
  /** Cada parada liga à célula livre mais perto da porta do elevador, se não houver parede entre as duas. */
  private ligarElevador(l: Ligacao, mapa: Mapa): void {
    const pontos: number[] = [], tapados: number[] = []; this.tapados.set(l.id, tapados);
    for (const p of paradas(l, mapa)) {
      const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz) || 1, tapado = [0.35, 0.2, 0.05, -0.1].some((u) => this.quemBarra(p.x - (dx / d) * u, p.z - (dz / d) * u, 0, l.id, p.y)); if (tapado) { tapados.push(p.andar); continue; }
      const c = this.livrePerto(p.x, p.z, 0.6, (q) => Math.abs(this.y![q] - p.y) < SOBE_NA_ESCADA, Math.min(p.andar, this.camadas - 1)); if (c >= 0) pontos.push(c); else tapados.push(p.andar);
    }
    for (const a of pontos) for (const b of pontos) if (a !== b) this.saltos.set(a, [...(this.saltos.get(a) ?? []), b]);
  }

  /** Passa pelos quadradinhos cujo centro está no retângulo, com folga. */
  varrer(r: Ret, folga: number, faz: (indice: number, x: number, z: number) => void): void {
    const l = this.limite, a = Math.max(0, Math.ceil((r.x0 - folga - l.x0) / CELULA - 0.5 - 1e-6)), b = Math.min(this.nx - 1, Math.floor((r.x1 + folga - l.x0) / CELULA - 0.5 + 1e-6));
    const c = Math.max(0, Math.ceil((r.z0 - folga - l.z0) / CELULA - 0.5 - 1e-6)), d = Math.min(this.nz - 1, Math.floor((r.z1 + folga - l.z0) / CELULA - 0.5 + 1e-6));
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) faz(z * this.nx + x, l.x0 + (x + 0.5) * CELULA, l.z0 + (z + 0.5) * CELULA);
  }
  /** Célula livre no quadradinho v a que se chega pisando a partir de c, em qualquer camada; -1 se não dá. */
  passo(c: number, v: number): number {
    const { y, livre, n } = this; if (!y) return livre[v] ? v : -1;
    const minha = c - (c % n), h = y[c], serve = (q: number) => livre[q] === 1 && Math.abs(y[q] - h) <= (this.lance[c] || this.lance[q] ? SOBE_NA_ESCADA : SOBE);
    if (serve(v + minha)) return v + minha; for (let q = v; q < livre.length; q += n) if (serve(q)) return q; return -1;
  }
  private ligar(): void {
    const { nx, n, livre, regiao, saltos } = this, fila = new Int32Array(livre.length);
    let k = 0;
    for (let s = 0; s < livre.length; s++) {
      if (!livre[s] || regiao[s]) continue;
      regiao[s] = ++k; fila[0] = s;
      for (let i = 0, f = 1; i < f; i++) {
        const c = fila[i], q = c % n, x = q % nx;
        for (const v of [x > 0 ? q - 1 : -1, x < nx - 1 ? q + 1 : -1, q - nx, q + nx]) if (v >= 0 && v < n) { const w = this.passo(c, v); if (w >= 0 && !regiao[w]) { regiao[w] = k; fila[f++] = w; } }
        if (saltos.size) for (const w of saltos.get(c) ?? []) if (!regiao[w]) { regiao[w] = k; fila[f++] = w; }
      }
    }
  }
  indice(x: number, z: number, andar = 0): number {
    const l = this.limite, a = Math.floor((x - l.x0) / CELULA), b = Math.floor((z - l.z0) / CELULA);
    return a < 0 || b < 0 || a >= this.nx || b >= this.nz || andar >= this.camadas ? -1 : b * this.nx + a + andar * this.n;
  }
  /** Célula cujo chão fica nessa altura, esteja livre ou não; -1 se ali só há vazio ou barranco. */
  naAltura(x: number, z: number, h: number): number {
    const i = this.indice(x, z), { y } = this; if (i < 0 || !y) return i;
    let melhor = -1, d = Infinity; for (let c = i, k = 0; k < this.camadas; c += this.n, k++) { if (k && this.chao[c] !== CHAO.dentro) continue; const q = Math.abs(y[c] - h); if (q < d && q <= (this.lance[c] ? SOBE_NA_ESCADA : SOBE)) { d = q; melhor = c; } } return melhor;
  }
  centro(c: number): [number, number] { const i = c % this.n; return [this.limite.x0 + ((i % this.nx) + 0.5) * CELULA, this.limite.z0 + (((i / this.nx) | 0) + 0.5) * CELULA]; }
  andarDe(c: number): number { return (c / this.n) | 0; }
  alturaDe(c: number): number { return this.y ? this.y[c] : 0; }

  /** Célula livre mais perto nesse andar, até uma distância. Serve quem clicou em cima de uma mesa ou rente à parede. */
  livrePerto(x: number, z: number, alcance: number, serve: (i: number) => boolean = () => true, andar = 0): number {
    let melhor = -1, d = alcance * alcance + 1e-9; if (andar >= this.camadas) return -1;
    this.varrer({ x0: x, x1: x, z0: z, z1: z }, alcance, (i, cx, cz) => { const q = (cx - x) ** 2 + (cz - z) ** 2, c = i + andar * this.n; if (q < d && this.livre[c] && serve(c)) { d = q; melhor = c; } });
    return melhor;
  }
  /** De quem é o obstáculo num ponto, contando o corpo do pedestre com os pés em y. */
  quemBarra(x: number, z: number, folga: number = PEDESTRE.raio, menos?: string, y = 0): string | null {
    return this.solidos.find((s) => s.dono !== menos && contem(s, x, z, folga) && s.y1 > y + PEDESTRE.degrau && s.y0 < y + PEDESTRE.altura)?.dono ?? null;
  }
}
