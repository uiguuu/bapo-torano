import { MORADOR, type Modulo, type Peca, type Porta } from './tipos.ts';

/**
 * Planta vista de cima. Toda caixa sólida vira um retângulo no chão, qualquer que seja a altura dela:
 * é a leitura mais rígida que um importador pode fazer.
 */
const PASSO = 0.05;
export interface Planta { livre: (x: number, z: number) => boolean; chega: (x: number, z: number) => boolean; area: number }
export const distancia = (p: Peca, x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - p.x) - p.largura / 2), Math.max(0, Math.abs(z - p.z) - p.profundidade / 2));
export const daBorda = (p: Porta, m: Modulo, dentro: number): [number, number] => {
  const lado = p.lado ?? (Math.abs(Math.abs(p.z) - m.profundidade / 2) < 0.01 ? (p.z > 0 ? 'frente' : 'fundo') : p.x > 0 ? 'direita' : 'esquerda');
  return lado === 'frente' ? [p.x, p.z - dentro] : lado === 'fundo' ? [p.x, p.z + dentro] : lado === 'direita' ? [p.x - dentro, p.z] : [p.x + dentro, p.z];
};
/** Enche a planta a partir da primeira porta com um corpo do raio pedido. */
export function planta(m: Modulo, raio: number = MORADOR.raio): Planta {
  const nx = Math.round(m.largura / PASSO) + 1, nz = Math.round(m.profundidade / PASSO) + 1, solidas = m.pecas.filter((p) => p.solido);
  const bloqueio = new Uint8Array(nx * nz), visto = new Uint8Array(nx * nz);
  for (const p of solidas) {
    const x0 = Math.max(0, Math.floor((p.x - p.largura / 2 - raio + m.largura / 2) / PASSO)), x1 = Math.min(nx - 1, Math.ceil((p.x + p.largura / 2 + raio + m.largura / 2) / PASSO));
    const z0 = Math.max(0, Math.floor((p.z - p.profundidade / 2 - raio + m.profundidade / 2) / PASSO)), z1 = Math.min(nz - 1, Math.ceil((p.z + p.profundidade / 2 + raio + m.profundidade / 2) / PASSO));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) if (distancia(p, i * PASSO - m.largura / 2, j * PASSO - m.profundidade / 2) < raio - 1e-6) bloqueio[j * nx + i] = 1;
  }
  const casa = (x: number, z: number) => Math.round((z + m.profundidade / 2) / PASSO) * nx + Math.round((x + m.largura / 2) / PASSO);
  const inicio = casa(...daBorda(m.portas[0], m, 0.1)), fila = [inicio]; if (!bloqueio[inicio]) visto[inicio] = 1; else fila.length = 0;
  let area = 0;
  while (fila.length) { const k = fila.pop()!; area++; const i = k % nx, j = (k - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const q = v * nx + u; if (!bloqueio[q] && !visto[q]) { visto[q] = 1; fila.push(q); } } }
  // o ponto pode estar no meio de uma casa: vale se houver casa alcançada bem ao lado
  const chega = (x: number, z: number) => { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (visto[casa(x + a * PASSO, z + b * PASSO)]) return true; return false; };
  return { livre: (x, z) => solidas.every((p) => distancia(p, x, z) >= raio - 1e-6), chega, area: area * PASSO * PASSO };
}
