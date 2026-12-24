import { CORPO } from '../../sim/parametros.ts';

/**
 * Proporções e cores do Bapinho, tiradas das fotos do boneco. Todo modelo usa estas medidas.
 * A escala do desenho é a da foto de frente em pé, com 1,55 de altura. ESCALA leva para o tamanho do jogo.
 */
const ALTURA_MODELO = 1.55;
export const ESCALA = CORPO.altura / ALTURA_MODELO;

export const COR = { pelucia: '#ee52a2', costura: '#d8418f', bochecha: '#c01560', bordado: '#14151b' } as const;

/** Pontos de encaixe das juntas. As poses giram as peças em volta deles. */
export const JUNTA = { cabeca: 1.144, ombroX: 0.215, ombroY: 0.735, quadrilX: 0.107, quadrilY: 0.335, bracoComprimento: 0.48 } as const;

/** Cabeça arredondada e levemente achatada: quase o dobro da largura do tronco, pouco mais de metade da altura. */
export const CAB = { x: 0.452, y: 0.406, z: 0.385, curva: 2.25 } as const;
export const OLHO = { x: 0.178, y: 0.007, w: 0.112, h: 0.264 } as const;
export const BOCHECHA = { x: 0.24, y: -0.125, d: 0.15 } as const;
export const BOCA = { y: -0.2, w: 0.241, h: 0.094 } as const;

export const potencia = (v: number, e: number) => Math.abs(v) ** e;
/** Leva um ponto de uma esfera de raio 1 para a superfície da cabeça. */
export function superficieCabeca(x: number, y: number, z: number): [number, number, number] {
  const s = (potencia(x, CAB.curva) + potencia(y, CAB.curva) + potencia(z, CAB.curva)) ** (-1 / CAB.curva);
  return [x * s * CAB.x, y * s * CAB.y, z * s * CAB.z];
}
/** Profundidade da frente da cabeça em (x, y). É o que faz o rosto acompanhar a curva. */
export const frenteCabeca = (x: number, y: number) =>
  CAB.z * Math.max(0, 1 - potencia(x / CAB.x, CAB.curva) - potencia(y / CAB.y, CAB.curva)) ** (1 / CAB.curva);
