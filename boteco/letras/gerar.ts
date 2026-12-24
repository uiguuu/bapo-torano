// Desenha as duas letras de pixel da interface com os traços de src/ui/tinta/tracos.ts e grava src/ui/letras/*.ttf. Uso: npm run letras
// As fontes são deste projeto: nada foi copiado de outra fonte. 1 pixel do desenho = 64 unidades; com 16 px de corpo, cada pixel do desenho mede 1 px.
import { writeFileSync } from 'node:fs';
import { ACENTOS, pincelar, TRACOS } from '../src/ui/tinta/tracos.ts';
import { type Glifo, montarFonte } from './ttf.ts';

interface Jeito { nome: string; altura: number; ponta: [number, number]; estica: number; /** Pixels entre uma letra e outra. */ entre: number; vazio: number; /** Quanto o acento sobe a mais, no quadro 4×6. */ acento: number }
const JEITOS: Jeito[] = [
  { nome: 'giz', altura: 11, ponta: [2, 2], estica: 0.86, entre: 2, vazio: 6, acento: 0 },
  { nome: 'miuda', altura: 8, ponta: [2, 1], estica: 0.98, entre: 1, vazio: 4, acento: 0.45 },
];
/** O zero ganha um pingo no meio, para não virar a letra O num nome de chat. */
const ZERO = `${TRACOS[0]}M2 2.7L2 3.3`;
const COM_ACENTO = 'ÁÂÃÀÄÉÊÈËÍÎÌÏÓÔÕÒÖÚÛÙÜÇÑÝ';

function glifo(l: string, j: Jeito): Glifo {
  const [base, ...marcas] = l.normalize('NFD').toUpperCase(), g = base === '0' && j.altura > 9 ? ZERO : TRACOS[base] ?? '', u = j.altura / 6, pontos = new Set<string>(); let fim = 0;
  [g, ...marcas.map((m) => ACENTOS[m] ?? '')].forEach((c, n) => { pincelar(c, Math.ceil(u * 14), (a, b) => {
    const x0 = Math.round(a * u * j.estica), y0 = Math.round((n && b < 0 ? b - j.acento : b) * u); for (let y = 0; y < j.ponta[1]; y++) for (let x = 0; x < j.ponta[0]; x++) pontos.add(`${x0 + x},${y0 + y}`);
  }); if (!n) fim = Math.max(0, ...[...pontos].map((p) => +p.split(',')[0] + 1)); });
  const linhas = new Map<number, number[]>(); for (const p of pontos) { const [x, y] = p.split(',').map(Number); linhas.set(y, [...(linhas.get(y) ?? []), x]); }
  // cada linha vira faixas; faixas iguais em linhas seguidas viram um retângulo só
  const abertas = new Map<string, { x: number; y: number; w: number; h: number }>(), ret: { x: number; y: number; w: number; h: number }[] = [];
  for (const y of [...linhas.keys()].sort((a, b) => a - b)) {
    const xs = linhas.get(y)!.sort((a, b) => a - b), agora = new Set<string>();
    for (let i = 0; i < xs.length;) { let k = i; while (xs[k + 1] === xs[k] + 1) k++; const chave = `${xs[i]}:${k - i + 1}`, r = abertas.get(chave); agora.add(chave); if (r && r.y + r.h === y) r.h++; else { const n = { x: xs[i], y, w: k - i + 1, h: 1 }; abertas.set(chave, n); ret.push(n); } i = k + 1; }
    for (const c of [...abertas.keys()]) if (!agora.has(c)) abertas.delete(c);
  }
  return { avanco: g ? fim + j.entre : j.vazio, ret, base: j.altura + j.ponta[1] - 1 };
}

for (const j of JEITOS) {
  const mapa = new Map<number, Glifo>();
  for (const l of [...Object.keys(TRACOS), ...COM_ACENTO]) { const g = glifo(l, j); mapa.set(l.codePointAt(0)!, g); const m = l.toLowerCase(); if (m !== l) mapa.set(m.codePointAt(0)!, g); }
  const b = montarFonte(`Bapo ${j.nome}`, mapa); writeFileSync(new URL(`../src/ui/letras/${j.nome}.ttf`, import.meta.url), b); console.log(j.nome, mapa.size, 'letras', b.length, 'bytes');
}
