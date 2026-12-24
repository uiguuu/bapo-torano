import type { Mapa, PontoNoAndar, Trajeto } from '../modelo/tipos.ts';
import { PEDESTRE } from '../modelo/limites.ts';
import { alturasDe, NOME_DO_ANDAR } from '../modelo/alturas.ts';
import { acharModulo, nomeDoItem } from '../modelo/geometria.ts';
import { CELULA, CHAO, ESPERA_DO_ELEVADOR, Malha } from './malha.ts';

/** Andar no asfalto fora da faixa custa mais, então o pedestre prefere atravessar na faixa quando ela não fica longe demais. */
const CUSTO_RUA = 4;
/** Barranco dá para subir, mas quem tem escada, calçada ou elevador por perto vai por eles. */
const CUSTO_BARRANCO = 3;
const DIAGONAL = Math.SQRT2;

/** Ponto do caminho. y e andar só existem em mapa com altura. */
export interface Passo extends PontoNoAndar { y?: number }
export interface Resultado {
  id: string; chega: boolean;
  /** Caminho a pé. Quando não chega, vai até o ponto mais próximo que dá para alcançar. */
  pontos: Passo[]; metros: number; segundos: number;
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
  const { nx, n, livre, chao, saltos } = m, viagem = (ESPERA_DO_ELEVADOR * PEDESTRE.passo) / CELULA, g = new Float32Array(livre.length).fill(Infinity), veio = new Int32Array(livre.length).fill(-1), pronto = new Uint8Array(livre.length), fila = new Fila();
  const px = (para % n) % nx, pz = ((para % n) / nx) | 0, falta = (c: number) => { const i = c % n, a = Math.abs((i % nx) - px), b = Math.abs(((i / nx) | 0) - pz); return Math.max(a, b) + (DIAGONAL - 1) * Math.min(a, b); };
  g[de] = 0; fila.por(falta(de), de);
  while (!fila.vazia) {
    const c = fila.tirar();
    if (c === para) break;
    if (pronto[c]) continue;
    pronto[c] = 1;
    const q = c % n, x = q % nx, z = (q / nx) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const ax = x + dx, az = z + dz; if ((!dx && !dz) || ax < 0 || az < 0 || ax >= nx || az >= m.nz) continue;
      const v = m.passo(c, az * nx + ax); if (v < 0 || pronto[v]) continue;
      if (dx && dz && (m.passo(c, q + dx) < 0 || m.passo(c, q + dz * nx) < 0)) continue; // não corta quina
      const custo = g[c] + (dx && dz ? DIAGONAL : 1) * (chao[v] === CHAO.rua ? CUSTO_RUA : m.barranco(v) ? CUSTO_BARRANCO : 1);
      if (custo < g[v]) { g[v] = custo; veio[v] = c; fila.por(custo + falta(v), v); }
    }
    if (saltos.size) for (const v of saltos.get(c) ?? []) if (!pronto[v] && g[c] + viagem < g[v]) { g[v] = g[c] + viagem; veio[v] = c; fila.por(g[v] + falta(v), v); }
  }
  if (de !== para && veio[para] < 0) return [];
  const volta = [para];
  while (volta[volta.length - 1] !== de) volta.push(veio[volta[volta.length - 1]]);
  return volta.reverse();
}

/** Dá para ir reto de uma célula a outra sem bater e sem pisar no asfalto que o caminho evitou? */
function reto(m: Malha, a: number, b: number): boolean {
  const [ax, az] = m.centro(a), [bx, bz] = m.centro(b), n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELULA * 0.4)), rua = m.chao[a] === CHAO.rua && m.chao[b] === CHAO.rua, mato = m.barranco(a) && m.barranco(b); let c = a;
  for (let k = 0; k <= n; k++) { const v = m.indice(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n), i = v < 0 ? -1 : m.passo(c, v); if (i < 0 || (m.chao[i] === CHAO.rua && !rua) || (!mato && m.barranco(i))) return false; c = i; }
  return c === b;
}
function esticar(m: Malha, c: number[]): number[] {
  const s = [c[0]];
  for (let i = 0; i < c.length - 1;) { let j = Math.min(c.length - 1, i + 240); if (m.saltos.get(c[i])?.includes(c[i + 1])) { s.push(c[++i]); continue; } while (j > i + 1 && !reto(m, c[i], c[j])) j--; s.push(c[j]); i = j; }
  return s;
}

