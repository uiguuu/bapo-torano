import { Molde } from './malha.ts';
import { JUNTA } from './modelos/medidas.ts';

/** O que aparece na mão de alguém sem ser objeto da simulação. A origem é a junta do ombro. */

export const MAO = -JUNTA.bracoComprimento;
export const geoCopo = () => new Molde().tubo('#f7b733', 0.055, 0.047, 0.13, 0, MAO + 0.06, 0.1, Math.PI / 2)
  .tubo('#fffaf0', 0.057, 0.057, 0.04, 0, MAO + 0.06, 0.18, Math.PI / 2).geometria();
/** Trabuco de brinquedo: curto, gordo e com a boca laranja. O cano sai na direção do braço. */
export const geoTrabuco = () => new Molde().tubo('#3a6ea8', 0.05, 0.06, 0.3, 0, MAO - 0.14, 0.05)
  .tubo('#ff8a1f', 0.1, 0.06, 0.1, 0, MAO - 0.32, 0.05).caixa('#8c5a2b', 0.07, 0.1, 0.18, 0, MAO + 0.02, -0.02).geometria();
export const geoTaco = () => new Molde().tubo('#d9a35c', 0.013, 0.028, 1.35, 0, MAO + 0.06, 0.35, Math.PI / 2 - 0.25, 0, 0, 8).geometria();
