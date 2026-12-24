import type { Rng } from '../do-jogo/sim/rng.ts';

export type P2 = [number, number];
/** Um pedaço do retângulo: contorno anti-horário e, para cada lado, o vizinho do outro lado (-1 é a borda). */
export interface Celula { contorno: P2[]; vizinhos: number[] }

/** Corta o retângulo w x h, centrado na origem, no diagrama de Voronoi das sementes. Conta direta, boa até umas centenas. */
export function voronoi(sementes: P2[], w: number, h: number): Celula[] {
  return sementes.map(([sx, sy], i) => {
    let c: P2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], viz = [-1, -1, -1, -1];
    for (let j = 0; j < sementes.length && c.length; j++) {
      if (j === i) continue;
      const [tx, ty] = sementes[j], nx = tx - sx, ny = ty - sy, k = (tx * tx + ty * ty - sx * sx - sy * sy) / 2, n: P2[] = [], nv: number[] = [];
      for (let a = 0; a < c.length; a++) {
        const p = c[a], q = c[(a + 1) % c.length], dp = p[0] * nx + p[1] * ny - k, dq = q[0] * nx + q[1] * ny - k;
        if (dp <= 0) { n.push(p); nv.push(viz[a]); }
        if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
          const t = dp / (dp - dq), x: P2 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          // Saindo do lado bom, o próximo lado é o corte; entrando, continua o lado antigo.
          n.push(x); nv.push(dp < 0 ? j : viz[a]);
        }
      }
      c = n; viz = nv;
    }
    return { contorno: c, vizinhos: viz };
  });
}
/** Sementes em grade bagunçada, com fileiras desencontradas como tijolo. */
export function grade(w: number, h: number, lado: number, r: Rng): P2[] {
  const nx = Math.max(1, Math.round(w / lado)), ny = Math.max(1, Math.round(h / (lado * 0.8))), s: P2[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = ((i + 0.5 + (j % 2 ? 0.22 : -0.22) + r.sino() * 0.26) / nx - 0.5) * w, y = ((j + 0.5 + r.sino() * 0.26) / ny - 0.5) * h;
    s.push([Math.max(-w / 2 + 0.02, Math.min(w / 2 - 0.02, x)), y]);
  }
  return s;
}
/** Sementes de vidro: miúdas onde bateu, compridas longe. */
export function estrela([cx, cy]: P2, w: number, h: number, quantas: number, r: Rng): P2[] {
  const s: P2[] = [[cx, cy]];
  for (let anel = 0, raio = 0.13; raio < Math.max(w, h) && s.length < quantas * 3; anel++, raio *= 1.75) {
    const n = 6 + anel * 2, g = r.n() * 6.28;
    for (let i = 0; i < n; i++) { const a = g + ((i + r.sino() * 0.3) / n) * 6.283, d = raio * (1 + r.sino() * 0.22); s.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
  }
  const dentro = s.filter(([x, y]) => Math.abs(x) < w / 2 - 0.02 && Math.abs(y) < h / 2 - 0.02);
  return dentro.slice(0, quantas);
}
export const area = (c: P2[]): number => { let s = 0; for (let i = 0; i < c.length; i++) { const [a, b] = c[i], [x, y] = c[(i + 1) % c.length]; s += a * y - x * b; } return s / 2; };
export function centroide(c: P2[]): P2 {
  let x = 0, y = 0, s = 0;
  for (let i = 0; i < c.length; i++) { const [a, b] = c[i], [p, q] = c[(i + 1) % c.length], k = a * q - p * b; s += k; x += (a + p) * k; y += (b + q) * k; }
  return [x / (3 * s), y / (3 * s)];
}
