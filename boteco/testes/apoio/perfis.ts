import { type Ajustes, AJUSTES_PADRAO } from '../../src/sim/parametros.ts';

/** Conjuntos de ajustes para testar a ladeira em ritmos diferentes, todos sem tiros. O jogo abre com DA_LADEIRA, que é o intenso com tiros. */
const PERFIS = {
  /** O golpe sai quase na hora. */
  rapido: { preparo: 0.25, perigos: 1, transito: 1 },
  /** Golpe rápido, e a briga puxa mais gente. */
  medio: { preparo: 0.25, contagio: 1.6, teimosia: 1.6, fragilidade: 1.3, letalidade: 1.2, perigos: 1, transito: 1 },
  /** Golpe rápido, a briga toma o bairro e elimina perto da metade. */
  intenso: { preparo: 0.25, contagio: 2.6, teimosia: 3, fragilidade: 2, letalidade: 2, perigos: 1, transito: 1 },
  /** Uma espera maior antes de acertar. */
  carregado: { perigos: 1, transito: 1 },
} satisfies Record<string, Partial<Ajustes>>;
export type Perfil = keyof typeof PERFIS;
export const doPerfil = (id: Perfil): Ajustes => ({ ...AJUSTES_PADRAO, ...PERFIS[id] });
