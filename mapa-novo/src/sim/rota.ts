import type { Bairro } from './bairro/tipos.ts';
import { Busca } from './busca.ts';
import { BAIRRO, LADEIRA } from './parametros.ts';
import type { Botijao } from './ambiente/botijoes.ts';
import type { Limite, Planta } from './planta.ts';
import type { Objeto } from './tipos.ts';
import { hyp } from './util.ts';

const C = 0.25; // lado da célula
const FOLGA = 0.24;
const GRANDE = 60000; // a partir de tantas células, a busca é a de mapa grande
const VIZ: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

function pesarChao(b: Bairro, lim: Limite, nx: number, n: number): Float32Array {
  const dentro = (a: Limite, x: number, z: number) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1;
  const ruas = b.ruas ?? [b.rua];
  return Float32Array.from({ length: n }, (_, i) => {
    const x = lim.x0 + ((i % nx) + 0.5) * C, z = lim.z0 + (Math.floor(i / nx) + 0.5) * C;
    return ruas.some((r) => dentro(r, x, z)) && !b.faixas.some((f) => dentro(f, x, z)) ? BAIRRO.pesoDaRua : 1;
  });
}

/** Malha de caminhos. Mesas bloqueiam, cadeiras custam mais caro. */
export class Grade {
  private lim: Limite;
  private nx: number;
  private nz: number;
  private fixo: Uint8Array;
  /** O custo de um mapa sem nada solto, de onde cada atualização parte. */
  private vago: Float32Array;
  /** Peso do chão para quem não tem pressa: asfalto fora da faixa custa mais. null se o chão é todo igual. */
  private chao: Float32Array | null = null;
  /** Onde roda não passa. */
  private degrau: Uint8Array | null = null;
  private custo: Float32Array; // 0 = bloqueado
  private g: Float32Array;
  private de: Int32Array;
  private marca: Int32Array;
  private fechado: Int32Array;
  private vez = 0;
  private longa: Busca | null = null;
  private fila: number[] = [];
  private pri: number[] = [];

  constructor(planta: Planta) {
    const lim = (this.lim = planta.limite);
    const nx = (this.nx = Math.ceil((lim.x1 - lim.x0) / C)), nz = (this.nz = Math.ceil((lim.z1 - lim.z0) / C)), N = nx * nz;
    this.fixo = new Uint8Array(N); this.custo = new Float32Array(N); this.g = new Float32Array(N);
    this.de = new Int32Array(N); this.marca = new Int32Array(N); this.fechado = new Int32Array(N);
    for (const r of planta.fixos) for (let k = Math.max(0, Math.floor((r.z0 - FOLGA - lim.z0) / C) - 1); k <= Math.min(nz - 1, Math.floor((r.z1 + FOLGA - lim.z0) / C) + 1); k++)
      for (let i = Math.max(0, Math.floor((r.x0 - FOLGA - lim.x0) / C) - 1); i <= Math.min(nx - 1, Math.floor((r.x1 + FOLGA - lim.x0) / C) + 1); i++) {
        const x = lim.x0 + (i + 0.5) * C, z = lim.z0 + (k + 0.5) * C;
        if (x > r.x0 - FOLGA && x < r.x1 + FOLGA && z > r.z0 - FOLGA && z < r.z1 + FOLGA) this.fixo[k * nx + i] = 1;
      }
    this.vago = Float32Array.from(this.fixo, (f) => (f ? 0 : 1));
    if (planta.bairro) this.chao = pesarChao(planta.bairro, lim, nx, N);
    if (planta.bairro && N > GRANDE) this.longa = new Busca(nx, nz);
    const { relevo } = planta;
    if (relevo) this.degrau = Uint8Array.from({ length: N }, (_, i) => { const s = relevo.inclinacao(lim.x0 + ((i % nx) + 0.5) * C, lim.z0 + (Math.floor(i / nx) + 0.5) * C); return hyp(s.x, s.z) >= LADEIRA.ingreme ? 1 : 0; });
  }

  /** Fecha as células em volta de um retângulo. */
  private fechar(r: Limite): void {
    const { lim, nx, nz } = this, F = FOLGA + 0.02;
    for (let k = Math.max(0, Math.floor((r.z0 - F - lim.z0) / C)); k <= Math.min(nz - 1, Math.floor((r.z1 + F - lim.z0) / C)); k++)
      for (let i = Math.max(0, Math.floor((r.x0 - F - lim.x0) / C)); i <= Math.min(nx - 1, Math.floor((r.x1 + F - lim.x0) / C)); i++) this.custo[k * nx + i] = 0;
  }

