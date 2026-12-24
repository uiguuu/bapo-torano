import type * as T from 'three';

/**
 * Contrato das peças. Uma peça ocupa um encaixe e é feita de partes; cada parte gruda numa junta do esqueleto do Bapinho,
 * com a origem na própria junta, olhando para +z, na escala do modelo (1,55 de altura). A descrição completa está em CONTRATO.md.
 */
export const ENCAIXES = ['chapeu', 'cabelo', 'oculos', 'bigode', 'roupa', 'calca', 'sapato', 'extra'] as const;
export type Encaixe = (typeof ENCAIXES)[number];

/** Juntas do jogo, mais o quadril, que é calculado: acompanha metade do movimento das pernas para saia não furar. */
export const JUNTAS = ['cabeca', 'tronco', 'bracoE', 'bracoD', 'pernaE', 'pernaD', 'quadril'] as const;
export type NomeJunta = (typeof JUNTAS)[number];

/** O que um chapéu faz com o cabelo que está embaixo. */
export interface Aperto {
  /** topo achata tudo acima da linha; faixa só aperta em volta dela; tudo esconde o cabelo. */
  tipo: 'topo' | 'faixa' | 'tudo';
  /** Altura da linha na testa e na nuca, a partir do meio da cabeça. */
  frente: number; tras: number;
  /** Altura da faixa. Só vale para o tipo faixa. */
  alto?: number;
}

export type Parte =
  | { junta: 'cabeca' | 'tronco' | 'quadril'; criar: () => T.BufferGeometry }
  /** A mesma forma nas duas pernas. */
  | { junta: 'pernas'; criar: () => T.BufferGeometry }
  /** lado: 1 é o braço esquerdo, -1 o direito. */
  | { junta: 'bracos'; criar: (lado: 1 | -1) => T.BufferGeometry };

export interface Peca {
  /** Fica gravado nos arquivos exportados. Nunca muda depois de publicado. */
  id: string;
  nome: string;
  encaixe: Encaixe;
  /** Uma ou duas cores que a pessoa pode trocar, com o valor de fábrica. */
  cores: readonly { nome: string; valor: string }[];
  partes: readonly Parte[];
  /** Só em chapéu. */
  aperta?: Aperto;
  /** Outros encaixes que esta peça também veste. O que estiver neles não é desenhado enquanto ela estiver no corpo. */
  ocupa?: readonly Encaixe[];
  /** Tapa os olhos de propósito, como óculos escuros. */
  tapaOlhos?: boolean;
}
