import { CATALOGO } from '../pecas/catalogo.ts';
import type { Encaixe } from '../pecas/tipos.ts';
import { CONJUNTOS } from './conjuntos.ts';
import { copiar, vestir, type Visual } from './formato.ts';

/** Paletas que funcionam juntas e se separam do rosa dele. Cada linha: roupa, detalhe, calça, sapato, destaque. */
const PALETAS = [
  ['#36a9c9', '#fff4e0', '#3b4260', '#d8412f', '#ffcf3f'], ['#ffcf3f', '#2b4a86', '#2b4a86', '#fff4e0', '#d8412f'], ['#2f9e5b', '#fff4e0', '#c9a36a', '#5a3420', '#ffcf3f'],
  ['#f4efe2', '#2f6fb7', '#2f6fb7', '#8c5a2b', '#ff7a1f'], ['#5b3fa0', '#ffd45e', '#2a2350', '#fff4e0', '#3fbf9f'], ['#ff7a1f', '#fff4e0', '#3f74b5', '#3a3d4a', '#2f8f83'],
  ['#1f6f6b', '#ffe2a0', '#c9a36a', '#7a3b22', '#e8542f'], ['#3464a8', '#ffcf3f', '#e4dccb', '#d8412f', '#fff4e0'], ['#2b2f3a', '#e6f56a', '#5b648a', '#fff4e0', '#36c3d9'], ['#c8231f', '#fff4e0', '#3b4260', '#20222c', '#9fd0e8'],
];
export const PELOS = ['#2c1a14', '#4a2c1d', '#6b3a1f', '#d98f2b', '#e9c46a', '#a8391f', '#8a8f98', '#e9e4d6', '#1f1b26'] as const;
const PELO_DE_FESTA = ['#3fbf57', '#36a9c9', '#7b5cc7', '#ffcf3f'];
const CHANCE: Record<Encaixe, number> = { chapeu: 0.6, cabelo: 0.7, oculos: 0.3, bigode: 0.32, roupa: 0.96, calca: 0.85, sapato: 0.85, extra: 0.3 };

/** Sorteio com semente, para a vitrine mostrar sempre a mesma rua. */
export function dado(semente: number): () => number {
  let s = semente >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Vários moradores para a mesma rua, sem dois visuais iguais e sem duas pessoas com a mesma cabeça e a mesma roupa, que é o que se vê de cima. */
export function sortearVarios(n: number, r: () => number = Math.random): Visual[] {
  const usados = new Set<string>(), vs: Visual[] = [], marca = (v: Visual) => (['chapeu', 'cabelo', 'roupa'] as const).map((e) => (v.pecas[e] ? v.pecas[e]!.id + v.pecas[e]!.cores[0] : '')).join('|');
  while (vs.length < n) { let v = sortear(r); for (let k = 0; k < 50 && usados.has(marca(v)); k++) v = sortear(r); usados.add(marca(v)); vs.push(v); }
  return vs;
}
export function sortear(r: () => number = Math.random): Visual {
  const um = <X>(l: readonly X[]): X => l[Math.floor(r() * l.length)];
  if (r() < 0.12) return { ...copiar(um(CONJUNTOS)), nome: '' };
  const v: Visual = { nome: '', pecas: {} }, [roupa, detalhe, calca, sapato, destaque] = um(PALETAS), pelo = r() < 0.85 ? um(PELOS) : um(PELO_DE_FESTA), dePano: Partial<Record<Encaixe, string[]>> = { chapeu: [destaque, detalhe], roupa: [roupa, detalhe], calca: [calca, detalhe], sapato: [sapato, detalhe], extra: [destaque, detalhe] };
  for (const e of Object.keys(CATALOGO) as Encaixe[]) {
    if (r() > CHANCE[e]) continue;
    const p = um(CATALOGO[e]);
    // Pelo e bigode combinam entre si; óculos e um terço dos panos ficam com a cor de fábrica, que já foi escolhida para a forma.
    const cores = e === 'cabelo' || (e === 'bigode' && pelo !== '#1f1b26') ? [pelo] : dePano[e] && r() > 0.36 ? dePano[e] : [];
    v.pecas[e] = vestir(p.id, cores);
  }
  const vestida = v.pecas.roupa && CATALOGO.roupa.find((p) => p.id === v.pecas.roupa!.id); for (const e of vestida?.ocupa ?? []) delete v.pecas[e]; // nada escondido no arquivo
  if (!v.pecas.chapeu && !v.pecas.cabelo) v.pecas.cabelo = vestir(um(CATALOGO.cabelo).id, [pelo]); // de cima, é a cabeça que se vê
  return v;
}
