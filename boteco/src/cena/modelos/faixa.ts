import type * as T from 'three';
import { Molde } from '../malha.ts';
import { empilhar } from './facetado.ts';
import { CAB, potencia } from './medidas.ts';

/**
 * A faixa na testa de quem chegou aos níveis 4 e 5. Vai na junta da cabeça, acima dos olhos e por fora da pele.
 * Quando houver chapéu e cabelo, ela se encaixa como a 'faixa' de personalizacao/CONTRATO.md: só aperta o cabelo em volta dela.
 */
const PRIMEIRO = 4;
/** O 5 é mais largo e tem as pontas do nó soltas atrás: dá para separar os dois também pela forma. */
const FEITIO = [
  { cor: '#f4f1e4', sombra: '#b9b6a8', de: 0.17, ate: 0.265, longe: [0.15, 0.32], pontas: false },
  { cor: '#ffd21f', sombra: '#d99a00', de: 0.165, ate: 0.315, longe: [0.08, 0.37], pontas: true },
];
/** Qual faixa a pessoa usa, ou -1. */
export const faixaDe = (nivel: number): number => nivel - PRIMEIRO;

/** Quanto da cabeça há nesta altura, de 0 no topo a 1 no meio. */
const volta = (y: number) => (1 - potencia(y / CAB.y, CAB.curva)) ** (1 / CAB.curva);
/** Atrás ela desce, como uma faixa amarrada de verdade. Reta, a câmera de cima veria a cabeça dentro de um aro. */
const CAI = 0.2;
function amarrar(g: T.BufferGeometry): T.BufferGeometry {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), novo = y - CAI * (0.5 - p.getZ(i) / CAB.z / 2), k = volta(novo) / volta(y);
    p.setXYZ(i, p.getX(i) * k, novo, p.getZ(i) * k);
  }
  g.computeVertexNormals(); return g;
}
function criar(f: (typeof FEITIO)[number], simples: boolean): T.BufferGeometry {
  // De longe ela tem de sobrar em poucos pixels: bem mais alta e mais para fora.
  const folga = simples ? 0.09 : 0.045, [de, ate] = simples ? f.longe : [f.de, f.ate], lados = simples ? 8 : 14, m = new Molde();
  const anel = (y: number, a: number): [number, number, number] => [y, CAB.x * volta(y) + a, CAB.z * volta(y) + a];
  m.por(amarrar(empilhar([anel(de, folga * 0.6), anel(de + 0.02, folga), anel(ate - 0.02, folga), anel(ate, folga * 0.3)], lados, false, simples)), f.cor);
  if (!f.pontas) return m.geometria();
  const y = de - CAI, z = -(CAB.z * volta(y) + folga);
  if (!simples) m.caixa(f.sombra, 0.1, 0.1, 0.06, 0, y + 0.06, z - 0.01);
  for (const l of [-1, 1]) m.caixa(l > 0 ? f.cor : f.sombra, simples ? 0.11 : 0.085, 0.3, 0.025, l * 0.075, y - 0.07, z - 0.05, 0.3, 0, l * 0.3);
  return m.geometria();
}
const prontas = new Map<boolean, T.BufferGeometry[]>();
/** Uma geometria por nível, dividida por todos. */
export function faixas(simples: boolean): T.BufferGeometry[] {
  let l = prontas.get(simples); if (!l) prontas.set(simples, (l = FEITIO.map((f) => criar(f, simples)))); return l;
}
