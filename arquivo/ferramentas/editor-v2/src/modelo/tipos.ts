/**
 * O mapa inteiro. Unidade: metro. Origem no centro do terreno, +X para a direita, +Z para a frente (para baixo na planta), Y para cima.
 * Tudo aqui é tratado como imutável: mudar uma peça cria outra, e as que não mudaram continuam sendo o mesmo objeto.
 */
export type Giro = 0 | 1 | 2 | 3;
export type Lado = 'frente' | 'direita' | 'fundo' | 'esquerda';
export interface Ponto { x: number; z: number }
export interface Ret { x0: number; x1: number; z0: number; z1: number }

/** Ponto num piso. andar ausente é o térreo; 1 é o piso de cima dele. */
export interface PontoNoAndar extends Ponto { andar?: number }

/** Trecho de uma parede. posicao: metros a partir do meio dela, crescendo para +X (frente e fundo) ou +Z (lados) antes do giro. */
export interface Vao { lado: Lado; posicao: number; largura: number; andar?: number }
export type Porta = Vao;
/** Quanto uma parede ou um vidro aguenta. É só um dado para quem for simular: o editor não quebra nada. */
export type Resistencia = 'fraca' | 'media' | 'forte';
/** peitoril: do piso até a base do vidro. quebra ausente: vidro que não quebra. */
export interface Janela extends Vao { altura: number; peitoril: number; quebra?: Resistencia }
/** Pedaço de parede marcado como destrutível, do piso ao teto. */
export interface Trecho extends Vao { quebra: Resistencia }

export type PisoRua = 'asfalto' | 'paralelepipedo' | 'terra';
export type PisoCalcada = 'ondas' | 'cimento' | 'praca';
export type Telhado = 'telha' | 'laje' | 'terraco';
export type PisoTerreno = 'grama' | 'terra' | 'cimento';

interface NoLugar { id: string; x: number; z: number }
export interface Rua extends NoLugar { tipo: 'rua'; largura: number; profundidade: number; piso: PisoRua }
export interface Calcada extends NoLugar { tipo: 'calcada'; largura: number; profundidade: number; piso: PisoCalcada }
export interface Edificio extends NoLugar {
  tipo: 'edificio'; giro: Giro; largura: number; profundidade: number;
  /** De um piso ao outro. */
  altura: number;
  nome: string; cor: string; corPiso: string; telhado: Telhado; portas: readonly Porta[];
  /** Quantos pisos. Ausente: um. */
  andares?: number;
  /** Altura do térreo. Ausente: a do terreno na frente da primeira entrada. */
  cota?: number;
  /** Ausente: janelas automáticas, como na V1. Lista vazia: nenhuma. */
  janelas?: readonly Janela[];
  quebras?: readonly Trecho[];
}
export interface Movel extends NoLugar { tipo: 'movel'; giro: Giro; movel: string; andar?: number }
export interface Instancia extends NoLugar { tipo: 'modulo'; giro: Giro; modulo: string; andar?: number; cota?: number }

// ——— só no formato bapo-mapa-2 ———
export type Forma = 'escada' | 'rampa' | 'elevador';
/** Liga dois pisos, ou dois pontos do terreno em alturas diferentes. O pé fica na frente (+Z) e o topo no fundo (−Z). */
export interface Ligacao extends NoLugar {
  tipo: 'ligacao'; forma: Forma; giro: Giro; largura: number; profundidade: number;
  /** Piso do pé e do topo. ate ausente: o mesmo do pé, para vencer um desnível do terreno. */
  andar?: number; ate?: number;
  /** Quanto sobe. Ausente: o que faltar para chegar ao piso do topo. */
  altura?: number;
  /** Trecho plano no topo, em metros, para sair de lado. */
  patamar?: number;
}
/** Rua ou calçada em curva: passa por todos os pontos, que são medidos a partir de x e z. */
export interface Via extends NoLugar { tipo: 'via'; classe: 'rua' | 'calcada'; piso: PisoRua | PisoCalcada; largura: number; /** Calçada de cada lado, só em rua. */ calcada: number; pontos: readonly (readonly [number, number])[] }
/** Encontro de ruas com esquinas arredondadas. bracos: lados por onde a rua segue. */
export interface Cruzamento extends NoLugar { tipo: 'cruzamento'; giro: Giro; largura: number; calcada: number; raio: number; piso: PisoRua; bracos: readonly Lado[]; faixas: boolean }

export type Item = Rua | Calcada | Edificio | Movel | Instancia | Ligacao | Via | Cruzamento;
export type Area = Rua | Calcada;

/** Um pedestre de teste: vai de um ponto ao outro. */
export interface Trajeto { id: string; de: PontoNoAndar; para: PontoNoAndar }

/** Campos a mais que vieram no arquivo de módulos, como opacidade, grupo ou nome do ponto. O editor guarda e devolve do jeito que vieram. */
export type Extras = Readonly<Record<string, unknown>>;
export interface Peca { tipo: 'caixa'; x: number; y: number; z: number; largura: number; altura: number; profundidade: number; cor: string; solido: boolean; extras?: Extras }
export interface PortaDeModulo { x: number; z: number; largura: number; extras?: Extras }
export interface PontoDeModulo { x: number; z: number; uso: string; extras?: Extras }
/** Peça pronta vinda de um arquivo bapo-modulos-1. Origem no centro do piso, frente em +Z. */
export interface Modulo {
  id: string; nome: string; largura: number; profundidade: number;
  pecas: readonly Peca[]; portas: readonly PortaDeModulo[]; pontos: readonly PontoDeModulo[]; extras?: Extras;
}

/** Alturas do terreno numa grade que cobre ele todo, de canto a canto. alturas[linha][coluna], da borda de trás para a da frente e da esquerda para a direita. */
export interface Relevo { colunas: number; linhas: number; alturas: readonly (readonly number[])[] }
export interface Terreno { largura: number; profundidade: number; piso: PisoTerreno; /** Ausente: plano, na altura zero. */ relevo?: Relevo }
export interface Mapa {
  nome: string; terreno: Terreno;
  itens: readonly Item[]; modulos: readonly Modulo[]; trajetos: readonly Trajeto[];
}
