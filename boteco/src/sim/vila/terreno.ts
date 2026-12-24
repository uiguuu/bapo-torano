import type { Limite, Ret } from '../planta.ts';
import type { Piso } from '../relevo.ts';
import { criarRelevo } from '../relevo.ts';
import type { Ponto } from '../util.ts';

/**
 * O chão da Vila São Jorge. Em cima (ALTO) ficam a igreja, o mercado, a escola de samba, o bar e a academia; embaixo, o cinema, a praça, o hospital e a avenida de trás.
 * A Avenida de Cima desce da esquerda para a direita como a da Ladeira; a Avenida de Baixo é plana e corre 24,3 m mais perto da câmera.
 */
export const ALTO = 3.2, MEIO = ALTO / 2;
export const LIMITE: Limite = { x0: -44, x1: 44, z0: -27, z1: 53 };
/** Entre estes dois x a avenida, as calçadas e a feira descem. */
export const DESCE = { de: -26, ate: -8 };
/** A Rua de Cima também desce, no fundo, para chegar ao cinema. */
export const LADEIRINHA = { de: 17, ate: 27, z0: -10, z1: -5.05 };
/** De uma avenida à outra. A segunda repete a primeira, deslocada. */
export const AVENIDA = 24.3;
export const RUA_Z = { z0: 6.6, z1: 12.2 }, RUA2_Z = { z0: RUA_Z.z0 + AVENIDA, z1: RUA_Z.z1 + AVENIDA };
/** Calçadas: norte e sul de cada avenida. */
export const N1 = 4.2, S1 = 14.5, N2 = 28.5, S2 = 38.9;
export interface Escada { x0: number; x1: number; z0: number; meio0: number; meio1: number; z1: number }
export const ESCADA1: Escada = { x0: 13.3, x1: 16.9, z0: -2.6, meio0: 0, meio1: 1.4, z1: 4.3 };
export const ESCADA2: Escada = { x0: -29.2, x1: -25.5, z0: 21.5, meio0: 24.2, meio1: 25.6, z1: 28.5 };
/** O coreto da praça: um degrau acima do chão. */
export const CORETO = { x0: -2, x1: 2.6, z0: 18.4, z1: 22, y: 0.32 };

const F = 90, piso = (x0: number, x1: number, z0: number, z1: number, y: number, ate?: number, eixo?: 'x' | 'z'): Piso => ({ x0, x1, z0, z1, y, ate, eixo });
const escada = (e: Escada): Piso[] => [piso(e.x0, e.x1, e.meio1, e.z1, MEIO, 0, 'z'), piso(e.x0, e.x1, e.meio0, e.meio1, MEIO), piso(e.x0, e.x1, e.z0, e.meio0, ALTO, MEIO, 'z')];
export const PISOS: Piso[] = [
  ...escada(ESCADA1), ...escada(ESCADA2), piso(CORETO.x0, CORETO.x1, CORETO.z0, CORETO.z1, CORETO.y),
  piso(LADEIRINHA.de, LADEIRINHA.ate, -F, LADEIRINHA.z1, ALTO, 0, 'x'), piso(-F, ESCADA1.x0, -F, N1, ALTO), piso(ESCADA1.x0, LADEIRINHA.de, -F, ESCADA1.z0, ALTO), piso(ESCADA1.x0, F, -F, N1, 0),
  piso(-F, F, N2, F, 0), piso(-F, ESCADA2.x1, 14.4, N2, ALTO), piso(DESCE.de, DESCE.ate, -F, F, ALTO, 0, 'x'), piso(-F, DESCE.de, -F, F, ALTO), piso(-F, F, -F, F, 0),
];
export const RELEVO = criarRelevo(PISOS, LIMITE);
/** Altura das avenidas em x. A de baixo é sempre 0. */
const naDescida = (x: number) => ALTO * Math.min(1, Math.max(0, (DESCE.ate - x) / (DESCE.ate - DESCE.de)));

// ---------------------------------------------------------------- arrimos e guarda-corpos

