import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, centrado, comprimento, giroDe, girarRet, LADOS, mover } from '../modelo/geometria.ts';
import { PAREDE, PEDESTRE } from '../modelo/limites.ts';
import type { Edificio, Item, Lado, Mapa, Ret } from '../modelo/tipos.ts';

/** Um retângulo que barra a passagem de um pedestre, com o dono dele. */
export interface Solido extends Ret { dono: string }

/** Trechos cheios de uma parede, em metros a partir do meio dela. */
export function trechos(e: Edificio, lado: Lado): [number, number][] {
  const meio = comprimento(e, lado) / 2, vaos = e.portas.filter((p) => p.lado === lado).map((p) => [p.posicao - p.largura / 2, p.posicao + p.largura / 2]).sort((a, b) => a[0] - b[0]);
  const saida: [number, number][] = [];
  let de = -meio;
  for (const [a, b] of vaos) { if (a > de + 1e-6) saida.push([de, a]); de = Math.max(de, b); }
  if (de < meio - 1e-6) saida.push([de, meio]);
  return saida;
}
/** Pedaço da parede como retângulo, nas medidas da peça. */
export function retDaParede(e: Edificio, lado: Lado, a: number, b: number): Ret {
  const w = e.largura / 2, d = e.profundidade / 2;
  switch (lado) {
    case 'frente': return { x0: a, x1: b, z0: d - PAREDE, z1: d };
    case 'fundo': return { x0: a, x1: b, z0: -d, z1: -d + PAREDE };
    case 'direita': return { x0: w - PAREDE, x1: w, z0: a, z1: b };
    case 'esquerda': return { x0: -w, x1: -w + PAREDE, z0: a, z1: b };
  }
}

function locais(i: Item, mapa: Mapa): Ret[] {
  if (i.tipo === 'edificio') return LADOS.flatMap((l) => trechos(i, l).map(([a, b]) => retDaParede(i, l, a, b)));
  if (i.tipo === 'movel') { const s = itemDoCatalogo(i.movel)?.solido; return s ? [centrado(0, 0, s[0], s[1])] : []; }
  if (i.tipo !== 'modulo') return [];
  // Só conta a caixa sólida que cruza a altura do corpo: piso, degrau baixo, marquise e telhado não barram ninguém.
  return (acharModulo(mapa, i.modulo)?.pecas ?? []).filter((p) => p.solido && p.y + p.altura / 2 > PEDESTRE.degrau + 1e-6 && p.y - p.altura / 2 < PEDESTRE.altura - 1e-6).map((p) => centrado(p.x, p.z, p.largura, p.profundidade));
}
export function solidosDe(i: Item, mapa: Mapa): Solido[] {
  const g = giroDe(i);
  return locais(i, mapa).map((r) => ({ ...mover(girarRet(r, g), i.x, i.z), dono: i.id }));
}
