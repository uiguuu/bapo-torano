import type { Limite, Ret } from '../planta.ts';
import type { Ficha } from '../elenco.ts';
import type { Gesto } from '../tipos.ts';
import type { Ponto } from '../util.ts';

/** Um pedaço do mapa com nome: um comércio, a praça, a calçada, a rua. Serve para rotina, fuga, lotação e medições. */
export interface Regiao {
  nome: string;
  /** Dentro de quatro paredes, só se entra pelas portas. */
  fechada: boolean;
  areas: Limite[];
  portas: Porta[];
  /** Quanto atrai quem está passeando. 0 não é destino. */
  atracao: number;
}
export interface Porta extends Ponto { largura: number }

/** Um lugar onde faz sentido parar na rotina: vitrine, balcão, ponto de ônibus. Uma pessoa por vez. */
export interface Parada extends Ponto { dir: number; regiao: number; gestos: readonly Gesto[] }
/** Lugar de trabalho atrás de um balcão. O mesmo funcionário circula entre os postos da sua equipe. */
export interface Equipe { regiao: number; quantos: number; postos: (Ponto & { dir: number })[] }

/** Parede de verdade, já sem os vãos das portas. baixa: a cena desenha cortada, para não esconder ninguém. */
export interface Trecho extends Ret { baixa: boolean; eixo: 'x' | 'z' }

/** Vidraça no meio de uma parede. O estado de cada uma fica no Mundo, na mesma ordem. */
export interface Vidraca extends Ret { eixo: 'x' | 'z'; /** Regiões que passam a ter mais uma saída se ela quebrar. */ liga: number[] }

/** A rua dos carros. O sentido é sempre +x. */
export interface Via {
  /** Meio da faixa e velocidade de cruzeiro. */
  pista: number; velocidade: number;
  /** Segundos entre um carro e o próximo, e quantos cabem no mapa ao mesmo tempo. */
  intervalo: readonly [number, number]; carros: number;
  /** Meio do caminho de quem desvia de um corpo ou de uma batida. Sem isto, o carro só espera. */
  contorno?: number;
  /** Só onde há mais de uma avenida: distância até a primeira, vagas, onde os carros amanhecem rodando e quantos carros andando valem por um na vontade de passear. */
  dz?: number; vagas?: readonly number[]; rodando?: readonly number[]; folga?: number;
}

export interface Bairro {
  regioes: readonly Regiao[];
  paredes: readonly Trecho[];
  paradas: readonly Parada[];
  equipes: readonly Equipe[];
  refugios: readonly (Ponto & { regiao: number })[];
  /** Pista de carros, fora da faixa: dá para atravessar, mas quem está com calma prefere a faixa. */
  rua: Limite; faixas: readonly Limite[];
  /** Todas as avenidas, quando há mais de uma. */
  ruas?: readonly Limite[];
  /** Quem pode morar aqui além do elenco do bar. Sem isto, os vizinhos de sempre. */
  moradores?: readonly Ficha[];
  /** Onde nasce quem começa a caminho de algum lugar. null usa as calçadas do quarteirão. */
  calcadas: readonly Limite[] | null;
  regiaoEm: (x: number, z: number) => number;
  /** Distância a pé aproximada, passando pelas portas, e o primeiro ponto desse caminho. */
  caminhada: (de: Ponto, ate: Ponto, aberturas?: readonly (readonly Porta[])[]) => { d: number; por: Ponto };
}
