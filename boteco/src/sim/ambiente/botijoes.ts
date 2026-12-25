import { calmo, consciente, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { DT, EXPLOSAO } from '../parametros.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { dist, hyp } from '../util.ts';
import { empurradaPor } from '../regras/corpo.ts';
import { fugir } from '../regras/fuga.ts';
import { explodir } from './explosao.ts';

/** Botijões de cozinha. Uma pancada forte faz chiar e pular; pouco depois, explode. Quem está perto e percebe, corre. */
export interface Botijao {
  x: number; y: number; z: number; estado: 'inteiro' | 'vazando' | 'explodiu';
  /** Quem deu a pancada, ou -1. */
  autor: number;
  tEstoura: number
}
export const RAIO_BOTIJAO = 0.22;

export function bater(m: Mundo, b: Botijao, autor: number, forca: number): void {
  if (b.estado !== 'inteiro' || forca < EXPLOSAO.pancada) return;
  b.estado = 'vazando'; b.autor = autor; b.tEstoura = m.t + m.rng.entre(...EXPLOSAO.pavio);
  m.evento('vazou', autor, -1, { x: b.x, y: b.y + 0.5, z: b.z, forca, credito: autor });
}

/** Corpo ou objeto encostando num botijão: empurra para fora e conta a pancada. Devolve true se encostou. */
export function botijaoNoCaminho(m: Mundo, c: { x: number; z: number; raio: number }, y: number, vx: number, vz: number, autor: number): boolean {
  let tocou = false;
  for (const b of m.botijoes) {
    if (b.estado === 'explodiu' || y - b.y > 0.75 || b.y - y > 1) continue;
    const dx = c.x - b.x, dz = c.z - b.z, r = c.raio + RAIO_BOTIJAO, d = hyp(dx, dz);
    if (d >= r) continue;
    const nx = d > 1e-6 ? dx / d : 0, nz = d > 1e-6 ? dz / d : 1;
    c.x = b.x + nx * r; c.z = b.z + nz * r; tocou = true;
    bater(m, b, autor, -(vx * nx + vz * nz));
  }
  return tocou;
}
/** Há muito empurrão no ar: um corpo amortece a pancada no botijão, senão a rodada viraria uma fila de explosões. */
const AMORTECE = 0.62;
export const pessoaNoBotijao = (m: Mundo, p: Pessoa) => {
  if (!m.botijoes.length) return; botijaoNoCaminho(m, p, p.y, p.kx * AMORTECE, p.kz * AMORTECE, empurradaPor(m, p));
};
export function objetoNoBotijao(m: Mundo, o: Objeto): boolean {
  if (!m.botijoes.length) return false;
  const passa = FICHAS[o.tipo].noBotijao;
  if (!botijaoNoCaminho(m, o, o.y, o.vx * passa, o.vz * passa, o.autor)) return false;
  o.vx *= -0.3; o.vz *= -0.3;
  return true;
}

export function cuidarDosBotijoes(m: Mundo): void {
  for (const b of m.botijoes) {
    if (b.estado !== 'vazando') continue;
    if (m.t >= b.tEstoura) { b.estado = 'explodiu'; explodir(m, b.x, b.z, b.autor, EXPLOSAO.raio); continue; }
    if (m.tick % 15 !== 0) continue;
    for (const p of m.pessoas) { // o chiado assusta quem está perto e ainda manda nas próprias pernas
      if (!consciente(p) || noAr(p) || !(calmo(p) || p.estado === 'discutindo') || dist(p, b) > EXPLOSAO.raio + 0.6 || !m.planta.enxerga(p.x, p.z, b.x, b.z))
        continue;
      if (m.rng.chance(EXPLOSAO.susto * DT * 15)) fugirDoPerigo(m, p, b);
    }
  }
}

/** Corre para longe de um ponto. Quem não sabe de quem é a culpa foge do lugar. */
export function fugirDoPerigo(m: Mundo, p: Pessoa, b: { x: number; z: number; autor: number }): void {
  fugir(m, p, b.autor >= 0 && b.autor !== p.id ? b.autor : -1, b);
}
