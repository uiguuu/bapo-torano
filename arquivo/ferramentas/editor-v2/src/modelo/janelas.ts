import { comprimento, LADOS } from './geometria.ts';
import { PAREDE } from './limites.ts';
import type { Edificio, Janela, Lado, Vao } from './tipos.ts';

/** Trechos cheios de uma parede num andar, em metros a partir do meio dela: o que sobra entre as portas. */
export function trechos(e: Edificio, lado: Lado, andar = 0): [number, number][] {
  const meio = comprimento(e, lado) / 2, vaos = e.portas.filter((p) => p.lado === lado && (p.andar ?? 0) === andar).map((p) => [p.posicao - p.largura / 2, p.posicao + p.largura / 2]).sort((a, b) => a[0] - b[0]);
  const saida: [number, number][] = [];
  let de = -meio;
  for (const [a, b] of vaos) { if (a > de + 1e-6) saida.push([de, a]); de = Math.max(de, b); }
  if (de < meio - 1e-6) saida.push([de, meio]);
  return saida;
}
const AUTO = new WeakMap<Edificio, readonly Janela[]>();
/** Janelas do edifício. Sem lista própria, valem as automáticas da V1: uma a cada 2,6 m de parede cheia, em todos os andares. */
export function janelasDe(e: Edificio): readonly Janela[] {
  if (e.janelas) return e.janelas; let a = AUTO.get(e);
  if (!a) AUTO.set(e, (a = Array.from({ length: e.andares ?? 1 }, (_, k) => LADOS.flatMap((lado) => trechos(e, lado, k).flatMap(([p, q]) => {
    const n = Math.floor((q - p) / 2.6) || 1; return q - p > 2.2 ? Array.from({ length: n }, (_, i): Janela => ({ lado, posicao: Math.round((p + ((i + 0.5) * (q - p)) / n) * 1e4) / 1e4, largura: 1.1, altura: 0.95, peitoril: 1.025, ...(k && { andar: k }) })) : [];
  }))).flat()));
  return a;
}
/** A janela cabe entre o piso e o teto? */
export const cabeNoAndar = (e: Edificio, j: Janela): boolean => j.peitoril + j.altura <= e.altura - 0.05;
export const naParedeToda = (e: Edificio, v: Vao): boolean => Math.abs(v.posicao) + v.largura / 2 <= comprimento(e, v.lado) / 2 - PAREDE + 0.001;