  atualizar(objetos: Objeto[], vidros: readonly Limite[] = [], botijoes: readonly Botijao[] = [], outros: readonly Limite[] = []): void {
    const { lim, nx, nz } = this;
    this.custo.set(this.vago);
    for (const v of vidros) this.fechar(v);
    for (const v of outros) this.fechar(v);
    for (const b of botijoes) if (b.estado !== 'explodiu') this.fechar({ x0: b.x - 0.15, x1: b.x + 0.15, z0: b.z - 0.15, z1: b.z + 0.15 });
    for (const o of objetos) {
      if (o.estado === 'mao' || o.estado === 'voando' || o.estado === 'quebrada' || o.tipo === 'garrafa') continue;
      // No quarteirão, entre duas pessoas sentadas de costas só passa quem tem espaço para o corpo.
      const r = o.raio + (o.tipo === 'mesa' ? 0.2 : this.chao && o.ocupante >= 0 ? BAIRRO.folgaDeSentado : 0.18);
      const i0 = Math.max(0, Math.floor((o.x - r - lim.x0) / C)), i1 = Math.min(nx - 1, Math.floor((o.x + r - lim.x0) / C));
      const k0 = Math.max(0, Math.floor((o.z - r - lim.z0) / C)), k1 = Math.min(nz - 1, Math.floor((o.z + r - lim.z0) / C));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
        const dx = lim.x0 + (i + 0.5) * C - o.x, dz = lim.z0 + (k + 0.5) * C - o.z;
        if (dx * dx + dz * dz > r * r) continue;
        const c = k * nx + i;
        if (o.tipo === 'mesa') this.custo[c] = 0;
        else if (this.custo[c] > 0) this.custo[c] += o.ocupante >= 0 ? (this.chao ? BAIRRO.pesoDeSentado : 14) : 4;
      }
    }
  }

  /** O custo é refeito a cada 20 passos, então uma foto da rodada precisa levar o que estava valendo. São sempre inteiros pequenos. */
  guardar(): Uint16Array { return Uint16Array.from(this.custo); }
  repor(c: Uint16Array): void { this.custo.set(c); }

  private celula(x: number, z: number): number {
    const { lim, nx, nz } = this;
    const i = Math.min(nx - 1, Math.max(0, Math.floor((x - lim.x0) / C)));
    const k = Math.min(nz - 1, Math.max(0, Math.floor((z - lim.z0) / C)));
    return k * nx + i;
  }

  livre(x: number, z: number): boolean { return this.custo[this.celula(x, z)] > 0; }

  private livrePerto(c: number): number {
    const { nx, nz } = this;
    if (this.custo[c] > 0) return c;
    const ci = c % nx, ck = Math.floor(c / nx);
    for (let r = 1; r < 9; r++) {
      let melhor = -1, md = 1e9;
      for (let dk = -r; dk <= r; dk++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dk)) !== r) continue;
        const i = ci + di, k = ck + dk;
        if (i < 0 || k < 0 || i >= nx || k >= nz) continue;
        const n = k * nx + i, d = di * di + dk * dk;
        if (this.custo[n] > 0 && d < md) { md = d; melhor = n; }
      }
      if (melhor >= 0) return melhor;
    }
    return -1;
  }

  /** Verdadeiro se dá para andar em linha reta sem mesa, parede ou cadeira no caminho. */
  visada(x0: number, z0: number, x1: number, z1: number, pressa = true, rodas = false): boolean {
    const chao = pressa ? null : this.chao, mesmo = chao ? chao[this.celula(x0, z0)] : 1;
    const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / (C * 0.5));
    for (let i = 0; i <= n; i++) {
      const k = this.celula(x0 + ((x1 - x0) * i) / n || x0, z0 + ((z1 - z0) * i) / n || z0), c = this.custo[k];
      if (c <= 0 || c > 1 || (rodas && this.degrau?.[k]) || (chao && chao[k] !== mesmo)) return false;
    }
    return true;
  }

  /** O caminho já calculado continua aberto daqui até o fim? Cadeira no meio não atrapalha, mesa sim. */
  serve(x: number, z: number, rota: readonly number[], i: number): boolean {
    for (; i < rota.length; i += 2) { if (!this.aberto(x, z, rota[i], rota[i + 1])) return false; x = rota[i]; z = rota[i + 1]; }
    return true;
  }
  private aberto(x0: number, z0: number, x1: number, z1: number): boolean {
    const n = Math.ceil(hyp(x1 - x0, z1 - z0) / (C * 0.8)) || 1;
    for (let i = 1; i <= n; i++) if (this.custo[this.celula(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)] <= 0) return false;
    return true;
  }

  private poe(c: number, p: number): void {
    const f = this.fila, q = this.pri;
    let i = f.length; f.push(c); q.push(p);
    while (i > 0) {
      const pai = (i - 1) >> 1;
      if (q[pai] <= p) break;
      f[i] = f[pai]; q[i] = q[pai]; i = pai;
    }
    f[i] = c; q[i] = p;
  }
  private tira(): number {
    const f = this.fila, q = this.pri, topo = f[0], c = f.pop()!, p = q.pop()!;
    if (f.length) {
      let i = 0;
      for (;;) {
        let m = 2 * i + 1;
        if (m >= f.length) break;
        if (m + 1 < f.length && q[m + 1] < q[m]) m++;
        if (q[m] >= p) break;
        f[i] = f[m]; q[i] = q[m]; i = m;
      }
      f[i] = c; q[i] = p;
    }
    return topo;
  }

  /** A* com suavização. Devolve pontos [x, z, x, z...] sem incluir a origem. */
  caminho(x0: number, z0: number, x1: number, z1: number, pressa = true, rodas = false): number[] {
    const { nx, nz } = this, chao = pressa ? null : this.chao;
    const a = this.livrePerto(this.celula(x0, z0)), b = this.livrePerto(this.celula(x1, z1));
    if (a < 0 || b < 0) return [];
    if (a === b) return [];
    if (this.longa) return this.alisar(this.longa.procurar(this.custo, chao, rodas ? this.degrau : null, a, b), pressa, rodas);
    this.vez++; this.fila.length = 0; this.pri.length = 0;
    const bi = b % nx, bk = Math.floor(b / nx);
    this.g[a] = 0; this.de[a] = -1; this.marca[a] = this.vez; this.poe(a, 0);
    let achou = false;
    while (this.fila.length) {
      const c = this.tira();
      if (c === b) { achou = true; break; }
      if (this.fechado[c] === this.vez) continue;
      this.fechado[c] = this.vez;
      const ci = c % nx, ck = Math.floor(c / nx);
      for (const [di, dk, w] of VIZ) {
        const i = ci + di, k = ck + dk;
        if (i < 0 || k < 0 || i >= nx || k >= nz) continue;
        const n = k * nx + i, custo = this.custo[n];
        if (custo <= 0 || this.fechado[n] === this.vez || (rodas && this.degrau?.[n])) continue;
        if (di && dk && (this.custo[ck * nx + i] <= 0 || this.custo[k * nx + ci] <= 0)) continue;
        const g = this.g[c] + w * (chao ? custo * chao[n] : custo);
        if (this.marca[n] !== this.vez || g < this.g[n]) {
          this.marca[n] = this.vez; this.g[n] = g; this.de[n] = c;
          this.poe(n, g + hyp(i - bi, k - bk));
        }
      }
    }
    if (!achou) return [];
    const cel: number[] = [];
    for (let c = b; c >= 0; c = this.de[c]) cel.push(c);
    return this.alisar(cel.reverse(), pressa, rodas);
  }
  /** Troca a escadinha de células por retas. */
  private alisar(cel: number[], pressa: boolean, rodas: boolean): number[] {
    const { lim, nx } = this;
    const px = (c: number) => lim.x0 + ((c % nx) + 0.5) * C, pz = (c: number) => lim.z0 + (Math.floor(c / nx) + 0.5) * C;
    const saida: number[] = [];
    let i = 0;
    while (i < cel.length - 1) {
      let j = Math.min(cel.length - 1, i + 24);
      while (j > i + 1 && !this.visada(px(cel[i]), pz(cel[i]), px(cel[j]), pz(cel[j]), pressa, rodas)) j--;
      saida.push(px(cel[j]), pz(cel[j]));
      i = j;
    }
    return saida;
  }
}
