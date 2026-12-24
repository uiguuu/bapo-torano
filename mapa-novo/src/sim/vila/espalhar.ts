import { BEBER, roda, VER } from '../bairro/desenho-paradas.ts';
import type { Parada } from '../bairro/tipos.ts';
import type { Limite, Mesa } from '../planta.ts';
import { dist, type Ponto } from '../util.ts';
import { type Pedaco, PEDACOS, pedacoEm } from './regioes.ts';
import { ESCADA1, ESCADA2, LIMITE, RELEVO } from './terreno.ts';

/** Num mapa deste tamanho, desenhar à mão cada conversa seria inviável. Aqui o chão livre vira rodinhas, paradas e refúgios. Nada é sorteado: o mesmo chão dá sempre os mesmos pontos. */

export interface Passagem { x: number; z: number; largura: number; liga: [number, number] }
/** O que já ocupa o chão. */
export interface Ocupado { fixos: readonly Limite[]; mesas: readonly Mesa[]; vaos: readonly Ponto[]; /** Ainda dá para chegar aqui? Só dentro dos lugares, onde sobra canto entre móveis. */ chega?: (p: Ponto) => boolean }
export interface Refugio extends Ponto { regiao: number }

export const acaso = (x: number, z: number, k: number) => { const n = Math.imul(Math.round(x * 100) * 73856093 ^ Math.round(z * 100) * 19349663 ^ k * 83492791, 2654435761); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
const afastado = (r: Limite, x: number, z: number, f: number) => x < r.x0 - f || x > r.x1 + f || z < r.z0 - f || z > r.z1 + f;
export const vazio = (o: Ocupado, x: number, z: number, f: number, daMesa: number) => x > LIMITE.x0 + f && x < LIMITE.x1 - f && z > LIMITE.z0 + f && z < LIMITE.z1 - f && o.fixos.every((r) => afastado(r, x, z, f)) && o.mesas.every((m) => dist(m, { x, z }) > daMesa) && (!o.chega || o.chega({ x, z }));
const plano = (x: number, z: number, r: number) => { const y = RELEVO.altura(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(RELEVO.altura(x + dx, z + dz) - y) < 0.24); };
const naEscada = (x: number, z: number) => [ESCADA1, ESCADA2].some((e) => x > e.x0 - 0.6 && x < e.x1 + 0.6 && z > e.z0 - 1.2 && z < e.z1 + 1.2);
/** Pontos de uma região em xadrez, com um desvio pequeno e fixo. */
export function xadrez(p: Pedaco, i: number, passo: number, k: number): Ponto[] {
  return p.areas.flatMap((a) => { const l: Ponto[] = []; for (let z = a.z0 + 0.6; z < a.z1 - 0.3; z += passo) for (let x = a.x0 + 0.6; x < a.x1 - 0.3; x += passo) { const q = { x: x + (acaso(x, z, k) - 0.5) * passo * 0.6, z: z + (acaso(z, x, k + 1) - 0.5) * passo * 0.6 }; if (pedacoEm(q.x, q.z) === i) l.push(q); } return l; });
}
const metros = (p: Pedaco) => p.areas.reduce((s, a) => s + (a.x1 - a.x0) * (a.z1 - a.z0), 0);

/** O que se guarda de cada ponto de conversa: a rodinha inteira some junto se uma porta abrir em cima dela. */
export interface Conversa { meio: Ponto; gente: Parada[] }
/** Rodinhas de conversa onde cabe, depois gente avulsa olhando o movimento. ja: paradas que a receita desenhou. */
export function conversar(regioes: readonly number[], o: Ocupado, ja: readonly Parada[] = []): Conversa[] {
  const saida: Conversa[] = [], paradas = [...ja], centros: Ponto[] = [];
  const longe = (x: number, z: number, daRoda: number, daParada: number, doVao: number) => centros.every((c) => dist(c, { x, z }) > daRoda) && paradas.every((q) => dist(q, { x, z }) > daParada) && o.vaos.every((v) => dist(v, { x, z }) > doVao) && !naEscada(x, z);
  const por = (meio: Ponto, gente: Parada[]) => { saida.push({ meio, gente }); paradas.push(...gente); };
  for (const i of regioes) {
    const p = PEDACOS[i]; if (!p.papo) continue; const quantas = Math.round(metros(p) / p.papo); let feitas = 0;
    for (const q of xadrez(p, i, 1.2, 3).sort((a, b) => acaso(a.x, a.z, 7) - acaso(b.x, b.z, 7))) {
      if (feitas >= quantas) break;
      const n = [2, 3, 3, 4][Math.floor(acaso(q.x, q.z, 11) * 4)], r = n > 2 ? 0.92 : 0.8; if (!longe(q.x, q.z, 2, 1.3, 1.5) || !vazio(o, q.x, q.z, r, 1.8) || !plano(q.x, q.z, 0.7)) continue;
      const gente = roda(i, q.x, q.z, n, acaso(q.x, q.z, 13) * 6); if (gente.some((g) => pedacoEm(g.x, g.z) !== i)) continue; // ninguém conversa com um pé no asfalto
      centros.push(q); por(q, gente); feitas++;
    }
  }
  for (const i of regioes) { // avulsos
    const p = PEDACOS[i]; if (!p.papo) continue; let feitos = 0; const quantos = Math.round(metros(p) / (p.papo * 2.2));
    for (const q of xadrez(p, i, 1.1, 21).sort((a, b) => acaso(a.x, a.z, 23) - acaso(b.x, b.z, 23))) {
      if (feitos >= quantos) break; if (!longe(q.x, q.z, 1.5, 0.95, 1.1) || !vazio(o, q.x, q.z, 0.42, 1.4) || !plano(q.x, q.z, 0.4)) continue;
      const u = acaso(q.x, q.z, 29); por(q, [{ ...q, dir: u < 0.55 ? 0 : (u - 0.55) * 14, regiao: i, gestos: u < 0.8 ? VER : BEBER }]); feitos++;
    }
  }
  return saida;
}

/** Longe assim de uma porta, ninguém para nem se esconde. */
const DA_PORTA = 1.1;
export const longeDas = (portas: readonly Ponto[], q: Ponto, f = DA_PORTA) => portas.every((v) => dist(v, q) > f);

/** Cantos para onde correr: em cada região, os pontos livres mais afastados entre si. */
export function refugiar(i: number, o: Ocupado): Refugio[] {
  const p = PEDACOS[i]; if (i === 0 || p.nome.startsWith('Avenida') || p.nome.startsWith('Escad')) return [];
  const livres = xadrez(p, i, 1.1, 41).filter((q) => vazio(o, q.x, q.z, 0.45, 1.3) && plano(q.x, q.z, 0.3) && longeDas(o.vaos, q)); if (!livres.length) return [];
  const n = Math.min(livres.length, 7, Math.max(3, Math.round(metros(p) / 28))), escolhidos = [livres[0]], perto = livres.map((q) => dist(q, livres[0]));
  while (escolhidos.length < n) { let k = 0; perto.forEach((d, j) => { if (d > perto[k]) k = j; }); const q = livres[k]; escolhidos.push(q); livres.forEach((e, j) => { perto[j] = Math.min(perto[j], dist(e, q)); }); }
  return escolhidos.map((q) => ({ ...q, regiao: i }));
}

const PASSO = 0.5, DENTRO = 0.35, TRECHO = 4.4;
/** Onde duas regiões abertas se encostam sem parede nem degrau, há uma passagem a cada poucos metros. */
export function criarPassagens(fixos: readonly Limite[]): Passagem[] {
  const saida: Passagem[] = [], livre = (x: number, z: number) => x > LIMITE.x0 + 0.3 && x < LIMITE.x1 - 0.3 && z > LIMITE.z0 + 0.3 && z < LIMITE.z1 - 0.3 && fixos.every((r) => afastado(r, x, z, 0.3));
  PEDACOS.forEach((p, i) => {
    if (p.fechada) return;
    for (const a of p.areas) for (const [emX, em, fora, de, ate] of [[true, a.z0, -1, a.x0, a.x1], [true, a.z1, 1, a.x0, a.x1], [false, a.x0, -1, a.z0, a.z1], [false, a.x1, 1, a.z0, a.z1]] as const) {
      let com = -1, ini = 0, fim = 0;
      const fechar = () => { if (com >= 0 && fim - ini >= 0.5) { const w = fim - ini + PASSO, n = Math.max(1, Math.round(w / TRECHO)); for (let k = 0; k < n; k++) { const u = ini - PASSO / 2 + ((k + 0.5) / n) * w; saida.push({ x: emX ? u : em, z: emX ? em : u, largura: w / n, liga: [i, com] }); } } com = -1; };
      for (let u = de + PASSO / 2; u < ate; u += PASSO) {
        const [x0, z0, x1, z1] = emX ? [u, em - fora * DENTRO, u, em + fora * DENTRO] : [em - fora * DENTRO, u, em + fora * DENTRO, u], b = pedacoEm(x1, z1);
        const serve = b > i && !PEDACOS[b].fechada && pedacoEm(x0, z0) === i && livre(x0, z0) && livre(x1, z1) && livre((x0 + x1) / 2, (z0 + z1) / 2) && Math.abs(RELEVO.altura(x0, z0) - RELEVO.altura(x1, z1)) < 0.36;
        if (!serve || b !== com) fechar(); if (!serve) continue;
        if (com < 0) { com = b; ini = u; } fim = u;
      }
      fechar();
    }
  });
  return saida;
}
