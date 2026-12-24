import { contem, passagens, pegada, retDoTerreno } from '../modelo/geometria.ts';
import { PEDESTRE } from '../modelo/limites.ts';
import type { Mapa, Ret } from '../modelo/tipos.ts';
import { solidosDe, type Solido } from './solidos.ts';

export const CELULA = 0.25;
/** O que há no chão de cada célula. */
export const CHAO = { terreno: 0, calcada: 1, rua: 2, faixa: 3, dentro: 4 } as const;

/** O terreno em quadradinhos de 25 cm: onde cabe o corpo de um Bapinho, o que há no chão e quais lugares se ligam. */
export class Malha {
  readonly nx: number; readonly nz: number;
  readonly limite: Ret;
  readonly solidos: readonly Solido[];
  readonly livre: Uint8Array; readonly chao: Uint8Array;
  /** Número da região ligada de cada célula livre; 0 onde não cabe ninguém. */
  readonly regiao: Int32Array;
  /** Regiões de onde o público pode vir, e que chão serviu de referência. */
  readonly publicas = new Set<number>();
  readonly referencia: 'calcada' | 'rua' | 'borda';

  constructor(mapa: Mapa) {
    const l = (this.limite = retDoTerreno(mapa));
    this.nx = Math.max(1, Math.round((l.x1 - l.x0) / CELULA)); this.nz = Math.max(1, Math.round((l.z1 - l.z0) / CELULA));
    const n = this.nx * this.nz;
    this.livre = new Uint8Array(n).fill(1); this.chao = new Uint8Array(n); this.regiao = new Int32Array(n);
    this.solidos = mapa.itens.flatMap((i) => solidosDe(i, mapa));
    const r = PEDESTRE.raio - 1e-6;
    for (const s of this.solidos) this.varrer(s, r, (i, x, z) => {
      const dx = Math.max(s.x0 - x, 0, x - s.x1), dz = Math.max(s.z0 - z, 0, z - s.z1);
      if (dx * dx + dz * dz < r * r) this.livre[i] = 0;
    });
    const pinta = (tipo: number, serve: (t: Mapa['itens'][number]) => boolean) => { for (const i of mapa.itens) if (serve(i)) this.varrer(pegada(i, mapa), 0, (c) => { this.chao[c] = tipo; }); };
    pinta(CHAO.rua, (i) => i.tipo === 'rua'); pinta(CHAO.calcada, (i) => i.tipo === 'calcada');
    for (const i of mapa.itens) if (i.tipo === 'movel' && i.movel === 'faixa') this.varrer(pegada(i, mapa), 0, (c) => { if (this.chao[c] === CHAO.rua) this.chao[c] = CHAO.faixa; });
    pinta(CHAO.dentro, (i) => i.tipo === 'edificio' || (i.tipo === 'modulo' && passagens(i, mapa).length > 0));
    this.ligar();
    this.referencia = this.temChao(CHAO.calcada) ? 'calcada' : this.temChao(CHAO.rua) ? 'rua' : 'borda';
    const alvo = this.referencia === 'calcada' ? CHAO.calcada : CHAO.rua;
    for (let i = 0; i < n; i++) if (this.regiao[i] && (this.referencia === 'borda' ? this.naBorda(i) : this.chao[i] === alvo)) this.publicas.add(this.regiao[i]);
  }
  private temChao(t: number): boolean { return this.chao.some((c, i) => c === t && this.livre[i] === 1); }
  private naBorda(i: number): boolean { const x = i % this.nx, z = (i / this.nx) | 0; return x === 0 || z === 0 || x === this.nx - 1 || z === this.nz - 1; }

  /** Passa pelas células cujo centro está no retângulo, com folga. */
  varrer(r: Ret, folga: number, faz: (indice: number, x: number, z: number) => void): void {
    const l = this.limite, a = Math.max(0, Math.ceil((r.x0 - folga - l.x0) / CELULA - 0.5 - 1e-6)), b = Math.min(this.nx - 1, Math.floor((r.x1 + folga - l.x0) / CELULA - 0.5 + 1e-6));
    const c = Math.max(0, Math.ceil((r.z0 - folga - l.z0) / CELULA - 0.5 - 1e-6)), d = Math.min(this.nz - 1, Math.floor((r.z1 + folga - l.z0) / CELULA - 0.5 + 1e-6));
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) faz(z * this.nx + x, l.x0 + (x + 0.5) * CELULA, l.z0 + (z + 0.5) * CELULA);
  }
  private ligar(): void {
    const { nx, nz, livre, regiao } = this, fila = new Int32Array(nx * nz);
    let n = 0;
    for (let s = 0; s < livre.length; s++) {
      if (!livre[s] || regiao[s]) continue;
      regiao[s] = ++n; fila[0] = s;
      for (let i = 0, f = 1; i < f; i++) {
        const c = fila[i], x = c % nx;
        for (const v of [x > 0 ? c - 1 : -1, x < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (v >= 0 && v < livre.length && livre[v] && !regiao[v]) { regiao[v] = n; fila[f++] = v; }
      }
    }
  }
  indice(x: number, z: number): number {
    const l = this.limite, a = Math.floor((x - l.x0) / CELULA), b = Math.floor((z - l.z0) / CELULA);
    return a < 0 || b < 0 || a >= this.nx || b >= this.nz ? -1 : b * this.nx + a;
  }
  centro(i: number): [number, number] { return [this.limite.x0 + ((i % this.nx) + 0.5) * CELULA, this.limite.z0 + (((i / this.nx) | 0) + 0.5) * CELULA]; }

  /** Célula livre mais perto, até uma distância. Serve quem clicou em cima de uma mesa ou rente à parede. */
  livrePerto(x: number, z: number, alcance: number, serve: (i: number) => boolean = () => true): number {
    let melhor = -1, d = alcance * alcance + 1e-9;
    this.varrer({ x0: x, x1: x, z0: z, z1: z }, alcance, (i, cx, cz) => { const q = (cx - x) ** 2 + (cz - z) ** 2; if (q < d && this.livre[i] && serve(i)) { d = q; melhor = i; } });
    return melhor;
  }
  /** De quem é o obstáculo num ponto, contando o corpo do pedestre. */
  quemBarra(x: number, z: number, folga: number = PEDESTRE.raio, menos?: string): string | null {
    return this.solidos.find((s) => s.dono !== menos && contem(s, x, z, folga))?.dono ?? null;
  }
}
