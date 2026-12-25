import type { Mundo } from '../mundo.ts';
import type { Acao, Temperamento } from '../tipos.ts';

/**
 * A briga em números. Tempos em segundos com o golpe rápido; o ajuste Preparo estica.
 * Golpe leve abre a sequência e dói pouco; golpe pesado fecha, empurra longe e derruba.
 */
export type Golpe = Extract<Acao, 'soco' | 'gancho' | 'chute' | 'empurrao' | 'contra' | 'cadeirada' | 'pisao'>;
export interface Ficha {
  preparo: number;
  /** Depois do contato, com a sequência seguindo e com ela fechada. */
  segue: number; fecha: [number, number];
  alcance: number; dano: number; porForca: number; forca: number;
  /** Tamanho do impacto na tela e no som, de 0 a 1,5. */
  peso: number;
  /** Quanto dá para desviar. */
  desvia: number;
}
export const GOLPES: Record<Golpe, Ficha> = {
  soco: { preparo: 0.1, segue: 0.17, fecha: [0.36, 0.55], alcance: 1.22, dano: 2.6, porForca: 2.6, forca: 2, peso: 0.55, desvia: 1 },
  gancho: { preparo: 0.2, segue: 0.4, fecha: [0.5, 0.7], alcance: 1.22, dano: 7, porForca: 6, forca: 4.2, peso: 1.15, desvia: 1.1 },
  chute: { preparo: 0.17, segue: 0.34, fecha: [0.42, 0.6], alcance: 1.36, dano: 5, porForca: 3.5, forca: 4.1, peso: 0.9, desvia: 0.9 },
  empurrao: { preparo: 0.09, segue: 0.3, fecha: [0.3, 0.45], alcance: 1.18, dano: 1.2, porForca: 0.8, forca: 4.8, peso: 0.45, desvia: 0.5 },
  contra: { preparo: 0.07, segue: 0.2, fecha: [0.4, 0.55], alcance: 1.28, dano: 6.5, porForca: 5, forca: 4, peso: 1, desvia: 0.3 },
  cadeirada: { preparo: 0.26, segue: 0.45, fecha: [0.55, 0.75], alcance: 1.45, dano: 11, porForca: 5, forca: 4.9, peso: 1.35, desvia: 1.3 },
  pisao: { preparo: 0.2, segue: 0.4, fecha: [0.45, 0.6], alcance: 1.2, dano: 2.5, porForca: 1.5, forca: 1.4, peso: 0.7, desvia: 0 },
};

/** O jeito de brigar de cada um: quantos golpes emenda, o que prefere e o quanto larga o osso. */
export interface Jeito {
  emenda: number; soco: number; gancho: number; chute: number; empurrao: number; voadora: number; cadeira: number;
  recua: number; vibra: number; insiste: number
}
export const JEITOS: Record<Temperamento, Jeito> = {
  esquentado: { emenda: 3, soco: 1.3, gancho: 0.35, chute: 0.45, empurrao: 0.15, voadora: 0.55, cadeira: 0.5, recua: 0.3, vibra: 0.25, insiste: 0.8 },
  valente: { emenda: 2, soco: 0.8, gancho: 0.8, chute: 0.4, empurrao: 0.3, voadora: 0.3, cadeira: 0.65, recua: 0.45, vibra: 0.7, insiste: 0.45 },
  medroso: { emenda: 1, soco: 0.4, gancho: 0.05, chute: 0.5, empurrao: 1.4, voadora: 0.05, cadeira: 0.3, recua: 1, vibra: 0.1, insiste: 0.05 },
  curioso: { emenda: 2, soco: 0.6, gancho: 0.2, chute: 1.1, empurrao: 0.4, voadora: 0.7, cadeira: 0.45, recua: 0.6, vibra: 0.9, insiste: 0.3 },
  tranquilo: { emenda: 1, soco: 0.4, gancho: 1.1, chute: 0.3, empurrao: 0.8, voadora: 0.05, cadeira: 0.25, recua: 0.8, vibra: 0.15, insiste: 0.1 },
  apaziguador: { emenda: 1, soco: 0.4, gancho: 0.4, chute: 0.1, empurrao: 1.6, voadora: 0, cadeira: 0.1, recua: 0.9, vibra: 0, insiste: 0.05 },
};

export const PORRADA = {
  /** Chance de sair da frente de um golpe que viu, e quanto tempo até conseguir de novo. */
  esquiva: 0.07, porAgilidade: 0.24, folga: 1.7, passoDeLado: 3.1, tempo: 0.3, contra: 0.72,
  /** Quem já está trocando golpes às vezes engole um soco e bate de volta sem cambalear. */
  aguenta: 0.3, porCoragem: 0.4,
  /** Quem está à toa a esta distância de uma troca de golpes sai e abre a roda. Um em cada tantos nem se levanta. */
  roda: 1.9, teimoso: 0.22,
  /** Vontade de brigar que cada golpe consome, de quem dá e de quem leva. É o que faz uma briga acabar sem ninguém apagar. */
  gasto: 0.12,
  /** Fechou uma sequência: a chance de achar que já deu o recado. */
  basta: 0.1, porCalma: 0.16,
  /** Quanto do dano de um golpe leve vira trauma. O resto só apaga a pessoa por uns segundos. */
  traumaLeve: 0.5,
  /** Com tanto golpe à mão, só parte das vezes pensa em erguer o outro. */
  agarra: 0.6,
  /** De onde o golpe sai, e o mais perto que dois brigões ficam: a cabeça é larga, e mais perto que isto um some dentro do outro. */
  bate: 1.08, colado: 1.0,
  /** Distância de guarda entre uma troca e outra. */
  guarda: 1.5, passeio: 1.15,
  voadora: { de: 1.45, ate: 2.7, embalo: 5, espera: 7, dano: 7, porForca: 5, forca: 5.3, cai: 0.5, desvia: 0.9 },
  /** Dois ou mais em cima, ou quase apagando: a chance de sair fora. */
  cerco: 0.42, ferido: 0.5, esperaFuga: 5,
  /** No máximo tantos em cima da mesma pessoa. */
  vagas: 2,
} as const;

/** Golpe rápido é a base destes tempos; com o preparo de base tudo demora duas vezes e meia. */
export const tempo = (m: Mundo, base: number) => base * (0.5 + m.ajustes.preparo * 2);
