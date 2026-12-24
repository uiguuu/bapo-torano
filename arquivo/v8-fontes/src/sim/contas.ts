/**
 * Seno, cosseno, arco e exponencial feitos só com soma, multiplicação, divisão e raiz.
 * Math.sin e companhia mudam no último dígito entre navegadores, e numa briga isso basta para a mesma semente dar outra rodada.
 */
const PI = Math.PI, VOLTA = PI * 2;

export function sen(x: number): number {
  x -= VOLTA * Math.floor(x / VOLTA + 0.5); // -π a π
  if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800))))));
}
export const cosseno = (x: number) => sen(x + PI / 2);

/** Direção do vetor (dx, dz): 0 olha para +z e cresce em direção a +x. */
export function arco(dx: number, dz: number): number {
  const a = Math.abs(dx), b = Math.abs(dz);
  if (a === 0 && b === 0) return 0;
  // Reduz a um pedaço pequeno do círculo, onde a série converge rápido.
  let t = a < b ? a / b : b / a, base = 0;
  if (t > 0.41421356237309503) { t = (t - 1) / (t + 1); base = PI / 4; }
  const q = t * t;
  let s = 0;
  for (let n = 21; n >= 1; n -= 2) s = 1 / n - q * s;
  let r = base + t * s;
  if (a >= b) r = PI / 2 - r;
  if (dz < 0) r = PI - r;
  return dx < 0 ? -r : r;
}

/** e elevado a x, para os x pequenos dos atritos. */
export function expo(x: number): number {
  const y = x / 16;
  let s = 1 + y * (1 + (y / 2) * (1 + (y / 3) * (1 + (y / 4) * (1 + (y / 5) * (1 + (y / 6) * (1 + y / 7))))));
  for (let i = 0; i < 4; i++) s *= s;
  return s;
}
