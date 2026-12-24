/**
 * Procura de caminho para mapa grande, onde uma travessia passa de cem metros. Aposta mais na direção do destino do que a busca exata:
 * o caminho pode sair um pouco mais comprido, e olha dezenas de vezes menos chão. Os mapas pequenos continuam na busca exata, em rota.ts.
 */
const PESO = 1.7, RETO = 1, TORTO = 1.414;
/** Depois de tantas células, vale conferir se o destino está cercado. */
const CONFERIR = 2500, CERCADO = 1600;

export class Busca {
  private nx: number; private nz: number;
  private g: Float32Array; private de: Int32Array; private marca: Int32Array; private fechado: Int32Array; private visto: Int32Array;
  private fila: Int32Array; private pri: Float32Array; private onda: Int32Array;
  private tam = 0; private vez = 0; private ronda = 0;

  constructor(nx: number, nz: number) {
    const n = nx * nz; this.nx = nx; this.nz = nz; this.g = new Float32Array(n); this.de = new Int32Array(n); this.marca = new Int32Array(n); this.fechado = new Int32Array(n); this.visto = new Int32Array(n);
    this.fila = new Int32Array(n * 3); this.pri = new Float32Array(n * 3); this.onda = new Int32Array(CERCADO + 8);
  }

  private poe(c: number, p: number): void {
    const f = this.fila, q = this.pri; let i = this.tam; if (i >= f.length) return; this.tam++;
    while (i > 0) { const pai = (i - 1) >> 1; if (q[pai] <= p) break; f[i] = f[pai]; q[i] = q[pai]; i = pai; }
    f[i] = c; q[i] = p;
  }
  private tira(): number {
    const f = this.fila, q = this.pri, topo = f[0], n = --this.tam, c = f[n], p = q[n]; let i = 0;
    for (;;) { let m = 2 * i + 1; if (m >= n) break; if (m + 1 < n && q[m + 1] < q[m]) m++; if (q[m] >= p) break; f[i] = f[m]; q[i] = q[m]; i = m; }
    f[i] = c; q[i] = p; return topo;
  }

  /** O destino está num canto fechado, sem saída? Só anda até um tanto; se passar disso, está aberto. */
  private cercado(custo: Float32Array, degrau: Uint8Array | null, b: number): boolean {
    const { nx, nz, onda, visto } = this, vez = ++this.ronda; let lido = 0, fim = 1; onda[0] = b; visto[b] = vez;
    while (lido < fim) {
      const c = onda[lido++], i = c % nx, k = (c / nx) | 0;
      for (let s = 0; s < 4; s++) { const n = s === 0 ? (i + 1 < nx ? c + 1 : -1) : s === 1 ? (i > 0 ? c - 1 : -1) : s === 2 ? (k + 1 < nz ? c + nx : -1) : k > 0 ? c - nx : -1; if (n < 0 || custo[n] <= 0 || visto[n] === vez || (degrau && degrau[n])) continue; if (fim >= CERCADO) return false; visto[n] = vez; onda[fim++] = n; }
    }
    return true;
  }

  /** Células de a até b, ou nada. chao pesa o piso para quem não tem pressa; degrau é onde roda não passa. */
  procurar(custo: Float32Array, chao: Float32Array | null, degrau: Uint8Array | null, a: number, b: number): number[] {
    const { nx, nz, g, de, marca, fechado } = this, vez = ++this.vez, bi = b % nx, bk = (b / nx) | 0; let olhadas = 0;
    this.tam = 0; g[a] = 0; de[a] = -1; marca[a] = vez; this.poe(a, 0);
    while (this.tam > 0) {
      const c = this.tira(); if (c === b) { const cel: number[] = []; for (let n = b; n >= 0; n = de[n]) cel.push(n); return cel.reverse(); }
      if (fechado[c] === vez) continue; fechado[c] = vez;
      if (++olhadas === CONFERIR && this.cercado(custo, degrau, b)) return [];
      const i = c % nx, k = (c / nx) | 0, gc = g[c];
      for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
        if (!di && !dk) continue; const u = i + di, v = k + dk; if (u < 0 || v < 0 || u >= nx || v >= nz) continue;
        const n = v * nx + u, preco = custo[n]; if (preco <= 0 || fechado[n] === vez || (degrau && degrau[n])) continue;
        const torto = di !== 0 && dk !== 0; if (torto && (custo[c + di] <= 0 || custo[c + dk * nx] <= 0)) continue;
        const novo = gc + (torto ? TORTO : RETO) * (chao ? preco * chao[n] : preco); if (marca[n] === vez && novo >= g[n]) continue;
        const x = u > bi ? u - bi : bi - u, z = v > bk ? v - bk : bk - v; marca[n] = vez; g[n] = novo; de[n] = c; this.poe(n, novo + PESO * (x > z ? x + 0.414 * z : z + 0.414 * x));
      }
    }
    return [];
  }
}
