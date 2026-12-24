/** O que muda entre um botijão e um carro. Tempos em segundos, distâncias em metros. Só aparência: alcance e dano são da simulação. */
export interface Receita {
  /** Raio da bola de fogo e altura do miolo. */ raio: number; meio: number;
  /** Bolotas de fogo e quanto vivem. */ fogo: number; duraFogo: number;
  /** Rolos de fumaça, quanto vivem e a que altura chegam. */ fumaca: number; duraFumaca: number; sobe: number;
  fagulhas: number; velFagulha: number;
  /** Rampa de cor de cada bolota, do estouro ao carvão. */ rampa: readonly string[];
  /** Fumaça ao nascer e ao sumir. */ fuligem: readonly [string, string];
  /** Tamanho da mancha no chão. */ mancha: number;
  /** Força da luz que cai em quem está perto. */ luz: number;
  pedacos: readonly ('casca' | 'valvula' | 'chapa' | 'capo' | 'roda' | 'vidro')[];
}

/** Botijão: seco, alto e estreito, com a base azul do gás. Some rápido. */
const BOTIJAO: Receita = {
  raio: 1.75, meio: 0.75, fogo: 15, duraFogo: 0.62, fumaca: 9, duraFumaca: 1.25, sobe: 2.3, fagulhas: 20, velFagulha: 8.5,
  rampa: ['#ffffff', '#ffe25a', '#ffb21e', '#ff7414', '#d63a17', '#5a2c26'], fuligem: ['#6b5a55', '#c9bdb2'], mancha: 1.55, luz: 26,
  pedacos: ['casca', 'casca', 'casca', 'valvula'],
};
/** Carro: largo, gordo e sujo de óleo, com capô, porta e roda voando e um cogumelo de fumaça escura. */
const CARRO: Receita = {
  raio: 2.55, meio: 0.95, fogo: 24, duraFogo: 0.95, fumaca: 17, duraFumaca: 1.8, sobe: 3.5, fagulhas: 34, velFagulha: 9.5,
  rampa: ['#ffffff', '#ffd94a', '#ff9c18', '#f4581a', '#b52a14', '#3a201e'], fuligem: ['#3b2f2f', '#b5a79d'], mancha: 2.5, luz: 44,
  pedacos: ['capo', 'chapa', 'chapa', 'roda', 'roda', 'vidro', 'vidro', 'vidro', 'chapa'],
};
export const receita = (carro: boolean): Receita => (carro ? CARRO : BOTIJAO);

/** Instantes em segundos, iguais para os dois: o miolo acende num quadro, a bola abre em menos de dois décimos, e só então a fumaça aparece. */
export const TEMPO = { miolo: 0.2, abre: 0.17, fumacaEntra: 0.2, onda: 0.34, poeira: 0.75, luz: 0.42, pedaco: 16, some: 2 } as const;
/** Tetos da cena inteira. Uma sequência de estouros troca o mais velho pelo novo em vez de crescer. */
export const TETO = { bolotas: 150, rolos: 110, fagulhas: 150, pedacos: 48, manchas: 32, ondas: 10 } as const;
