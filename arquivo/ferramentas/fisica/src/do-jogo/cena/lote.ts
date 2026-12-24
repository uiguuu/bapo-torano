import * as T from 'three';

export interface OpcoesLote { sombra?: boolean; recebe?: boolean; cores?: boolean; ordem?: number }

/** Muitas cópias da mesma malha numa chamada de desenho só. A cada quadro: limpar, pôr as cópias, fechar. */
export class Lote {
  readonly malha: T.InstancedMesh;
  private n = 0;
  /** Quadros em que aparece vazio, logo ao nascer. A placa prepara o material aí, e não no susto da primeira explosão. */
  private frio = 3;
  private corMudou = false;
  private capacidade: number;

  constructor(geo: T.BufferGeometry, material: T.Material, capacidade: number, o: OpcoesLote = {}) {
    this.capacidade = capacidade;
    this.malha = new T.InstancedMesh(geo, material, capacidade);
    this.malha.frustumCulled = false;
    this.malha.castShadow = o.sombra ?? false; this.malha.receiveShadow = o.recebe ?? false;
    this.malha.renderOrder = o.ordem ?? 0;
    this.malha.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if (o.cores) { this.malha.setColorAt(0, new T.Color()); this.malha.instanceColor!.array.fill(1); }
    this.malha.count = 0;
  }
  limpar(): void { this.n = 0; }
  por(matriz: T.Matrix4, cor?: T.Color): void {
    if (this.n >= this.capacidade) return;
    this.malha.setMatrixAt(this.n, matriz);
    if (cor) { this.malha.setColorAt(this.n, cor); this.corMudou = true; }
    this.n++;
  }
  fechar(): void {
    this.malha.count = this.n; this.malha.visible = this.n > 0 || this.frio-- > 0;
    this.malha.instanceMatrix.needsUpdate = true;
    if (this.malha.instanceColor && this.corMudou) { this.malha.instanceColor.needsUpdate = true; this.corMudou = false; }
  }
  /** Libera a memória das cópias. A geometria e o material podem ser compartilhados e ficam. */
  descartar(): void { this.malha.dispose(); }
}
