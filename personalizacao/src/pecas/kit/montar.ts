import type * as T from 'three';
import type { Aperto, Encaixe, Parte, Peca } from '../tipos.ts';
import { inclinado, raioEm } from './cabeca.ts';
import { Costura } from './costura.ts';

/** Atalhos para escrever o catálogo sem repetir cerimônia. */
export function peca(encaixe: Encaixe, id: string, nome: string, cores: Record<string, string>, partes: Parte[], resto: Partial<Peca> = {}): Peca {
  return { id: `${encaixe}.${id}`, nome, encaixe, cores: Object.entries(cores).map(([n, valor]) => ({ nome: n, valor })), partes, ...resto };
}
const coser = (fazer: (c: Costura) => void) => (): T.BufferGeometry => { const c = new Costura(); fazer(c); return c.geometria(); };
export const naCabecaParte = (fazer: (c: Costura) => void): Parte => ({ junta: 'cabeca', criar: coser(fazer) });
export const noTronco = (fazer: (c: Costura) => void): Parte => ({ junta: 'tronco', criar: coser(fazer) });
export const noQuadril = (fazer: (c: Costura) => void): Parte => ({ junta: 'quadril', criar: coser(fazer) });
export const nasPernas = (fazer: (c: Costura) => void): Parte => ({ junta: 'pernas', criar: coser(fazer) });
export const nosBracos = (fazer: (c: Costura, lado: 1 | -1) => void): Parte => ({ junta: 'bracos', criar: (lado) => { const c = new Costura(); fazer(c, lado); return c.geometria(); } });

/** Chapéu desenhado em pé, com y = 0 na linha da testa. rx e rz são os raios que já abraçam a cabeça ali. Depois inclina e vai para o lugar. */
export function chapeu(id: string, nome: string, cores: Record<string, string>, aperta: Aperto, fazer: (c: Costura, rx: number, rz: number) => void): Peca {
  const { y, rx: giro } = inclinado(aperta);
  return peca('chapeu', id, nome, cores, [{ junta: 'cabeca', criar: () => {
    const c = new Costura(), [rx, rz] = raioEm(y, 0.056); fazer(c, rx, rz);
    return c.geometria().rotateX(giro).translate(0, y, 0);
  } }], { aperta });
}
