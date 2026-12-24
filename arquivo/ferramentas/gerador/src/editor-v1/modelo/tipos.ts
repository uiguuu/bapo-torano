/**
 * O mapa inteiro. Unidade: metro. Origem no centro do terreno, +X para a direita, +Z para a frente (para baixo na planta), Y para cima.
 * Tudo aqui é tratado como imutável: mudar uma peça cria outra, e as que não mudaram continuam sendo o mesmo objeto.
 */
export type Giro = 0 | 1 | 2 | 3;
export type Lado = 'frente' | 'direita' | 'fundo' | 'esquerda';
export interface Ponto { x: number; z: number }
export interface Ret { x0: number; x1: number; z0: number; z1: number }

/** posicao: metros a partir do meio da parede, crescendo para +X (frente e fundo) ou +Z (lados) antes do giro. */
export interface Porta { lado: Lado; posicao: number; largura: number }

export type PisoRua = 'asfalto' | 'paralelepipedo' | 'terra';
export type PisoCalcada = 'ondas' | 'cimento' | 'praca';
export type Telhado = 'telha' | 'laje';
export type PisoTerreno = 'grama' | 'terra' | 'cimento';

interface NoLugar { id: string; x: number; z: number }
export interface Rua extends NoLugar { tipo: 'rua'; largura: number; profundidade: number; piso: PisoRua }
export interface Calcada extends NoLugar { tipo: 'calcada'; largura: number; profundidade: number; piso: PisoCalcada }
export interface Edificio extends NoLugar {
  tipo: 'edificio'; giro: Giro; largura: number; profundidade: number; altura: number;
  nome: string; cor: string; corPiso: string; telhado: Telhado; portas: readonly Porta[];
}
export interface Movel extends NoLugar { tipo: 'movel'; giro: Giro; movel: string }
export interface Instancia extends NoLugar { tipo: 'modulo'; giro: Giro; modulo: string }
export type Item = Rua | Calcada | Edificio | Movel | Instancia;
export type Area = Rua | Calcada;

/** Um pedestre de teste: vai de um ponto ao outro. */
export interface Trajeto { id: string; de: Ponto; para: Ponto }

export interface Peca { tipo: 'caixa'; x: number; y: number; z: number; largura: number; altura: number; profundidade: number; cor: string; solido: boolean }
export interface PortaDeModulo { x: number; z: number; largura: number }
export interface PontoDeModulo { x: number; z: number; uso: string }
/** Peça pronta vinda de um arquivo bapo-modulos-1. Origem no centro do piso, frente em +Z. */
export interface Modulo {
  id: string; nome: string; largura: number; profundidade: number;
  pecas: readonly Peca[]; portas: readonly PortaDeModulo[]; pontos: readonly PontoDeModulo[];
}

export interface Terreno { largura: number; profundidade: number; piso: PisoTerreno }
export interface Mapa {
  nome: string; terreno: Terreno;
  itens: readonly Item[]; modulos: readonly Modulo[]; trajetos: readonly Trajeto[];
}