const ALCANCE = 0.75;
export function testarTrajeto(t: Trajeto, m: Malha, mapa: Mapa): Resultado {
  const nada = (motivo: string): Resultado => ({ id: t.id, chega: false, pontos: [], metros: 0, segundos: 0, foraDaFaixa: false, motivo });
  const alturas = alturasDe(mapa), camada = (p: PontoNoAndar) => Math.min(p.andar ?? 0, m.camadas - 1);
  const quem = (p: PontoNoAndar): string => { if (p.andar && alturas.superficie(p.x, p.z, p.andar) === null) return `no ${NOME_DO_ANDAR(p.andar)}, que não existe ali`; const id = m.quemBarra(p.x, p.z, undefined, undefined, alturas.superficie(p.x, p.z, p.andar) ?? 0), i = mapa.itens.find((q) => q.id === id); return i ? `em cima de “${nomeDoItem(i, mapa)}”` : 'num lugar onde não cabe ninguém'; };
  const de = m.livrePerto(t.de.x, t.de.z, ALCANCE, undefined, camada(t.de)), para = m.livrePerto(t.para.x, t.para.z, ALCANCE, undefined, camada(t.para));
  if (m.indice(t.de.x, t.de.z) < 0 && de < 0) return nada('A partida está fora do terreno.');
  if (de < 0) return nada(`A partida está ${quem(t.de)}.`);
  if (m.indice(t.para.x, t.para.z) < 0 && para < 0) return nada('O destino está fora do terreno.');
  if (para < 0) return nada(`O destino está ${quem(t.para)}.`);
  const chega = m.regiao[de] === m.regiao[para];
  let fim = para;
  if (!chega) { // vai até onde der, para mostrar onde o caminho acaba
    let menor = Infinity;
    for (let i = 0; i < m.regiao.length; i++) if (m.regiao[i] === m.regiao[de]) { const [x, z] = m.centro(i), d = (x - t.para.x) ** 2 + (z - t.para.z) ** 2 + (m.y ? (m.y[i] - m.y[para]) ** 2 : 0); if (d < menor) { menor = d; fim = i; } }
  }
  const celulas = buscar(m, de, fim), retas = esticar(m, celulas), pontos = m.y ? emAltura(m, retas) : retas.map((i): Passo => { const [x, z] = m.centro(i); return { x, z }; });
  if (chega) for (const [p, c, poe] of [[t.para, para, 'push'], [t.de, de, 'unshift']] as const) if (m.livre[m.indice(p.x, p.z, camada(p))]) pontos[poe]({ x: p.x, z: p.z, ...(m.y && { y: m.y[c], ...(p.andar && { andar: p.andar }) }) });
  let metros = 0, viagens = 0;
  for (let i = 1; i < pontos.length; i++) { const a = pontos[i - 1], b = pontos[i], plano = Math.hypot(b.x - a.x, b.z - a.z), sobe = (b.y ?? 0) - (a.y ?? 0); if (Math.abs(sobe) > 1.5 && Math.abs(sobe) > plano / 3 && m.saltos.size) viagens++; else metros += Math.hypot(plano, sobe); }
  const foraDaFaixa = celulas.some((c) => m.chao[c] === CHAO.rua) && m.chao[de] !== CHAO.rua && m.chao[fim] !== CHAO.rua;
  return { id: t.id, chega, pontos, metros, segundos: metros / PEDESTRE.passo + viagens * ESPERA_DO_ELEVADOR, foraDaFaixa, motivo: chega ? '' : motivoDeNaoChegar(mapa, t.para) };
}
/** O caminho com a altura do chão: um ponto a cada meio metro, para acompanhar ladeira e escada. */
function emAltura(m: Malha, celulas: readonly number[]): Passo[] {
  const ponto = (x: number, z: number, c: number): Passo => ({ x, z, y: m.alturaDe(c), ...(m.andarDe(c) && { andar: m.andarDe(c) }) }), saida = [ponto(...m.centro(celulas[0]), celulas[0])];
  for (let i = 1; i < celulas.length; i++) {
    const [ax, az] = m.centro(celulas[i - 1]), [bx, bz] = m.centro(celulas[i]); let c = celulas[i - 1];
    if (!m.saltos.get(c)?.includes(celulas[i])) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1); for (let k = 1; k < n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, v = m.indice(x, z), q = v < 0 ? -1 : m.passo(c, v); if (q >= 0) c = q; if (k % 5 === 0) saida.push(ponto(x, z, c)); } }
    saida.push(ponto(bx, bz, celulas[i]));
  }
  return saida;
}
function motivoDeNaoChegar(mapa: Mapa, p: PontoNoAndar): string {
  const casa = mapa.itens.find((i) => {
    if (i.tipo !== 'edificio' && i.tipo !== 'modulo') return false;
    const m = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : i; if (!m) return false;
    const v = i.giro % 2, w = v ? m.profundidade : m.largura, d = v ? m.largura : m.profundidade;
    return Math.abs(p.x - i.x) <= w / 2 && Math.abs(p.z - i.z) <= d / 2;
  });
  if (casa && p.andar) return `Não há escada, rampa, elevador ou porta livre até o ${NOME_DO_ANDAR(p.andar)} de “${nomeDoItem(casa, mapa)}”.`;
  return casa ? `Não há passagem livre até dentro de “${nomeDoItem(casa, mapa)}”.` : 'Não há passagem livre até o destino.';
}
