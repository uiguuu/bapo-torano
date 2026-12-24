import { Celulas } from './celulas.ts';
import type { Limite } from './planta.ts';
import type { Ponto } from './util.ts';

/**
 * A altura do chão. Cada ponto do mapa tem uma só: o andar de cima do bar é um piso alto, a escada é uma rampa curta e a rua é uma rampa comprida.
 * Mapas planos não têm relevo e o chão vale 0.
 */
export interface Piso extends Limite {
  /** Altura no começo do eixo e no fim. Sem ate, é plano. */
  y: number; ate?: number; eixo?: 'x' | 'z';
}
export interface Relevo {
  pisos: readonly Piso[];
  altura: (x: number, z: number) => number;
  /** Quanto sobe por metro, em cada direção. */
  inclinacao: (x: number, z: number) => Ponto;
}

/** Diferença de altura que uma perna vence. Mais que isto é queda ou parede. */
export const DEGRAU = 0.4;
/** Duas pessoas com mais que isto de diferença não se alcançam. */
export const ALCANCE_VERTICAL = 1.1;

const PLANO: Ponto = { x: 0, z: 0 };

/** Vale o primeiro piso da lista que contém o ponto. O último serve para tudo que sobrar. */
export function criarRelevo(pisos: readonly Piso[], limite: Limite = { x0: -30, x1: 30, z0: -30, z1: 30 }): Relevo {
  const perto = new Celulas(pisos, limite, 1);
  const em = (x: number, z: number) => { for (const p of perto.em(x, z)) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p; return pisos[pisos.length - 1]; };
  const subidas = new Map(pisos.map((p) => { const s = p.ate === undefined ? 0 : (p.ate - p.y) / (p.eixo === 'x' ? p.x1 - p.x0 : p.z1 - p.z0); return [p, p.eixo === 'x' ? { x: s, z: 0 } : { x: 0, z: s }]; }));
  return {
    pisos,
    altura: (x, z) => {
      const p = em(x, z); if (p.ate === undefined) return p.y;
      const f = p.eixo === 'x' ? (x - p.x0) / (p.x1 - p.x0) : (z - p.z0) / (p.z1 - p.z0);
      return p.y + (p.ate - p.y) * (f < 0 ? 0 : f > 1 ? 1 : f);
    },
    inclinacao: (x, z) => { const p = em(x, z); return p.ate === undefined ? PLANO : subidas.get(p)!; },
  };
}

const OLHO = 1.25, PASSO = 0.6;
/** O chão deixa ver de um ponto ao outro? Quem está no fundo do bar não enxerga a calçada lá embaixo. */
export function veSobreORelevo(r: Relevo, x0: number, z0: number, x1: number, z1: number): boolean {
  const a = r.altura(x0, z0), b = r.altura(x1, z1);
  if (Math.abs(a - b) < 0.6) return true;
  const dx = x1 - x0, dz = z1 - z0, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / PASSO);
  for (let i = 1; i < n; i++) if (r.altura(x0 + (dx * i) / n, z0 + (dz * i) / n) > a + OLHO + ((b - a) * i) / n) return false;
  return true;
}
