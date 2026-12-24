import type { Modulo } from '../src/base/tipos.ts';

/** Faces de cores diferentes no mesmo plano, à vista, piscam na tela. Devolve os pares. */
export function facesQuePiscam(m: Modulo, folga = 0.0025): string[] {
  const r: string[] = [], ps = m.pecas, eixos = [['x', 'largura'], ['y', 'altura'], ['z', 'profundidade']] as const;
  const lim = ps.map((p) => eixos.map(([c, t]) => [p[c] - p[t] / 2, p[c] + p[t] / 2]));
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    if (ps[i].cor === ps[j].cor) continue; const a = lim[i], b = lim[j];
    for (let e = 0; e < 3; e++) {
      const u = (e + 1) % 3, v = (e + 2) % 3, u0 = Math.max(a[u][0], b[u][0]), u1 = Math.min(a[u][1], b[u][1]), v0 = Math.max(a[v][0], b[v][0]), v1 = Math.min(a[v][1], b[v][1]);
      if (u1 - u0 < 0.012 || v1 - v0 < 0.012) continue;
      for (const s of [0, 1]) {
        if (e === 1 && s === 0) continue; // por baixo ninguém vê
        if (Math.abs(a[e][s] - b[e][s]) > folga) continue;
        const plano = a[e][s] + (s ? 0.004 : -0.004);
        const visivel = [0.1, 0.5, 0.9].some((fu) => [0.1, 0.5, 0.9].some((fv) => { const pu = u0 + (u1 - u0) * fu, pv = v0 + (v1 - v0) * fv; return !lim.some((q, n) => n !== i && n !== j && ps[n].opacidade === undefined && q[e][0] < plano && q[e][1] > plano && q[u][0] < pu && q[u][1] > pu && q[v][0] < pv && q[v][1] > pv); }));
        if (visivel) r.push(`${ps[i].elemento} ${ps[i].cor} × ${ps[j].elemento} ${ps[j].cor} no eixo ${'xyz'[e]} em ${a[e][s].toFixed(3)} perto de ${((u0 + u1) / 2).toFixed(2)}, ${((v0 + v1) / 2).toFixed(2)}`);
      }
    }
  }
  return r;
}
