import type { Collider, RigidBody } from '@dimforge/rapier3d-deterministic-compat';
import type { Q4, V3 } from './contas.ts';
import type { Boneco } from './boneco.ts';
import type { Carro } from './carro.ts';
import type { Estrutura, Pedaco } from './estrutura.ts';
import type { Brasa } from './fogo.ts';

/** Forma de colisão, no referencial do corpo. Medidas são metades, como no motor. */
export type Forma = ({ f: 'caixa'; hx: number; hy: number; hz: number } | { f: 'cilindro'; h: number; r: number } | { f: 'capsula'; h: number; r: number } | { f: 'bola'; r: number } | { f: 'casco'; pontos: Float32Array }) & { p?: V3; q?: Q4 };

/** Uma coisa que se desenha. Fica presa a um corpo, com um deslocamento dentro dele. */
export interface Peca {
  /** Nome do desenho em desenho/formas.ts. 'prisma' usa o contorno em poligono. */
  modelo: string; cor: string; esc: V3; p: V3; q: Q4;
  /** Contorno no plano local xy e a cor do miolo, para pedaços de parede e de vidro. */
  poligono?: [number, number][]; miolo?: string; vidro?: boolean;
  /** Contato com fogo: 0 limpo, 1 carvão. */
  tisna: number;
  visivel: boolean;
}

export type Tipo = 'cenario' | 'solto' | 'boneco' | 'carro' | 'projetil' | 'caco' | 'estrutura';

/** Um corpo rígido e o que se sabe dele fora do motor. Várias peças podem andar juntas no mesmo corpo. */
export interface Corpo {
  id: number; tipo: Tipo; nome: string; rb: RigidBody; massa: number; raio: number;
  /** Pose de agora e do passo anterior, para desenhar entre os dois. */
  p: V3; q: Q4; pa: V3; qa: Q4;
  /** Velocidade no fim do último passo: é com ela que o corpo chega à próxima batida. */
  v: V3; w: V3;
  pecas: Peca[]; nasceu: number; vivo: boolean; dorme: boolean; /** Passos seguidos quase parado. */ lento: number;
  /** De 1 a 0 enquanto some para respeitar o limite. */
  some: number;
  boneco?: Boneco; carro?: Carro; estrutura?: Estrutura; brasa?: Brasa;
}

/** De quem é um colisor. */
export interface Dono { corpo: Corpo; col: Collider; pedaco?: Pedaco }

/** Coisas que aconteceram, só para efeito e som. Nunca voltam para a simulação. */
export type Evento =
  | { tipo: 'batida' | 'poeira' | 'cacos' | 'cinza'; p: V3; forca: number; cor?: string }
  | { tipo: 'explosao'; p: V3; forca: number };
