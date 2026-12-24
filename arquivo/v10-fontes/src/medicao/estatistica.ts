export interface Resumo { mediana: number; p95: number; min: number; max: number; amostras: number }

export function resumir(amostras: number[]): Resumo {
  const v = [...amostras].sort((a, b) => a - b), em = (f: number) => v[Math.min(v.length - 1, Math.floor(v.length * f))];
  return { mediana: em(0.5), p95: em(0.95), min: v[0], max: v[v.length - 1], amostras: v.length };
}
