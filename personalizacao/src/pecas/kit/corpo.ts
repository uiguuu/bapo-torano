import type * as T from 'three';
import { JUNTA } from '../../original/cena/modelos/medidas.ts';
import { type Anel, aneis } from './formas.ts';

/**
 * Os mesmos anéis do corpo low poly, em facetado.ts. A roupa é o anel do corpo com folga, na mesma quantidade de lados,
 * por isso cada faceta da roupa fica paralela à da pele. O teste do corpo acusa se o jogo mudar estes números.
 */
export const LADOS = { tronco: 8, braco: 6, perna: 6, pe: 8 } as const;
const FIM = -JUNTA.bracoComprimento;
export const TRONCO: Anel[] = [[0.292, 0.15, 0.145], [0.36, 0.232, 0.226], [0.52, 0.24, 0.234], [0.8, 0.212, 0.203]];
export const BRACO: Anel[] = [[FIM, 0.07, 0.035, 0.016], [FIM + 0.06, 0.128, 0.068, 0.012], [FIM + 0.14, 0.116, 0.074, 0.004], [FIM + 0.24, 0.08, 0.07], [0.03, 0.058, 0.054]];
export const PERNA: Anel[] = [[-0.2, 0.084, 0.09], [0.03, 0.078, 0.08]];
export const PE: Anel[] = [[-0.335, 0.1, 0.135, 0, 0.052], [-0.235, 0.126, 0.172, 0, 0.056], [-0.12, 0.085, 0.112, 0, 0.034], [-0.085, 0.03, 0.04, 0, 0.02]];

/** De dentro para fora: calça, camisa, casaco e o que vai por cima de tudo. */
export const FOLGA = { calca: 0.012, camisa: 0.026, casaco: 0.036, extra: 0.052 } as const;

/** Corte do corpo na altura y, com folga. Entre dois anéis, segue a mesma reta da faceta. */
export function corte(corpo: readonly Anel[], y: number, folga = 0, lado = 1): Anel {
  let i = 1; while (i < corpo.length - 1 && y > corpo[i][0]) i++;
  const a = corpo[i - 1], b = corpo[i], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), m = (k: 1 | 2 | 3 | 4) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t;
  return [y, m(1) + folga, m(2) + folga, m(3) * lado, m(4)];
}
/** Alturas que faltam para a roupa dobrar exatamente onde o corpo dobra. */
export function dobras(corpo: readonly Anel[], de: number, ate: number): number[] { return [de, ...corpo.map((a) => a[0]).filter((y) => y > de + 0.012 && y < ate - 0.012), ate]; }

export interface Tecido { de: number; ate: number; folga: number; /** Quanto a barra abre além da folga. */ abre?: number; /** Alturas extras, para listras e barras. */ cortes?: number[] }
/** Tubo de tecido em volta de uma parte do corpo, com a barra dobrada para dentro. Devolve também as alturas, para pintar por andar: o andar 0 é a dobra. */
export function tecido(corpo: readonly Anel[], lados: number, o: Tecido, lado = 1, tampa = false): { g: T.BufferGeometry; ys: number[] } {
  const ys = [...new Set([...dobras(corpo, o.de, o.ate), ...(o.cortes ?? [])])].sort((a, b) => a - b), alto = o.ate - o.de;
  const lista = ys.map((y) => corte(corpo, y, o.folga + (o.abre ?? 0) * (1 - (y - o.de) / alto), lado));
  return { g: aneis([corte(corpo, o.de, -0.004, lado), ...lista], lados, { cima: tampa }), ys };
}
/** Meia profundidade da face da frente do tronco na altura y. É onde vão botões, bolsos e gravata. */
export function peito(y: number, folga: number): number { return corte(TRONCO, y, folga)[2] * Math.cos(Math.PI / LADOS.tronco); }
