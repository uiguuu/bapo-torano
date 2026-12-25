import { type Ajustes, AJUSTES_PADRAO } from './parametros.ts';

/** Como cada mapa abre. O que não aparece aqui vale o de AJUSTES_PADRAO. */

/** A ladeira: golpe rápido, a briga toma o bairro e elimina perto da metade, com tiros. */
export const DA_LADEIRA: Readonly<Ajustes> = {
  ...AJUSTES_PADRAO, preparo: 0.25, contagio: 2.6, teimosia: 3, fragilidade: 2, letalidade: 2, perigos: 1, transito: 1, tiroteio: 1,
};
/** A vila: com mil pessoas o contágio da ladeira tomaria o mapa em um minuto. Aqui a briga anda de um lugar para o outro. */
export const DA_VILA: Readonly<Ajustes> = { ...DA_LADEIRA, contagio: 1.25 };
