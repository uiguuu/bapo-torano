import type { Pessoa } from '../tipos.ts';

/**
 * Níveis de 1 a 5. Todo mundo começa a rodada no 1 e só sobe derrubando gente.
 * O nível melhora a habilidade, nunca a força: o dano de um golpe não lê esta tabela.
 */
export interface Habilidade {
  /** Chance de sair da frente de golpe, voadora, agarrão e objeto, e o tempo até conseguir de novo. */
  desvia: number; folga: number;
  /** Golpes por sequência. */
  emenda: number;
  /** Chance de levar um soco sem perder o próprio golpe, e a de aguentar assim um golpe pesado ou de um terceiro, que no nível 1 não existe. */
  aguenta: number; pesado: number;
  /** Chance de bater logo depois de desviar. */
  contra: number;
  /** Vontade e fôlego que cada esforço gasta. */
  cansa: number;
  /** Acidente bobo só desmaia. */
  firme: boolean;
}

/** Uma linha por nível. A do 1 vale 1 em tudo: até alguém subir, a rodada é a mesma que seria sem níveis. */
export const NIVEIS: Habilidade[] = [
  { desvia: 1, folga: 1, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false },
  { desvia: 1, folga: 1, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false },
  { desvia: 1, folga: 1, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false },
  { desvia: 1, folga: 1, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false },
  { desvia: 1, folga: 1, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false },
];
export const NIVEL_MAXIMO = NIVEIS.length;
/** Experiência que cada nível pede. */
export const DEGRAUS = [0, 1, 2, 3, 4] as const;

export const habilidade = (p: Pessoa): Habilidade => NIVEIS[p.nivel - 1];
/** Experiência por derrubar alguém de cada nível. */
export const VALE = [1, 2, 2, 3, 3] as const;
export const valor = (vitima: Pessoa): number => VALE[vitima.nivel - 1];
export function nivelDe(experiencia: number): number {
  let n = 1; while (n < NIVEL_MAXIMO && experiencia >= DEGRAUS[n]) n++;
  return n;
}
/** Chamado só por creditar, em regras/bagunca.ts, que já recusa acidente, a si mesmo e o que vem depois do fim. */
export function aprender(p: Pessoa, vitima: Pessoa): void {
  p.experiencia += valor(vitima); p.nivel = nivelDe(p.experiencia);
}
