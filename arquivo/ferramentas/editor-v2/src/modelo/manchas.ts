import { girar, NORMAL } from './giros.ts';
import type { Calcada, Cruzamento, Item, Lado, Ret, Rua, Via } from './tipos.ts';

/** Pedaço convexo de chão, já nas medidas do mapa. Ruas curvas e cruzamentos são feitos deles; a planta, a prévia e o teste de caminhada usam os mesmos. */
export interface Mancha { classe: 'rua' | 'calcada' | 'faixa'; poli: readonly (readonly [number, number])[] }
type P = readonly [number, number];

const CURVAS = new WeakMap<Via, P[]>(), FEITAS = new WeakMap<Via | Cruzamento, Mancha[]>(), CAIXAS = new WeakMap<Via, Ret>();

/** Meio da via em passos de meio metro, passando por todos os pontos (Catmull-Rom centrípeta), a partir de x e z. */
export function curvaDaVia(v: Via): P[] {
  const pronta = CURVAS.get(v); if (pronta) return pronta;
  const p = v.pontos, saida: P[] = [];
  if (p.length === 2) { const d = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), n = Math.max(1, Math.ceil(d / 2)); for (let k = 0; k <= n; k++) saida.push([p[0][0] + ((p[1][0] - p[0][0]) * k) / n, p[0][1] + ((p[1][1] - p[0][1]) * k) / n]); }
  else for (let i = 0; i < p.length - 1; i++) {
    const b = p[i], c = p[i + 1], a = p[i - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1]], d = p[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const raizDe = (q: P, r: P) => Math.max(0.05, Math.sqrt(Math.hypot(r[0] - q[0], r[1] - q[1]))), t1 = raizDe(a, b), t2 = t1 + raizDe(b, c), t3 = t2 + raizDe(c, d), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5));
    const mix = (q: P, r: P, x: number, y: number, t: number): P => [(q[0] * (y - t) + r[0] * (t - x)) / (y - x), (q[1] * (y - t) + r[1] * (t - x)) / (y - x)];
    for (let k = i ? 1 : 0; k <= n; k++) { const t = t1 + ((t2 - t1) * k) / n, e = mix(a, b, 0, t1, t), f = mix(b, c, t1, t2, t), g = mix(c, d, t2, t3, t); saida.push(mix(mix(e, f, 0, t2, t), mix(f, g, t1, t3, t), t1, t2, t)); }
  }
  CURVAS.set(v, saida); return saida;
}
/** Linha paralela ao meio, a uma distância para o lado direito de quem anda. */
export function paralela(c: readonly P[], longe: number): P[] {
  return c.map(([x, z], i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / d) * longe, z + ((b[0] - a[0]) / d) * longe]; });
}
/** Menor raio da curva. Menor que metade da largura, o lado de dentro se dobra. */
export function menorRaio(v: Via): number {
  const c = curvaDaVia(v); let r = Infinity;
  for (let i = 2; i < c.length; i++) { const [a, b, d] = [c[i - 2], c[i - 1], c[i]], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bd = Math.hypot(d[0] - b[0], d[1] - b[1]), ad = Math.hypot(d[0] - a[0], d[1] - a[1]), area = Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) / 2; if (area > 1e-7) r = Math.min(r, (ab * bd * ad) / (4 * area)); }
  return r;
}
const tiras = (classe: Mancha['classe'], a: readonly P[], b: readonly P[]): Mancha[] => a.slice(1).map((_, i) => ({ classe, poli: [a[i], a[i + 1], b[i + 1], b[i]] }));

