import type { Caso } from './correr-v4.ts';
/** Rodadas do quarteirão que precisam sair idênticas às da versão 4. */
export const CASOS_V4: Caso[] = [
  ...Array.from({ length: 12 }, (_, i): Caso => ({ semente: i + 1, perfil: 'rapido', habitantes: 120, rotas: i % 4 === 3 ? 'novas' : 'natural', limite: 200 })),
  ...[1, 8, 9, 27].map((semente): Caso => ({ semente, perfil: 'intenso', habitantes: 120, rotas: 'natural', limite: 200 })),
  ...[3, 5].map((semente): Caso => ({ semente, perfil: 'medio', habitantes: 146, rotas: 'natural', limite: 200 })),
  { semente: 34, perfil: 'carregado', habitantes: 120, rotas: 'natural', limite: 200 }, { semente: 2, perfil: 'v3', habitantes: 60, rotas: 'novas', limite: 200 },
];
