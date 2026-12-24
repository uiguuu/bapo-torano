import { alturasDe, andaresDe, lanceDe } from '../modelo/alturas.ts';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, centrado, giroDe, girarRet, LADOS, mover } from '../modelo/geometria.ts';
import { trechos } from '../modelo/janelas.ts';
import { PAREDE, PEDESTRE } from '../modelo/limites.ts';
import type { Edificio, Item, Lado, Mapa, Ret } from '../modelo/tipos.ts';
export { trechos } from '../modelo/janelas.ts';

/** Uma caixa que barra a passagem de um pedestre, com o dono dela. y0 e y1 são alturas no mapa. */
export interface Solido extends Ret { dono: string; y0: number; y1: number }
/** Mureta em volta do terraço, e quanto a casinha do elevador passa do último piso. */
export const MURETA = 1, CABINE = 2.3;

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

type Local = readonly [Ret, number, number];
/** Caixas nas medidas da peça, com a altura contada de onde ela assenta. */
function locais(i: Item, mapa: Mapa): Local[] {
  if (i.tipo === 'edificio') {
    const n = andaresDe(i), pe = i.altura, saida: Local[] = Array.from({ length: n }, (_, k) => LADOS.flatMap((l) => trechos(i, l, k).map(([a, b]): Local => [retDaParede(i, l, a, b), k * pe, (k + 1) * pe]))).flat();
    if (i.telhado === 'terraco') for (const l of LADOS) { const m = (l === 'frente' || l === 'fundo' ? i.largura : i.profundidade) / 2; saida.push([retDaParede(i, l, -m, m), n * pe, n * pe + MURETA]); }
    return saida;
  }
  if (i.tipo === 'movel') { const c = itemDoCatalogo(i.movel); return c?.solido ? [[centrado(0, 0, c.solido[0], c.solido[1]), 0, Math.max(c.altura, 0.2)]] : []; }
  if (i.tipo === 'ligacao') { if (i.forma !== 'elevador') return []; const k = lanceDe(i, mapa); return [[centrado(0, 0, i.largura, i.profundidade), Math.min(0, k.sobe), Math.max(0, k.sobe) + CABINE]]; }
  if (i.tipo !== 'modulo') return [];
  // Só conta a caixa sólida que cruza a altura do corpo: piso, degrau baixo, marquise e telhado não barram ninguém.
  return (acharModulo(mapa, i.modulo)?.pecas ?? []).filter((p) => p.solido && p.y + p.altura / 2 > PEDESTRE.degrau + 1e-6 && p.y - p.altura / 2 < PEDESTRE.altura - 1e-6).map((p): Local => [centrado(p.x, p.z, p.largura, p.profundidade), 0, p.y + p.altura / 2]);
}
export function solidosDe(i: Item, mapa: Mapa): Solido[] {
  const l = locais(i, mapa); if (!l.length) return [];
  const g = giroDe(i), base = alturasDe(mapa).de(i); return l.map(([r, a, b]) => ({ ...mover(girarRet(r, g), i.x, i.z), dono: i.id, y0: base + a, y1: base + b }));
}
