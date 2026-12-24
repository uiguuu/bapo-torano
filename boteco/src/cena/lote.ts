import * as T from 'three';

export interface OpcoesLote { sombra?: boolean; recebe?: boolean; cores?: boolean; ordem?: number }

/**
 * Muitas cópias da mesma malha numa chamada de desenho só. A cada quadro: limpar, pôr as cópias, fechar.
 * Só vai para a placa o trecho que mudou desde o quadro anterior.
 */
export class Lote {
  readonly malha: T.InstancedMesh;
  private n = 0;
  /** Quadros em que aparece vazio, logo ao nascer. A placa prepara o material aí, e não no susto da primeira explosão. */
  private frio = 3;
  private capacidade: number;
  private lugares: Float32Array;
  private tintas: Float32Array | null = null;
  /** Primeira e última cópia que mudou de lugar e de cor. */
  private de = Infinity; private ate = -1; private deCor = Infinity; private ateCor = -1;

  constructor(geo: T.BufferGeometry, material: T.Material, capacidade: number, o: OpcoesLote = {}) {
    this.capacidade = capacidade;
    this.malha = new T.InstancedMesh(geo, material, capacidade);
    this.malha.frustumCulled = false;
    this.malha.castShadow = o.sombra ?? false; this.malha.receiveShadow = o.recebe ?? false;
    this.malha.renderOrder = o.ordem ?? 0;
    this.malha.instanceMatrix.setUsage(T.DynamicDrawUsage); this.lugares = this.malha.instanceMatrix.array as Float32Array;
    if (o.cores) { this.malha.setColorAt(0, new T.Color()); this.malha.instanceColor!.array.fill(1); }
    this.tintas = (this.malha.instanceColor?.array as Float32Array | undefined) ?? null;
    this.malha.count = 0;
  }
  limpar(): void { this.n = 0; }
  por(matriz: T.Matrix4, cor?: T.Color): void { this.copiar(matriz.elements, 0, cor); }
  /** O mesmo, com a matriz já guardada numa lista, a partir da posição dada. */
  copiar(de: ArrayLike<number>, inicio: number, cor?: T.Color): void {
    if (this.n >= this.capacidade) return;
    const { lugares } = this, i = this.n * 16; let mudou = false;
    for (let j = 0; j < 16; j++) { const v = Math.fround(de[inicio + j]); if (lugares[i + j] !== v) { lugares[i + j] = v; mudou = true; } }
    if (mudou) { if (this.n < this.de) this.de = this.n; if (this.n > this.ate) this.ate = this.n; }
    if (cor) this.pintar(cor);
    this.n++;
  }
  private pintar(cor: T.Color): void {
    if (!this.tintas) { this.malha.setColorAt(this.n, cor); this.tintas = this.malha.instanceColor!.array as Float32Array; }
    const t = this.tintas, i = this.n * 3, r = Math.fround(cor.r), g = Math.fround(cor.g), b = Math.fround(cor.b);
    if (t[i] === r && t[i + 1] === g && t[i + 2] === b) return;
    t[i] = r; t[i + 1] = g; t[i + 2] = b; if (this.n < this.deCor) this.deCor = this.n; if (this.n > this.ateCor) this.ateCor = this.n;
  }
  fechar(): void {
    this.malha.count = this.n; this.malha.visible = this.n > 0 || this.frio-- > 0;
    if (this.ate >= 0) { enviar(this.malha.instanceMatrix, this.de, this.ate); this.de = Infinity; this.ate = -1; }
    if (this.ateCor >= 0) { enviar(this.malha.instanceColor!, this.deCor, this.ateCor); this.deCor = Infinity; this.ateCor = -1; }
  }
  /** Libera a memória das cópias. A geometria e o material podem ser compartilhados e ficam. */
  descartar(): void { this.malha.dispose(); }
}
/** Se a malha ficou escondida, os trechos de vários quadros se somam até ela aparecer. */
function enviar(a: T.InstancedBufferAttribute, de: number, ate: number): void {
  const antes = a.updateRanges[0], i = de * a.itemSize, f = (ate + 1) * a.itemSize, x = antes ? Math.min(i, antes.start) : i, y = antes ? Math.max(f, antes.start + antes.count) : f;
  a.clearUpdateRanges(); a.addUpdateRange(x, y - x); a.needsUpdate = true;
}
