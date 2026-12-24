import type { Mapa, Ponto, Trajeto } from '../modelo/tipos.ts';
import { PEDESTRE } from '../modelo/limites.ts';
import { acharModulo, distancia, nomeDoItem } from '../modelo/geometria.ts';
import { CELULA, CHAO, Malha } from './malha.ts';

/** Andar no asfalto fora da faixa custa mais, então o pedestre prefere atravessar na faixa quando ela não fica longe demais. */
const CUSTO_RUA = 4;
const DIAGONAL = Math.SQRT2;

export interface Resultado {
  id: string; chega: boolean;
  /** Caminho a pé. Quando não chega, vai até o ponto mais próximo que dá para alcançar. */
  pontos: Ponto[]; metros: number; segundos: number;
  foraDaFaixa: boolean; motivo: string;
}

/** Fila de prioridade em vetores, para não criar milhares de objetos por busca. */
class Fila {
  private chave: number[] = []; private valor: number[] = [];
  get vazia(): boolean { return this.chave.length === 0; }
  por(k: number, v: number): void {
    let i = this.chave.length; this.chave.push(k); this.valor.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (this.chave[p] <= k) break; this.chave[i] = this.chave[p]; this.valor[i] = this.valor[p]; i = p; }
    this.chave[i] = k; this.valor[i] = v;
  }
  tirar(): number {
    const topo = this.valor[0], k = this.chave.pop()!, v = this.valor.pop()!, n = this.chave.length;
    if (n) {
      let i = 0;
      for (;;) { let f = i * 2 + 1; if (f >= n) break; if (f + 1 < n && this.chave[f + 1] < this.chave[f]) f++; if (this.chave[f] >= k) break; this.chave[i] = this.chave[f]; this.valor[i] = this.valor[f]; i = f; }
      this.chave[i] = k; this.valor[i] = v;
    }
    return topo;
  }
}

function buscar(m: Malha, de: number, para: number): number[] {
  const { nx, livre, chao } = m, g = new Float32Array(livre.length).fill(Infinity), veio = new Int32Array(livre.length).fill(-1), pronto = new Uint8Array(livre.length), fila = new Fila();
  const px = para % nx, pz = (para / nx) | 0, falta = (i: number) => { const a = Math.abs((i % nx) - px), b = Math.abs(((i / nx) | 0) - pz); return Math.max(a, b) + (DIAGONAL - 1) * Math.min(a, b); };
  g[de] = 0; fila.por(falta(de), de);
  while (!fila.vazia) {
    const c = fila.tirar();
    if (c === para) break;
    if (pronto[c]) continue;
    pronto[c] = 1;
    const x = c % nx, z = (c / nx) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const ax = x + dx, az = z + dz, v = az * nx + ax;
      if ((!dx && !dz) || ax < 0 || az < 0 || ax >= nx || az >= m.nz || !livre[v] || pronto[v]) continue;
      if (dx && dz && (!livre[c + dx] || !livre[c + dz * nx])) continue; // não corta quina
      const custo = g[c] + (dx && dz ? DIAGONAL : 1) * (chao[v] === CHAO.rua ? CUSTO_RUA : 1);
      if (custo < g[v]) { g[v] = custo; veio[v] = c; fila.por(custo + falta(v), v); }
    }
  }
  if (de !== para && veio[para] < 0) return [];
  const volta = [para];
  while (volta[volta.length - 1] !== de) volta.push(veio[volta[volta.length - 1]]);
  return volta.reverse();
}

/** Dá para ir reto de uma célula a outra sem bater e sem pisar no asfalto que o caminho evitou? */
function reto(m: Malha, a: number, b: number): boolean {
  const [ax, az] = m.centro(a), [bx, bz] = m.centro(b), n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELULA * 0.4)), rua = m.chao[a] === CHAO.rua && m.chao[b] === CHAO.rua;
  for (let k = 0; k <= n; k++) { const i = m.indice(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n); if (i < 0 || !m.livre[i] || (m.chao[i] === CHAO.rua && !rua)) return false; }
  return true;
}
function esticar(m: Malha, c: number[]): number[] {
  const s = [c[0]];
  for (let i = 0; i < c.length - 1;) { let j = Math.min(c.length - 1, i + 240); while (j > i + 1 && !reto(m, c[i], c[j])) j--; s.push(c[j]); i = j; }
  return s;
}

const ALCANCE = 0.75;
export function testarTrajeto(t: Trajeto, m: Malha, mapa: Mapa): Resultado {
  const nada = (motivo: string): Resultado => ({ id: t.id, chega: false, pontos: [], metros: 0, segundos: 0, foraDaFaixa: false, motivo });
  const quem = (p: Ponto): string => { const id = m.quemBarra(p.x, p.z), i = mapa.itens.find((q) => q.id === id); return i ? `em cima de “${nomeDoItem(i, mapa)}”` : 'num lugar onde não cabe ninguém'; };
  const de = m.livrePerto(t.de.x, t.de.z, ALCANCE), para = m.livrePerto(t.para.x, t.para.z, ALCANCE);
  if (m.indice(t.de.x, t.de.z) < 0 && de < 0) return nada('A partida está fora do terreno.');
  if (de < 0) return nada(`A partida está ${quem(t.de)}.`);
  if (m.indice(t.para.x, t.para.z) < 0 && para < 0) return nada('O destino está fora do terreno.');
  if (para < 0) return nada(`O destino está ${quem(t.para)}.`);
  const chega = m.regiao[de] === m.regiao[para];
  let fim = para;
  if (!chega) { // vai até onde der, para mostrar onde o caminho acaba
    let menor = Infinity;
    for (let i = 0; i < m.regiao.length; i++) if (m.regiao[i] === m.regiao[de]) { const [x, z] = m.centro(i), d = (x - t.para.x) ** 2 + (z - t.para.z) ** 2; if (d < menor) { menor = d; fim = i; } }
  }
  const celulas = buscar(m, de, fim), pontos = esticar(m, celulas).map((i) => { const [x, z] = m.centro(i); return { x, z }; });
  if (chega) { if (m.livre[m.indice(t.para.x, t.para.z)]) pontos.push({ x: t.para.x, z: t.para.z }); if (m.livre[m.indice(t.de.x, t.de.z)]) pontos.unshift({ x: t.de.x, z: t.de.z }); }
  let metros = 0;
  for (let i = 1; i < pontos.length; i++) metros += distancia(pontos[i - 1], pontos[i]);
  const foraDaFaixa = celulas.some((c) => m.chao[c] === CHAO.rua) && m.chao[de] !== CHAO.rua && m.chao[fim] !== CHAO.rua;
  return { id: t.id, chega, pontos, metros, segundos: metros / PEDESTRE.passo, foraDaFaixa, motivo: chega ? '' : motivoDeNaoChegar(mapa, t.para) };
}
function motivoDeNaoChegar(mapa: Mapa, p: Ponto): string {
  const casa = mapa.itens.find((i) => {
    if (i.tipo !== 'edificio' && i.tipo !== 'modulo') return false;
    const m = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : i; if (!m) return false;
    const v = i.giro % 2, w = v ? m.profundidade : m.largura, d = v ? m.largura : m.profundidade;
    return Math.abs(p.x - i.x) <= w / 2 && Math.abs(p.z - i.z) <= d / 2;
  });
  return casa ? `Não há passagem livre até dentro de “${nomeDoItem(casa, mapa)}”.` : 'Não há passagem livre até o destino.';
}
