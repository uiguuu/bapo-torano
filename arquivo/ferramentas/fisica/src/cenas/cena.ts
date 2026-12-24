import type { V3 } from '../fisica/contas.ts';
import type { Mundo } from '../fisica/mundo.ts';

export type Ajuste =
  | { id: string; nome: string; tipo: 'faixa'; de: number; ate: number; passo: number; valor: number; unidade?: string }
  | { id: string; nome: string; tipo: 'escolha'; opcoes: string[]; valor: number }
  | { id: string; nome: string; tipo: 'chave'; valor: number };
export type Valores = Record<string, number>;
export interface CenaViva { disparar(): void; passo?(): void; /** Quem a câmera segue quando pedem. */ astro?(): V3 | null }
export interface Cena {
  id: string; nome: string; resumo: string; /** O que o botão principal faz. */ evento: string;
  ajustes: Ajuste[];
  /** Ponto que a câmera olha e quantos metros aparecem na vertical. */
  foco: V3; altura: number; /** Giro e inclinação da câmera, em radianos. */ olhar?: [number, number];
  montar(m: Mundo, v: Valores): CenaViva;
}
export const padroes = (c: Cena): Valores => Object.fromEntries(c.ajustes.map((a) => [a.id, a.valor]));
export const faixa = (id: string, nome: string, de: number, ate: number, passo: number, valor: number, unidade = ''): Ajuste => ({ id, nome, tipo: 'faixa', de, ate, passo, valor, unidade });
export const escolha = (id: string, nome: string, opcoes: string[], valor = 0): Ajuste => ({ id, nome, tipo: 'escolha', opcoes, valor });
export const chave = (id: string, nome: string, valor = 0): Ajuste => ({ id, nome, tipo: 'chave', valor });

/** Paleta do jogo. */
export const TINTA = {
  calcada: '#dcc59c', rejunte: '#c9b086', ladrilho: '#f5e8cc', ladrilho2: '#e6dcc4', asfalto: '#5c5351', faixa: '#fff0cf', amarelo: '#ffd45e', madeira: '#8c4f2b', madeiraClara: '#c98248', madeiraEscura: '#6a3a20',
  vermelho: '#b23428', vermelhoEscuro: '#8c2a20', creme: '#f6d9a0', tijolo: '#c8653a', concreto: '#d9d1c0', concretoMiolo: '#a39a89', verde: '#2f9d63', azul: '#3f7fd0', vidro: '#bfe3e6', rosa: '#ee52a2',
} as const;
export const VIVAS = ['#d8432f', '#f3b92f', '#2f9d63', '#3f7fd0', '#f08a2a', '#f5f0e2', '#7a3fb0'];

/** A maquete onde tudo acontece: chão com borda de madeira, como as do jogo. */
export function maquete(m: Mundo, w: number, d: number, cor: string, x = 0, z = 0): void {
  m.bloco(cor, w, 0.4, d, x, -0.2, z);
  const M = TINTA.madeira;
  for (const s of [-1, 1]) { m.bloco(M, w + 0.5, 0.62, 0.25, x, -0.33, z + s * (d / 2 + 0.125), { fantasma: true }); m.bloco(M, 0.25, 0.62, d, x + s * (w / 2 + 0.125), -0.33, z, { fantasma: true }); }
}
/** Desenho no chão, sem colisão. */
export const pintura = (m: Mundo, cor: string, w: number, d: number, x: number, z: number, y = 0): void => m.bloco(cor, w, 0.012, d, x, y + 0.007, z, { fantasma: true, modelo: 'plano' });
