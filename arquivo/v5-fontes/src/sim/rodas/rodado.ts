import type { Mundo } from '../mundo.ts';
import type { Pessoa } from '../tipos.ts';
import { cosseno, sen } from '../contas.ts';
import { dist } from '../util.ts';

/**
 * Coisas com rodas: a cadeira de rodas, que tem dono e leva gente, e o carrinho de compras. A física é a mesma para as duas.
 * Aqui ficam os dados e quem começa com quem. Movimento em movimento.ts, pancadas em batidas.ts e o que as pessoas fazem com elas em gente.ts.
 */
export type TipoRodado = 'cadeira' | 'carrinho';
export interface Rodado {
  id: number; tipo: TipoRodado;
  x: number; y: number; z: number; px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  dir: number; pdir: number;
  estado: 'pe' | 'tombado' | 'voando';
  /** 0 de pé, 1 deitado de lado. Rolando no ar, passa disso. */
  tomb: number; ptomb: number;
  /** Quem está sentado, quem empurra e de quem é. -1 é ninguém. */
  ocupante: number; empurrador: number; dono: number;
  /** Com o freio puxado não desce sozinha. */
  travada: boolean;
  /** Quem fez a coisa disparar, até ela parar. */
  autor: number;
  /** Quando ficou sem ninguém segurando. */
  tSolta: number;
  /** Última pancada em cada pessoa. */
  tocou: Record<number, number>;
}
/** Onde uma dessas coisas começa. Cadeira sempre começa com alguém; acompanhada: um amigo empurra. */
export interface VagaDeRodado { tipo: TipoRodado; x: number; z: number; dir: number; acompanhada?: boolean }

/** O que cada pessoa tem a ver com as rodas: em qual está, qual empurra, qual foi buscar, qual é sua e de quem ela cuida. */
export interface Vinculo { em: number; empurra: number; quer: number; dona: number; cuida: number }
export const semRodas = (): Vinculo => ({ em: -1, empurra: -1, quer: -1, dona: -1, cuida: -1 });

export const RODAS = {
  /** Contorno contra gente e contra parede. Contra parede é menor para caber onde cabe uma pessoa. */
  raio: 0.38, raioFixo: 0.3,
  /** Distância de quem empurra até o centro. */
  braco: 0.68,
  /** Descida, atrito de rolar, freio de mão e força de quem toca a própria cadeira. */
  puxa: 0.8, atrito: 0.32, freio: 2.3, impulso: 3.2, desvio: 2.4,
  maxima: 9.5,
  /** Velocidade de contato que derruba uma pessoa, que tomba a coisa e que vira uma mesa. */
  derruba: 2.6, tomba: 3.4, vira: 2,
  dano: 5, danoPorVelocidade: 3.4,
  /** Empurrão de quem usa a coisa como arma. */
  arma: 5, armaPorForca: 2.2, alcance: 1.3, chance: 0.4,
  /** Quem anda sem a própria cadeira vai devagar. */
  semCadeira: 0.45,
} as const;

const novo = (m: Mundo, id: number, v: VagaDeRodado): Rodado => ({
  id, tipo: v.tipo, x: v.x, y: m.chao(v.x, v.z), z: v.z, px: v.x, py: m.chao(v.x, v.z), pz: v.z, vx: 0, vy: 0, vz: 0, dir: v.dir, pdir: v.dir,
  estado: 'pe', tomb: 0, ptomb: 0, ocupante: -1, empurrador: -1, dono: -1, travada: true, autor: -1, tSolta: -9, tocou: {},
});

/** Monta as coisas e escolhe quem começa com elas: quem estiver mais perto, de pé e sem compromisso. */
export function criarRodados(m: Mundo, vagas: readonly VagaDeRodado[]): Rodado[] {
  const livre = (p: Pessoa) => p.papel === 'morador' && p.sentadoEm < 0 && p.rodas.em < 0 && p.rodas.empurra < 0;
  const perto = (v: VagaDeRodado) => m.pessoas.filter(livre).reduce<Pessoa | null>((q, p) => (!q || dist(p, v) < dist(q, v) ? p : q), null);
  return vagas.map((v, id) => {
    const r = novo(m, id, v); if (v.tipo !== 'cadeira') return r;
    const dono = perto(v); if (!dono) return r;
    r.dono = r.ocupante = dono.id; dono.rodas.em = dono.rodas.dona = id; por(m, dono, v.x, v.z, v.dir);
    const amigo = v.acompanhada ? perto(v) : null;
    if (amigo) { r.empurrador = amigo.id; amigo.rodas.empurra = amigo.rodas.cuida = id; amigo.grupo = dono.grupo; por(m, amigo, v.x - sen(v.dir) * RODAS.braco, v.z - cosseno(v.dir) * RODAS.braco, v.dir); }
    return r;
  });
}
export function por(m: Mundo, p: Pessoa, x: number, z: number, dir: number): void {
  p.x = p.px = x; p.z = p.pz = z; p.y = p.py = m.chao(x, z); p.dir = p.pdir = p.dirAlvo = dir; p.destX = x; p.destZ = z; p.parada = -1;
}
