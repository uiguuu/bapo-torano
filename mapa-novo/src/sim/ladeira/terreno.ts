import type { Limite, Ret } from '../planta.ts';
import type { Piso } from '../relevo.ts';
import type { Ponto } from '../util.ts';

/** O morro. Lá em cima ficam a padaria, o largo, o bar, o mirante e a oficina; lá embaixo, o pátio, a praça e o mercadinho. */
export const ALTO = 3.2;
export const LIMITE: Limite = { x0: -23, x1: 23, z0: -8, z1: 25.4 };
/** A ladeira desce entre estes dois x. */
export const DESCE = { de: -13, ate: 5 };
export const ESCADARIA = { x0: 12.3, x1: 15.9, z0: -2.6, meio0: 0, meio1: 1.4, z1: 4.3 };
export const RUA_Z = { z0: 6.6, z1: 12.2 };

const E = ESCADARIA, meio = ALTO / 2, piso = (x0: number, x1: number, z0: number, z1: number, y: number, ate?: number, eixo?: 'x' | 'z'): Piso => ({ x0, x1, z0, z1, y, ate, eixo });
export const PISOS: Piso[] = [
  piso(E.x0, E.x1, E.meio1, E.z1, meio, 0, 'z'), piso(E.x0, E.x1, E.meio0, E.meio1, meio), piso(E.x0, E.x1, E.z0, E.meio0, ALTO, meio, 'z'),
  piso(-30, E.x0, -20, 4.2, ALTO), piso(E.x0, 30, -20, E.z0, ALTO), piso(E.x1, 30, E.z0, 4.2, 0),
  piso(-30, -12, 14.4, 40, ALTO),
  piso(DESCE.de, DESCE.ate, -20, 40, ALTO, 0, 'x'), piso(-60, DESCE.de, -20, 40, ALTO), piso(-60, 60, -60, 60, 0),
];
/** Altura da rua em x. */
export const alturaDaRua = (x: number) => ALTO * Math.min(1, Math.max(0, (DESCE.ate - x) / (DESCE.ate - DESCE.de)));

// ---------------------------------------------------------------- muros de arrimo e guarda-corpos

const TOPO = ALTO - 0.05, PEITORIL = 0.95;
/** Arrimo: quem está embaixo bate nele, quem está em cima anda sobre ele. O que cair em cima escorrega para baixo. */
const arrimo = (x0: number, x1: number, z0: number, z1: number, cai: Ponto): Ret => ({ nome: 'arrimo', x0, x1, z0, z1, base: 0, h: TOPO, tapado: [cai.x >= 0, cai.x <= 0, cai.z >= 0, cai.z <= 0], cai });
const grade = (x0: number, x1: number, z0: number, z1: number, chao: number, cai: Ponto): Ret => ({ nome: 'guarda-corpo', x0, x1, z0, z1, base: 0, h: chao + PEITORIL, tapado: [cai.x >= 0, cai.x <= 0, cai.z >= 0, cai.z <= 0], cai });

const RUA: Ponto = { x: 0, z: 1 }, DIREITA: Ponto = { x: 1, z: 0 };
/** Do lado do pátio, a mureta acompanha a escada em cinco lances. */
const MURETA = ([[E.z0, -1.3, ALTO], [-1.3, 0, 2.4], [0, 1.4, meio], [1.4, 2.8, meio - 0.1], [2.8, 4.2, 0.75]] as const).map(([z0, z1, y]) => grade(E.x1, E.x1 + 0.3, z0, z1, y, DIREITA));
export const ARRIMOS: Ret[] = [
  arrimo(-4.15, 12.3, 4.05, 4.35, RUA), arrimo(12, E.x0, E.z0, 4.2, DIREITA), arrimo(-12.15, -11.85, 14.4, 19.9, DIREITA),
  grade(-10.8, -4.15, 4.05, 4.35, ALTO, RUA), grade(E.x1 + 0.3, 23, E.z0 - 0.15, E.z0 + 0.15, ALTO, RUA), ...MURETA,
];

const fila = (de: number, ate: number, passo: number, z: number): Ponto[] => Array.from({ length: Math.floor((ate - de) / passo + 1.001) }, (_, i) => ({ x: de + i * passo, z }));
/** Embaixo das janelas do bar, do parapeito do largo, do mirante e no meio da escada. */
export const BEIRAIS: Ponto[] = [...fila(-1.8, 11, 1.6, 5.3), ...fila(-9, -5, 1.6, 5.2), ...fila(17.4, 22, 1.5, -1.6), { x: 14.1, z: 0.4 }];
