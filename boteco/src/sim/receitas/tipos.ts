import type { Limite, Mesa, Solto } from '../planta.ts';
import type { Gesto } from '../tipos.ts';
import type { Ponto } from '../util.ts';

/**
 * Uma receita recebe um pedido (tipo, tamanho do lote, lado da rua e semente) e devolve uma obra: tudo que a simulação e a cena precisam para o lugar existir.
 * Não sabe nada do bairro. Quem escolhe os lotes é outra pasta.
 */
export type Lado = 'norte' | 'sul' | 'leste' | 'oeste';
export const TIPOS = [
  'bar', 'padaria', 'mercado', 'farmacia', 'barbearia', 'restaurante', 'igreja', 'cinema', 'samba', 'academia', 'oficina',
  'saude'
] as const;
export type Tipo = (typeof TIPOS)[number];

export interface Pedido {
  tipo: Tipo; larg: number; prof: number; semente: number;
  /** Lado da rua, onde fica a entrada principal. */ rua: Lado;
  /** Outros lados que precisam de uma porta. */ saidas?: readonly Lado[];
  /** Outros lados com janela. */ janelas?: readonly Lado[];
  /** Paredes que podem ir até o teto, porque atrás delas não há ninguém para esconder. */ altas?: readonly Lado[];
}
/** Móvel fixo. vira conta quartos de volta: 0 olha para a câmera, 1 para a direita, 2 para o fundo, 3 para a esquerda. k varia o desenho. */
export interface Peca extends Limite { nome: string; h: number; vira: number; k: number }
/** Coisa rente ao chão, que não segura ninguém. */
export interface Tapete extends Limite { nome: string; vira: number; k: number }
/** Abertura numa parede, medida ao longo dela. */
export interface Vao { lado: Lado; de: number; ate: number; vidro: boolean }
export interface Cores {
  parede: string; barra: string; topo: string; piso: readonly [string, string]; detalhe: string; placa: readonly [fundo: string, tinta: string, borda: string]
}
export interface Parar extends Ponto { dir: number; gestos: readonly Gesto[] }
/** O que só o bar tem: os lugares do elenco e a mesa de sinuca. */
export interface DoBar { balcao: Ponto[]; dono: Ponto[]; sinuca: Ponto[]; mesaSinuca: Ponto; refugios: Ponto[]; voltas: (Ponto & { dir: number })[] }

/** Medidas a partir do meio do lote, com x para a direita e z para a câmera. */
export interface Obra {
  pedido: Pedido; /** Quantas variações foram jogadas fora antes desta. */ tentativa: number;
  nome: string; placa: string; estilo: string; cores: Cores;
  vaos: Vao[]; pecas: Peca[]; tapetes: Tapete[]; mesas: Mesa[]; garrafas: Ponto[]; soltos: Solto[]; botijoes: Ponto[];
  paradas: Parar[]; postos: (Ponto & { dir: number })[]; equipe: number; bar?: DoBar;
}
