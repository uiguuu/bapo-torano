import { BEBER, defronte, type Feito, seixo, VER } from './comida.ts';
import { type Obreiro, PARA_D, PARA_E, PARA_NOBRE, ret } from './obreiro.ts';
import type { DoBar } from './tipos.ts';

/** Quantos lugares o elenco precisa em cada uma das oito mesas. */
const LUGARES = [3, 2, 3, 3, 2, 2, 2, 2];

/** O bar do elenco: balcão com o dono atrás, sinuca, jukebox, geladeira, TV e oito mesas. A simulação espera o balcão sempre ao fundo. */
export function bar(o: Obreiro): Feito & { bar: DoBar } {
  const { r, C, F } = o; o.abrir({ portas: o.pedido.saidas?.length ? 0 : 1 });
  const esq = r.chance(0.6), m = (u: number) => (esq ? u : C - u), faixa = (a: number, b: number): [number, number] => (esq ? [a, b] : [C - b, C - a]);
  const l = r.entre(5.8, 7.6), [b0, b1] = faixa(0, l); o.por('balcao-bar', ret(b0, b1, 1.25, 1.95), 1.05); for (let i = 0; i < 6; i++) o.garrafas.push({ x: b0 + ((i + 0.5) / 6) * l, z: 1.72 }); o.tapete('prateleira-bar', ret(b0 + 0.2, b1 - 0.4, 0, 0.3));
  let u = l + r.entre(1.15, 1.6); const gw = r.entre(1.4, 1.9), [g0, g1] = faixa(u, u + gw); o.por('geladeira-bar', ret(g0, g1, 0, 0.8), o.teto('N', 1.95)); u += gw + r.entre(0.75, 1.1); if (r.chance(0.8)) o.botijoes.push({ x: m(l - 0.35), z: 0.3 });
  const su = Math.min(C - 3.35, u + r.entre(0, 0.5)), sv = r.entre(1.15, 1.8), [s0, s1] = faixa(su, su + 2.5); o.por('sinuca', ret(s0, s1, sv, sv + 1.35), 0.82); o.reservas.push(ret(s0 - 0.75, s1 + 0.75, sv - 0.7, sv + 2.05));
  const mu = (s0 + s1) / 2, tv = m(Math.min(C - 1.2, su + 1.2)), jv = r.entre(4.2, Math.max(4.4, F - 2.4)), naEsq = r.chance(0.5), juke = o.encostar('jukebox', 1, 0.7, 1.5, naEsq ? ['E', 'D'] : ['D', 'E'], { de: 0.4 }); o.tapete('tv', ret(tv - 0.9, tv + 0.9, 0, 0.15));
  for (let i = 0; i < 5 && o.mesas.length < 8; i++) o.porMesas(seixo(o, 2.4, 0.1), 8 - o.mesas.length, [3], 2.4); o.mesas.forEach((q, i) => { q.lugares = LUGARES[i]; delete q.garrafas; });
  const meio = juke ? { x: (juke.x0 + juke.x1) / 2, z: (juke.z0 + juke.z1) / 2 } : { x: C / 2, z: jv }, doJuke = juke && meio.x < C / 2 ? 1 : -1; if (r.chance(0.6)) o.encostar('vaso', 0.5, 0.5, 0.9, ['E', 'D', 'L'], { de: 0.4 });
  for (const f of [0.25, 0.5, 0.75]) o.parada(C * f, F - 0.45, 0, BEBER); defronte(o, juke, VER);
  return {
    equipe: 0, estilo: esq ? 'balcão à esquerda' : 'balcão à direita', bar: {
      balcao: [0.12, 0.27, 0.42, 0.57, 0.72, 0.88].map((f) => ({ x: b0 + f * l, z: 2.28 })), dono: [0.15, 0.4, 0.65, 0.85].map((f) => ({ x: b0 + f * l, z: 0.75 })),
      mesaSinuca: { x: mu, z: sv + 0.65 }, sinuca: [[s0 - 0.38, sv + 0.65], [s1 + 0.38, sv + 0.7], [mu, sv + 1.73], [mu - 0.85, sv + 1.73], [mu + 0.15, sv - 0.4], [mu + 0.95, sv + 1.73]].map(([x, z]) => ({ x, z })),
      voltas: [{ x: meio.x + doJuke * 0.75, z: meio.z, dir: doJuke > 0 ? PARA_E : PARA_D }, { x: tv, z: Math.max(0.6, sv - 0.45), dir: PARA_NOBRE }], refugios: [{ x: 0.7, z: F - 0.6 }, { x: C - 0.7, z: F - 0.6 }, { x: m(C - 0.6), z: 0.6 }, { x: C / 2, z: F - 0.6 }, { x: m(0.6), z: 2.7 }],
    },
  };
}
