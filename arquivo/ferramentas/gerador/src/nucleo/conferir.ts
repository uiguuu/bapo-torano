import type { Acervo } from './acervo.ts';
import { pontoDoAviso } from './acervo.ts';
import { analisar, type Aviso } from '../editor-v1/analise/avisos.ts';
import { CHAO, Malha } from '../editor-v1/analise/malha.ts';
import { passagens, pegada } from '../editor-v1/modelo/geometria.ts';
import type { Mapa } from '../editor-v1/modelo/tipos.ts';

export interface Conferencia {
  /** Os avisos que o editor daria ao abrir o mapa, menos os de origem. */
  avisos: Aviso[];
  /** Avisos que o módulo já dá sozinho num terreno vazio. O editor também mostra. */
  deOrigem: Aviso[];
  entradas: number;
  /** Entradas às quais se chega a pé só por calçada, faixa e quintal, sem pisar na pista. */
  aPe: number;
  /** Calçadas sem ligação por faixa com o resto do bairro. */
  ilhas: number;
}

/** Anda pelo bairro inteiro sem pisar na pista fora da faixa. */
export function conferir(mapa: Mapa, m: Malha, acervo?: Acervo): Conferencia {
  const { nx } = m, pode = (c: number) => m.livre[c] === 1 && m.chao[c] !== CHAO.rua, visto = new Int32Array(m.livre.length), fila = new Int32Array(m.livre.length), tam: number[] = [0];
  for (let s = 0; s < visto.length; s++) {
    if (visto[s] || !pode(s) || m.chao[s] !== CHAO.calcada) continue;
    const n = tam.length; visto[s] = n; fila[0] = s; let f = 1;
    for (let i = 0; i < f; i++) { const c = fila[i], x = c % nx; for (const v of [x > 0 ? c - 1 : -1, x < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (v >= 0 && v < visto.length && !visto[v] && pode(v)) { visto[v] = n; fila[f++] = v; } }
    tam.push(f);
  }
  const maior = tam.indexOf(Math.max(...tam));
  let entradas = 0, aPe = 0, ilhas = 0;
  for (const i of mapa.itens) {
    if (i.tipo === 'calcada') { let ok = false, livre = 0; m.varrer(pegada(i, mapa), 0, (c) => { if (pode(c)) { livre++; ok ||= visto[c] === maior; } }); if (livre > 0 && !ok) ilhas++; }
    if (i.tipo !== 'edificio' && i.tipo !== 'modulo') continue;
    for (const p of passagens(i, mapa)) { entradas++; let ok = false; for (let k = -2; k <= 2; k++) { const c = m.indice(p.x + p.nx * 0.45 + p.nz * k * p.largura / 6, p.z + p.nz * 0.45 + p.nx * k * p.largura / 6); ok ||= c >= 0 && visto[c] === maior; } if (ok) aPe++; }
  }
  const lugares = new Map([...(acervo?.comercios ?? []), ...(acervo?.moradias ?? [])].map((l) => [l.id, l])), porId = new Map(mapa.itens.map((i) => [i.id, i])), avisos: Aviso[] = [], deOrigem: Aviso[] = [];
  for (const a of analisar(mapa, m)) { const i = porId.get(a.itens[0]), ponto = pontoDoAviso(a.id); (ponto >= 0 && i?.tipo === 'modulo' && lugares.get(i.modulo)?.semAcesso.has(ponto) ? deOrigem : avisos).push(a); }
  return { avisos, deOrigem, entradas, aPe, ilhas };
}
export const nota = (c: Conferencia): number => c.avisos.reduce((s, a) => s + (a.nivel === 'problema' ? 20 : 2), 0) + (c.entradas - c.aPe) * 10 + c.ilhas * 10;