const TOPO = ALTO - 0.05, PEITORIL = 0.95;
const lados = (cai: Ponto) => ({ tapado: [cai.x >= 0, cai.x <= 0, cai.z >= 0, cai.z <= 0] as const, cai });
/** Quem está embaixo bate nele; quem está em cima anda por cima. O que cair em cima escorrega para baixo. */
const arrimo = (x0: number, x1: number, z0: number, z1: number, cai: Ponto): Ret => ({ nome: 'arrimo', x0, x1, z0, z1, base: 0, h: TOPO, ...lados(cai) });
const grade = (x0: number, x1: number, z0: number, z1: number, chao: number, cai: Ponto): Ret => ({ nome: 'guarda-corpo', x0, x1, z0, z1, base: 0, h: chao + PEITORIL, ...lados(cai) });
const FRENTE: Ponto = { x: 0, z: 1 }, DIREITA: Ponto = { x: 1, z: 0 }, ESQUERDA: Ponto = { x: -1, z: 0 };
/** Guarda-corpo em lances que acompanham uma descida para a direita. */
const lances = (x0: number, x1: number, z: number, n: number, chao: (x: number) => number): Ret[] => Array.from({ length: n }, (_, i) => { const w = (x1 - x0) / n, x = x0 + i * w; return grade(x, x + w, z - 0.15, z + 0.15, chao(x), FRENTE); });
const mureta = (e: Escada, x: number, cai: Ponto): Ret[] => ([[e.z0, e.z0 + 1.3, ALTO], [e.z0 + 1.3, e.meio0, 2.4], [e.meio0, e.meio1, MEIO], [e.meio1, e.meio1 + 1.4, MEIO - 0.1], [e.meio1 + 1.4, e.z1 - 0.1, 0.75]] as const).map(([z0, z1, y]) => grade(x, x + 0.3, z0, z1, y, cai));
export const ARRIMOS: Ret[] = [
  // terraço de cima, visto da avenida: largo da igreja, barbearia, beco e bar
  grade(-25.6, -16, 4.05, 4.35, ALTO, FRENTE), arrimo(-16, -7, 4.05, 4.35, FRENTE), grade(-7, -4.6, 4.05, 4.35, ALTO, FRENTE), arrimo(-4.6, 11.2, 4.05, 4.35, FRENTE), grade(11.2, ESCADA1.x0, 4.05, 4.35, ALTO, FRENTE),
  grade(13, ESCADA1.x0, ESCADA1.z0, 4.05, ALTO, DIREITA), ...mureta(ESCADA1, ESCADA1.x1, DIREITA), grade(ESCADA1.x1, ESCADA1.x1 + 0.3, -5.05, ESCADA1.z0, ALTO, DIREITA),
  ...lances(ESCADA1.x1 + 0.3, 26.6, -5.05, 5, (x) => RELEVO.altura(x, -5.2)),
  // platô da academia e a feira, vistos da avenida de baixo
  arrimo(-44.5, -29.5, 28.35, 28.65, FRENTE), arrimo(-29.5, ESCADA2.x0, ESCADA2.z0, 28.65, DIREITA), grade(ESCADA2.x1, ESCADA2.x1 + 0.3, ESCADA2.z0, 28.5, ALTO - 0.1, ESQUERDA),
  ...lances(ESCADA2.x1 + 0.3, -10, 28.5, 6, naDescida),
];

const fila = (de: number, ate: number, passo: number, z: number): Ponto[] => Array.from({ length: Math.floor((ate - de) / passo + 1.001) }, (_, i) => ({ x: de + i * passo, z }));
/** Embaixo das janelas e dos parapeitos, onde a queda vale a pena, e no meio das escadas. */
export const BEIRAIS: Ponto[] = [...fila(-19, -15.8, 1.6, 5.3), ...fila(-15, -8, 1.6, 5.3), ...fila(-6.4, -5, 1.4, 5.3), ...fila(-3.2, 12.4, 1.6, 5.3), ...fila(19.2, 22.2, 1.5, -3.8), ...fila(-42, -31, 1.7, 29.7), ...fila(-24, -17, 1.6, 29.6), { x: 15.1, z: 0.7 }, { x: -27.3, z: 24.9 }];
