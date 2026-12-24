import type * as T from 'three';

/**
 * As peças de um morador, cada uma com a origem na própria junta e olhando para +z.
 * Cabeça e olhos giram no pescoço; braços pendem do ombro para -y; a perna, do quadril para -y; o tronco começa no chão.
 */
export interface Pecas {
  cabeca: T.BufferGeometry;
  olhosAbertos: T.BufferGeometry; olhosFechados: T.BufferGeometry; olhosMortos: T.BufferGeometry;
  tronco: T.BufferGeometry; bracoE: T.BufferGeometry; bracoD: T.BufferGeometry; perna: T.BufferGeometry;
}

/**
 * A aparência inteira de um morador. É o que muda quando chegar a arte final:
 * um arquivo novo nesta pasta que devolva as mesmas oito peças, mais uma linha em catalogo.ts.
 * Poses, simulação e efeitos não sabem qual modelo está em uso.
 */
export interface Modelo {
  nome: string;
  /** Precisa aceitar cor por vértice. A cor da cópia é multiplicada por cima, para empalidecer quem morreu. */
  material: T.Material;
  criar: () => Pecas;
  /** As mesmas peças com menos triângulos, para quando ele ocupa poucos pixels. Precisa ter a mesma silhueta e o mesmo tom. Sem isto, vale o inteiro. */
  criarSimples?: () => Pecas;
}
