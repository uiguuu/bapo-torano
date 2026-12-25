import type { Pessoa } from '../tipos.ts';

/**
 * Níveis de 1 a 5. Todo mundo começa a rodada no 1 e só sobe derrubando gente.
 * O nível melhora a habilidade, nunca a força: o dano de um golpe não lê esta tabela.
 */
export interface Habilidade {
  /** Chance de sair da frente de golpe, voadora, agarrão e objeto, e o tempo até conseguir de novo. */
  desvia: number; folga: number;
  /** Percebe o golpe também quando não está brigando: andando, conversando, fugindo. */
  atento: boolean;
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
  { desvia: 1, folga: 1, atento: false, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false },
  { desvia: 1.5, folga: 0.75, atento: false, emenda: 1.3, aguenta: 1.25, pesado: 0.15, contra: 1.1, cansa: 0.85, firme: false },
  { desvia: 2.2, folga: 0.5, atento: false, emenda: 1.6, aguenta: 1.5, pesado: 0.35, contra: 1.2, cansa: 0.7, firme: false },
  { desvia: 3.1, folga: 0.25, atento: true, emenda: 2, aguenta: 2, pesado: 0.6, contra: 1.3, cansa: 0.55, firme: false },
  { desvia: 4.5, folga: 0.1, atento: true, emenda: 2.5, aguenta: 2.5, pesado: 0.95, contra: 1.4, cansa: 0.4, firme: true },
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
