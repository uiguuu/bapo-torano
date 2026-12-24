import * as T from 'three';
import { deitado, hostil } from '../sim/estados.ts';
import type { Acao, Pessoa } from '../sim/tipos.ts';

/** O que se vê no corpo de quem leva: cada golpe joga o tronco e a cabeça para um lado, com um clarão de um instante. Só visual. */
export interface Tranco { x: number; y: number; /** 1 no contato, 0 quando passou. */ vale: number; claro: number; mao: number }
export const novoTranco = (): Tranco => ({ x: 0, y: 0, vale: 0, claro: 0, mao: 1 });

const DURA = 0.28, CLARAO = 0.075;
export function sacudir(t: Tranco, golpe: Acao, forca: number): void {
  t.vale = 1; t.claro = CLARAO; t.mao = -t.mao; // socos seguidos jogam o rosto de um lado para o outro
  const f = 0.5 + forca * 0.55;
  if (golpe === 'chute' || golpe === 'voadora') { t.x = 0.75 * f; t.y = 0; } // dobra na barriga
  else if (golpe === 'gancho') { t.x = -0.3 * f; t.y = 1.25 * f; }
  else if (golpe === 'contra') { t.x = -0.95 * f; t.y = 0.2; }
  else if (golpe === 'cadeirada') { t.x = 0.7 * f; t.y = 0.4 * t.mao; }
  else if (golpe === 'empurrao') { t.x = -0.6 * f; t.y = 0; }
  else { t.x = -0.4 * f; t.y = 0.7 * f * t.mao; }
}
export function passarTranco(t: Tranco, dt: number): void { t.claro -= dt; const antes = t.vale; t.vale = Math.max(0, t.vale - dt / DURA); const k = antes > 0 ? t.vale / antes : 0; t.x *= k; t.y *= k; }

/** Quem está brigando fica vermelho de raiva. É assim que se separa, de longe, quem briga de quem só olha. */
const RAIVA = new T.Color(1, 0.6, 0.5), CALMO = new T.Color(1, 1, 1), CLARO = new T.Color(1.3, 4.2, 2.1);
export const corDaBriga = (p: Pessoa, t: Tranco): T.Color => (t.claro > 0 ? CLARO : hostil(p) && !deitado(p) ? RAIVA : CALMO);
