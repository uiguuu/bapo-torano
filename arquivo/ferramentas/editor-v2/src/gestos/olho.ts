import type { PortaEscolhida } from '../app/loja.ts';
import type { Item, Ponto } from '../modelo/tipos.ts';

/** Um lugar do mapa apontado na tela. y só existe na prévia 3D: é a altura em que a peça foi pega, contada do chão, e o arraste segue nela. andar: o piso da parede tocada. */
export interface Lugar extends Ponto { y?: number; andar?: number }

/**
 * Uma vista do mapa que aceita gestos. A planta e a prévia 3D são dois olhos da mesma mão:
 * cada uma só sabe traduzir tela em mapa, e as regras de escolher, pôr, mover e encaixar ficam num lugar só.
 */
export interface Olho {
  readonly nome: 'planta' | 'maquete';
  /** Quantos pixels vale um metro. */
  readonly escala: number;
  /** Ponto do chão sob a tela, no piso que se está olhando. Com y, o ponto a essa altura do chão. */
  paraMapa(px: number, py: number, y?: number): [number, number];
  /** Onde um ponto do chão aparece na tela. */
  naTela(x: number, z: number, andar?: number): [number, number];
  itemSob(px: number, py: number): Item | null;
  portaSob(px: number, py: number): PortaEscolhida | null;
  /** O que foi tocado, com a altura. Na planta é o mesmo que paraMapa. */
  lugarSob(px: number, py: number): Lugar;
  deslizar(dx: number, dy: number): void;
  /** Traz para dentro da tela um ponto que saiu dela. */
  mostrar(x: number, z: number): void;
  /** Meio do que está sendo olhado, onde a mira do teclado nasce. */
  meio(): Ponto;
  /** Para onde a seta anda no mapa. Na prévia depende do giro da câmera. */
  rumo(dx: number, dz: number): readonly [number, number];
  cursor(c: string): void;
}
