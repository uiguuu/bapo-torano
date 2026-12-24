import type { Caso } from './correr.ts';
/** Rodadas do boteco e do pátio que precisam sair idênticas às da versão 3. */
export const CASOS: Caso[] = [
  ...[...Array.from({ length: 40 }, (_, i) => i + 1), 200, 212].map((semente): Caso => ({ tipo: 'boteco', semente, limite: 300 })),
  { tipo: 'boteco', semente: 8, ajustes: { agressividade: 1.8, agarrao: 3 }, limite: 200 },
  { tipo: 'boteco', semente: 21, ajustes: { forca: 2, coragem: 0.4, arremesso: 2.5 }, limite: 200 },
  { tipo: 'boteco', semente: 3, ajustes: { gravidade: 0.4, desmaio: 2, letalidade: 0 }, limite: 200 },
  { tipo: 'patio', semente: 4, habitantes: 104, limite: 60 }, { tipo: 'patio', semente: 8, habitantes: 250, limite: 30 },
];
