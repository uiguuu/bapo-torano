import type { TipoObjeto } from '../sim/tipos.ts';

/** Como a tela fala de cada tipo de objeto. O que ele faz está em sim/objetos/fichas.ts, e o desenho em cena/objetos.ts. */
export interface Falas {
  /** Por que alguém foi atrás de outro: "Atrás de Fulano: levou uma cadeirada". */
  motivo: string;
  /** "Beltrano levou … Fulano", com a preposição. */
  levou: string;
  /** Do que morreu, com e sem culpado. */
  morte: [comAutor: string, semAutor: string];
  /** Tropeçou no que alguém deixou no caminho. null para o que não faz tropeçar. */
  tropeco: string | null;
}

export const FALAS: Readonly<Record<TipoObjeto, Falas>> = {
  mesa: {
    motivo: 'perdeu a mesa', levou: 'uma mesa em cima, virada por',
    morte: ['Mesa virada por', 'Mesa virada'], tropeco: null,
  },
  cadeira: {
    motivo: 'levou uma cadeirada', levou: 'uma cadeirada de',
    morte: ['Cadeirada de', 'Cadeirada'], tropeco: 'Tropeçou na cadeira largada por',
  },
  halter: {
    motivo: 'foi atingido por um halter', levou: 'um halter arremessado por',
    morte: ['Halter arremessado por', 'Atingido por um halter'], tropeco: 'Tropeçou no halter largado por',
  },
  garrafa: {
    motivo: 'levou uma garrafada', levou: 'uma garrafada de',
    morte: ['Garrafada de', 'Garrafada'], tropeco: null,
  },
};

const campo = <C extends keyof Falas>(c: C) => Object.fromEntries(Object.entries(FALAS).map(([t, f]) => [t, f[c]])) as Record<TipoObjeto, Falas[C]>;
export const MOTIVO_DO_OBJETO = campo('motivo');
export const LEVOU_O_OBJETO = campo('levou');
export const MORTE_POR_OBJETO = campo('morte');
