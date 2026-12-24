// Confere os encaixes sem abrir navegador e grava medicoes/encaixe.json. Uso: node testes/encaixe.ts
// 1. Peça não deixa a pele furar. 2. Nenhum cabelo sai por nenhum chapéu. 3. Olhos à mostra. 4. O que braços, pernas e cabeça atravessam em cada animação.
import { mkdirSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { ANIMACOES, Ator } from '../src/bapinho/animacoes.ts';
import { FACETADO } from '../src/original/cena/modelos/facetado.ts';
import { OLHO, frenteCabeca } from '../src/original/cena/modelos/medidas.ts';
import { CATALOGO, geometriaDe, TODAS } from '../src/pecas/catalogo.ts';
import type { Aperto, NomeJunta, Peca } from '../src/pecas/tipos.ts';
import { bate, casco, cortes, DIRECOES, levar, tris } from './raios.ts';

const corpo = FACETADO.criar(), pele = casco(corpo.cabeca);

/** Fração das direções cobertas em que a peça fica logo abaixo da pele, tirando a barra que dobra para dentro. */
export function furos(p: Peca): number {
  const c = casco(geometriaDe(p, 0).g); let sob = 0, cobre = 0;
  c.forEach((r, k) => { if (r > pele[k] - 0.03) { cobre++; if (r < pele[k] - 0.0005) sob++; } });
  return cobre ? sob / cobre : 0;
}
/** Quanto o cabelo passa por fora do chapéu, no pior ponto em que os dois cobrem. */
const cascos = new Map<string, Float32Array>();
const cascoDe = (p: Peca, a?: Peca['aperta']) => { const { chave, g } = geometriaDe(p, 0, 1, a); let c = cascos.get(chave); if (!c) cascos.set(chave, (c = casco(g))); return c; };
export function cabeloSobChapeu(cabelo: Peca, chapeu: Peca): number {
  const h = cascoDe(cabelo, chapeu.aperta), c = cascoDe(chapeu), topo = chapeu.aperta!.tipo === 'topo'; let pior = 0;
  // Faixa só segura em volta dela; o volume de cima fica livre de propósito.
  h.forEach((r, k) => { if (r > 0 && c[k] > 0 && (topo || naFaixa(chapeu.aperta!, DIRECOES[k], c[k]))) pior = Math.max(pior, r - c[k]); });
  return pior;
}
/** Parte dos olhos que continua visível de frente. */
export function olhosVisiveis(p: Peca): number {
  let livre = 0, n = 0; const o = new T.Vector3(), d = new T.Vector3(0, 0, 1), partes = p.partes.map((a, i) => (a.junta === 'cabeca' ? tris(geometriaDe(p, i).g) : null)).filter((x) => x !== null);
  for (const l of [-1, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 13; j++) { const x = l * OLHO.x + ((i / 6) - 0.5) * OLHO.w * 0.9, y = OLHO.y + (j / 12 - 0.5) * OLHO.h * 0.94; o.set(x, y, frenteCabeca(x, y) + 0.021); n++; if (!partes.some((t) => { for (let k = 0; k < t.length; k += 9) if (bate(o, d, t, k) > 0) return true; return false; })) livre++; }
  return livre / n;
}

const naFaixa = (a: Aperto, d: T.Vector3, r: number) => { const y = d.y * r - (a.tras + (a.frente - a.tras) * Math.min(1, Math.max(0, (d.z * r) / 0.77 + 0.5))); return Math.abs(y - 0.02) < 0.03; };
const QUADROS = 10;
type Malhas = { j: NomeJunta; t: Float32Array }[];
const malhas = (p: Peca): Malhas => p.partes.flatMap((a, i): Malhas => a.junta === 'bracos' ? [{ j: 'bracoE', t: tris(geometriaDe(p, i, 1).g) }, { j: 'bracoD', t: tris(geometriaDe(p, i, -1).g) }] : a.junta === 'pernas' ? [{ j: 'pernaE', t: tris(geometriaDe(p, i).g) }, { j: 'pernaD', t: tris(geometriaDe(p, i).g) }] : [{ j: a.junta, t: tris(geometriaDe(p, i).g) }]);
const MEMBROS: Record<string, Malhas> = {
  bracos: [{ j: 'bracoE', t: tris(corpo.bracoE) }, { j: 'bracoD', t: tris(corpo.bracoD) }],
  pernas: [{ j: 'pernaE', t: tris(corpo.perna) }, { j: 'pernaD', t: tris(corpo.perna) }],
  cabeca: [{ j: 'cabeca', t: tris(corpo.cabeca) }],
};
/** O que pode encostar em quê. Junta que já se cruza no corpo nu (braço com ombro, perna com tronco) não conta. */
const TESTES: [encaixes: string[], junta: NomeJunta, membro: string][] = [[['chapeu', 'cabelo', 'bigode', 'oculos'], 'cabeca', 'bracos'], [['extra'], 'tronco', 'bracos'], [['extra'], 'tronco', 'cabeca'], [['extra'], 'tronco', 'pernas'], [['calca', 'roupa'], 'quadril', 'pernas']];

/** Para cada peça e animação, a fração dos quadros em que o membro a atravessa. */
export function emMovimento(): Record<string, Record<string, number>> {
  const poses = ANIMACOES.map((a) => { const ator = new Ator(0); ator.tocar(a.id); for (let i = 0; i < a.ciclo * 60; i++) ator.avancar(1 / 60); const q: Record<NomeJunta, T.Matrix4>[] = []; for (let k = 0; k < QUADROS; k++) { for (let i = 0; i < (a.ciclo * 60) / QUADROS; i++) ator.avancar(1 / 60); q.push(Object.fromEntries(Object.entries(ator.esqueleto.juntas).map(([n, g]) => [n, g.matrixWorld.clone()])) as Record<NomeJunta, T.Matrix4>); } return { id: a.id, q }; });
  const membros = poses.map(({ q }) => q.map((m) => Object.fromEntries(Object.entries(MEMBROS).map(([n, ms]) => [n, ms.map((x) => levar(x.t, m[x.j]))]))));
  const r: Record<string, Record<string, number>> = {};
  for (const [encaixes, junta, membro] of TESTES) for (const p of TODAS.filter((x) => encaixes.includes(x.encaixe))) for (const x of malhas(p).filter((y) => y.j === junta)) poses.forEach(({ id, q }, a) => {
    const n = q.filter((m, k) => { const t = levar(x.t, m[junta]); return membros[a][k][membro].some((b) => cortes(b, t) > 0); }).length; if (n) (r[`${p.id} × ${membro}`] ??= {})[id] = n / QUADROS;
  });
  return r;
}

if (import.meta.main) {
  const pc = (v: number) => `${Math.round(v * 100)}%`, saida = {
    furos: Object.fromEntries([...CATALOGO.chapeu, ...CATALOGO.cabelo].map((p) => [p.id, +furos(p).toFixed(3)])),
    cabeloForaDoChapeu: Object.fromEntries(CATALOGO.cabelo.flatMap((c) => CATALOGO.chapeu.map((h) => [`${c.id} + ${h.id}`, +cabeloSobChapeu(c, h).toFixed(3)] as const)).filter(([, v]) => v > 0.004)),
    olhosVisiveis: Object.fromEntries([...CATALOGO.chapeu, ...CATALOGO.cabelo, ...CATALOGO.oculos, ...CATALOGO.bigode].map((p) => [p.id, +olhosVisiveis(p).toFixed(2)] as const).filter(([, v]) => v < 0.98)),
    movimento: emMovimento(),
  };
  console.log('furos', Object.entries(saida.furos).filter(([, v]) => v > 0.01)); console.log('cabelo fora', saida.cabeloForaDoChapeu); console.log('olhos', saida.olhosVisiveis);
  for (const [k, v] of Object.entries(saida.movimento)) console.log(k.padEnd(34), Object.entries(v).map(([a, n]) => `${a} ${pc(n)}`).join(', '));
  mkdirSync(new URL('../medicoes/', import.meta.url), { recursive: true }); writeFileSync(new URL('../medicoes/encaixe.json', import.meta.url), JSON.stringify(saida, null, 1));
}