export const ladoDoCruzamento = (c: Cruzamento): number => c.largura + c.calcada * 2;
function pecasDoCruzamento(c: Cruzamento): Mancha[] {
  const l = c.largura / 2, t = l + c.calcada, abre = new Set(c.bracos), r = Math.min(c.raio, c.calcada), saida: Mancha[] = [{ classe: 'rua', poli: [[-t, -t], [t, -t], [t, t], [-t, t]] }];
  const quad = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  if (c.calcada > 0) for (const [sx, sz, h, v] of [[1, 1, 'direita', 'frente'], [-1, 1, 'esquerda', 'frente'], [-1, -1, 'esquerda', 'fundo'], [1, -1, 'direita', 'fundo']] as const) {
    const canto: P[] = [[t, t], [l, t]]; // esquina arredondada só onde os dois braços seguem
    if (abre.has(h) && abre.has(v) && r > 0.05) for (let k = 0; k <= 6; k++) { const a = Math.PI + (Math.PI / 2) * (k / 6); canto.push([l + r + Math.cos(a) * r, l + r + Math.sin(a) * r]); } else canto.push([l, l]);
    canto.push([t, l]); saida.push({ classe: 'calcada', poli: canto.map(([x, z]) => [x * sx, z * sz]) });
  }
  for (const lado of ['frente', 'direita', 'fundo', 'esquerda'] as Lado[]) {
    const [nx, nz] = NORMAL[lado], poe = (classe: Mancha['classe'], u0: number, u1: number, a: number, b: number) => saida.push({ classe, poli: quad(...(nx ? [nx * a, u0, nx * b, u1] : [u0, nz * a, u1, nz * b]) as [number, number, number, number]) });
    if (!abre.has(lado)) { if (c.calcada > 0) poe('calcada', -l, l, l, t); } else if (c.faixas && c.calcada >= 1) poe('faixa', -l, l, l + 0.15, t - 0.15);
  }
  return saida;
}
/** Pedaços de uma via ou de um cruzamento, no lugar deles no mapa. */
export function manchas(i: Via | Cruzamento): Mancha[] {
  const feita = FEITAS.get(i); if (feita) return feita; let m: Mancha[];
  if (i.tipo === 'via') {
    const c = curvaDaVia(i), l = i.largura / 2, no = (longe: number) => paralela(c, longe).map(([x, z]): P => [x + i.x, z + i.z]);
    m = tiras(i.classe, no(-l), no(l)); if (i.classe === 'rua' && i.calcada > 0) m.push(...tiras('calcada', no(-l - i.calcada), no(-l)), ...tiras('calcada', no(l), no(l + i.calcada)));
  } else m = pecasDoCruzamento(i).map((q) => ({ ...q, poli: q.poli.map(([x, z]) => { const [a, b] = girar(x, z, i.giro); return [a + i.x, b + i.z] as const; }) }));
  FEITAS.set(i, m); return m;
}
export const ehMancha = (i: Item): i is Via | Cruzamento => i.tipo === 'via' || i.tipo === 'cruzamento';
/** Tudo que é chão pintado em pedaços, inclusive as áreas retas. */
export function manchasDoChao(i: Rua | Calcada | Via | Cruzamento): Mancha[] {
  if (ehMancha(i)) return manchas(i);
  const w = i.largura / 2, d = i.profundidade / 2; return [{ classe: i.tipo, poli: [[i.x - w, i.z - d], [i.x + w, i.z - d], [i.x + w, i.z + d], [i.x - w, i.z + d]] }];
}
export function caixaDaVia(v: Via): Ret { let r = CAIXAS.get(v); if (!r) CAIXAS.set(v, (r = caixaDosPontos(manchas(v).flatMap((m) => m.poli)))); return r; }
export function caixaDosPontos(p: readonly P[]): Ret { const r = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }; for (const [x, z] of p) { r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.z0 = Math.min(r.z0, z); r.z1 = Math.max(r.z1, z); } return r; }

export function dentroDaMancha(poli: readonly P[], x: number, z: number, folga = 1e-6): boolean {
  let s = 0; for (let i = 0; i < poli.length; i++) { const [ax, az] = poli[i], [bx, bz] = poli[(i + 1) % poli.length], d = Math.hypot(bx - ax, bz - az); if (d < 1e-9) continue; const c = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / d; if (Math.abs(c) <= folga) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true;
}
/** Quanto um retângulo entra num pedaço convexo: a menor distância que o tira dali. Zero se não se tocam. */
export function invasaoNaMancha(r: Ret, poli: readonly P[]): number {
  const q: P[] = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]; let menor = Infinity;
  for (const f of [q, poli]) for (let i = 0; i < f.length; i++) {
    const [ax, az] = f[i], [bx, bz] = f[(i + 1) % f.length], d = Math.hypot(bx - ax, bz - az); if (d < 1e-6) continue;
    const nx = (bz - az) / d, nz = (ax - bx) / d, faixa = (p: readonly P[]) => { let a = Infinity, b = -Infinity; for (const [x, z] of p) { const v = x * nx + z * nz; a = Math.min(a, v); b = Math.max(b, v); } return [a, b]; }, [a0, a1] = faixa(q), [b0, b1] = faixa(poli), s = Math.min(a1, b1) - Math.max(a0, b0);
    if (s <= 0) return 0; menor = Math.min(menor, s);
  }
  return menor;
}
/** Via com os pontos dados no mapa. x e z ficam no meio deles, e o arquivo guarda só a diferença. */
export function comPontos(v: Via, pontos: readonly P[]): Via {
  const r = caixaDosPontos(pontos), a = (n: number) => { const q = Math.round(n * 1e4) / 1e4; return q === 0 ? 0 : q; }, x = a((r.x0 + r.x1) / 2), z = a((r.z0 + r.z1) / 2);
  return { ...v, x, z, pontos: pontos.map(([p, q]) => [a(p - x), a(q - z)] as const) };
}
export const pontosNoMapa = (v: Via): P[] => v.pontos.map(([x, z]) => [x + v.x, z + v.z]);
/** A mesma via com um ponto em outro lugar. Se ele fosse cair em cima do vizinho, devolve a via como estava. */
export function moverPonto(v: Via, indice: number, x: number, z: number): Via {
  const p = pontosNoMapa(v); if ([p[indice - 1], p[indice + 1]].some((q) => q && Math.hypot(q[0] - x, q[1] - z) < 0.1)) return v;
  return comPontos(v, p.map((q, k) => (k === indice ? [x, z] : q)));
}
