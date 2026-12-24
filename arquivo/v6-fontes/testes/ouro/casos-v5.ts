import type { CasoV5 } from './correr-v5.ts';
/** Rodadas da ladeira que precisam sair idênticas às da versão 5, com e sem tiros. */
export const CASOS_V5: CasoV5[] = [
  ...[1, 2, 5, 8].map((semente): CasoV5 => ({ semente, perfil: 'rapido', tiros: 0 })), ...[10, 27, 79].map((semente): CasoV5 => ({ semente, perfil: 'medio', tiros: 0 })), ...[22, 3].map((semente): CasoV5 => ({ semente, perfil: 'intenso', tiros: 0 })),
  ...[1, 4, 7, 12, 15, 22, 31].map((semente): CasoV5 => ({ semente, perfil: 'intenso', tiros: 1 })), { semente: 88, perfil: 'intenso', tiros: 0, ensaio: 'janela' }, { semente: 1, perfil: 'intenso', tiros: 0, ensaio: 'escada' },
];
