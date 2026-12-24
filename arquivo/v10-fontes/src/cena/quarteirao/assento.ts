import * as T from 'three';
import type { Carro } from '../../sim/ambiente/carro.ts';
import type { Mundo } from '../../sim/mundo.ts';
import { difAng } from '../../sim/util.ts';
import { BANCO, LUGARES } from '../../sim/volante/lugares.ts';

/** Onde o carro está desenhado neste quadro, com a rampa da rua e o giro da capotagem. O carro e quem está dentro usam a mesma conta, então ninguém escorrega do banco. */

export const MEIO = 0.8;
const FRENTE = 1.2, QUARTO = Math.PI / 2;
/** O giro do capotamento visto com peso: custa a passar da quina e despenca para o lado seguinte. Coincide com o da simulação sempre que um lado está no chão. */
export function pesar(tomb: number): number { const q = tomb / QUARTO, n = Math.round(q), u = q - n; return (n + Math.sign(u) * 0.5 * (1 - Math.pow(Math.max(0, 1 - 2 * Math.abs(u)), 1.7))) * QUARTO; }

export function situar(m: Mundo, c: Carro, k: number, lugar: T.Vector3, giro: T.Euler): void {
  const dir = c.pdir + difAng(c.dir, c.pdir) * k, x = c.px + (c.x - c.px) * k, z = c.pz + (c.z - c.pz) * k, fx = Math.sin(dir) * FRENTE, fz = Math.cos(dir) * FRENTE;
  const nariz = m.chao(x + fx, z + fz), rabo = m.chao(x - fx, z - fz), desnivel = Math.abs(nariz - rabo) < 1.2 ? nariz - rabo : 0; // com uma roda na beirada do barranco, não fica em pé
  lugar.set(x, c.py + (c.y - c.py) * k, z); giro.set(0, dir - QUARTO, Math.atan2(desnivel, FRENTE * 2), 'YZX');
}
/** Tremidinha do motor, igual para lataria e ocupantes. */
export const motor = (m: Mundo, c: Carro) => (c.estado === 'parado' && c.tEstoura < Infinity ? Math.sin(m.t * 40) * 0.02 : c.estado === 'andando' ? Math.sin(m.t * 30) * 0.006 : 0);
export const alturaDoEixo = (tomb: number) => MEIO * (Math.abs(Math.cos(tomb)) + Math.abs(Math.sin(tomb)));

const EU = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), X = new T.Vector3(1, 0, 0), VIRADO = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), QUARTO);
/** Põe a raiz de um boneco no banco. */
export function sentarNoCarro(m: Mundo, c: Carro, banco: number, k: number, raiz: T.Object3D): void {
  const tomb = pesar(c.ptomb + (c.tomb - c.ptomb) * k), l = LUGARES[banco]; situar(m, c, k, raiz.position, EU);
  raiz.quaternion.setFromEuler(EU); V.set(0, alturaDoEixo(tomb) + motor(m, c), 0).applyQuaternion(raiz.quaternion); raiz.position.add(V);
  raiz.quaternion.multiply(Q.setFromAxisAngle(X, tomb)); V.set(l.f, BANCO - MEIO, l.l).applyQuaternion(raiz.quaternion); raiz.position.add(V); raiz.quaternion.multiply(VIRADO);
}
