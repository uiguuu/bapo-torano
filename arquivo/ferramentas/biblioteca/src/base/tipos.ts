/** Contrato bapo-modulos-1. Os campos com ? são extras nossos: quem importa pode ignorar todos. */
export type Grupo = 'estrutura' | 'mobiliario' | 'detalhe';
export type Lado = 'frente' | 'fundo' | 'direita' | 'esquerda';

export interface Peca {
  tipo: 'caixa';
  /** Centro da caixa, em metros. */
  x: number; y: number; z: number;
  largura: number; altura: number; profundidade: number;
  cor: string;
  solido: boolean;
  grupo?: Grupo;
  /** Objeto a que a caixa pertence, como "mesa-2". */
  elemento?: string;
  /** Só em vidro. Sem suporte, a caixa aparece opaca e nada importante some atrás dela. */
  opacidade?: number;
  /** Parede alta ou coisa pendurada nela. Dá para esconder quando a câmera olha por aquele lado. */
  corte?: Lado;
}
export interface Porta { x: number; z: number; largura: number; lado?: Lado; tipo?: 'pedestre' | 'veiculo' }
export interface Ponto {
  /** Sempre um lugar livre no chão, alcançável a partir das portas. */
  x: number; z: number; uso: string;
  nome?: string;
  /** Para onde a pessoa olha, em graus: 0 é +Z (fachada), 90 é +X. */
  olhar?: number;
  /** Onde o corpo fica quando a pessoa senta ou deita a partir deste ponto. */
  assento?: { x: number; y: number; z: number };
}
export interface Modulo {
  id: string; nome: string; largura: number; profundidade: number;
  pecas: Peca[]; portas: Porta[]; pontos: Ponto[];
  categoria?: string; descricao?: string;
  /** Portas de dentro, que não ficam na borda do módulo. */
  passagens?: Porta[];
}
export interface Arquivo { formato: 'bapo-modulos-1'; modulos: Modulo[] }

/** Medidas do morador, iguais às do jogo. */
export const MORADOR = { altura: 1.38, raio: 0.28 } as const;
