import { dist, type Ponto } from '../util.ts';
import type { Bairro, Porta, Regiao } from './tipos.ts';

/**
 * Distância a pé num mapa em que quase toda região tem borda: portas, topo de escada, entrada do largo.
 * As distâncias entre passagens são calculadas uma vez; perguntar custa só as passagens das duas pontas.
 */
export function caminhadaPorPassagens(regioes: readonly Regiao[], regiaoEm: Bairro['regiaoEm']): Bairro['caminhada'] {
  const todas = [...new Set(regioes.flatMap((r) => r.portas))], n = todas.length, indice = new Map(todas.map((p, i) => [p, i]));
  const daRegiao = regioes.map((r) => r.portas.map((p) => indice.get(p)!)), d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const l of daRegiao) for (const i of l) for (const j of l) d[i][j] = Math.min(d[i][j], dist(todas[i], todas[j]));
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
  return (de, ate, aberturas) => {
    const a = regiaoEm(de.x, de.z), b = regiaoEm(ate.x, ate.z);
    if (a === b) return { d: dist(de, ate), por: ate };
    let melhor: { d: number; por: Ponto } = { d: Infinity, por: ate };
    const considerar = (total: number, por: Ponto) => { if (total < melhor.d) melhor = { d: total, por }; };
    for (const i of daRegiao[a]) for (const j of daRegiao[b]) considerar(dist(de, todas[i]) + d[i][j] + dist(todas[j], ate), todas[i]);
    // Vidraça quebrada no térreo é mais uma passagem direta.
    for (const v of (aberturas?.[a] ?? []) as readonly Porta[]) if (aberturas![b].includes(v)) considerar(dist(de, v) + dist(v, ate), v);
    return melhor;
  };
}
