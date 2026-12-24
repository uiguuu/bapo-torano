import { BEBER, roda, VER } from '../bairro/desenho-paradas.ts';
import type { Equipe, Parada } from '../bairro/tipos.ts';
import type { Limite, Mesa, Ret } from '../planta.ts';
import { dist, type Ponto } from '../util.ts';
import { type Lugar, LUGARES } from './lotes.ts';
import { noMapa } from './lugares.ts';
import { indice, type Pedaco, PEDACOS, pedacoEm } from './regioes.ts';
import { ESCADA1, ESCADA2, LIMITE, RELEVO } from './terreno.ts';

/** Num mapa deste tamanho, desenhar à mão cada conversa seria inviável. Aqui o chão livre vira rodinhas, paradas e refúgios, sempre os mesmos: nada é sorteado. */

export interface Passagem { x: number; z: number; largura: number; liga: [number, number] }
/** O que já ocupa o chão. */
export interface Ocupado { fixos: readonly Limite[]; mesas: readonly Mesa[]; vaos: readonly Ponto[] }

const acaso = (x: number, z: number, k: number) => { const n = Math.imul(Math.round(x * 100) * 73856093 ^ Math.round(z * 100) * 19349663 ^ k * 83492791, 2654435761); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
const afastado = (r: Limite, x: number, z: number, f: number) => x < r.x0 - f || x > r.x1 + f || z < r.z0 - f || z > r.z1 + f;
export const vazio = (o: Ocupado, x: number, z: number, f: number, daMesa: number) => x > LIMITE.x0 + f && x < LIMITE.x1 - f && z > LIMITE.z0 + f && z < LIMITE.z1 - f && o.fixos.every((r) => afastado(r, x, z, f)) && o.mesas.every((m) => dist(m, { x, z }) > daMesa);
const plano = (x: number, z: number, r: number) => { const y = RELEVO.altura(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(RELEVO.altura(x + dx, z + dz) - y) < 0.24); };
const naEscada = (x: number, z: number) => [ESCADA1, ESCADA2].some((e) => x > e.x0 - 0.6 && x < e.x1 + 0.6 && z > e.z0 - 1.2 && z < e.z1 + 1.2);
/** Pontos de uma região em xadrez, com um desvio pequeno e fixo. */
function xadrez(p: Pedaco, i: number, passo: number, k: number): Ponto[] {
  return p.areas.flatMap((a) => { const l: Ponto[] = []; for (let z = a.z0 + 0.6; z < a.z1 - 0.3; z += passo) for (let x = a.x0 + 0.6; x < a.x1 - 0.3; x += passo) { const q = { x: x + (acaso(x, z, k) - 0.5) * passo * 0.6, z: z + (acaso(z, x, k + 1) - 0.5) * passo * 0.6 }; if (pedacoEm(q.x, q.z) === i) l.push(q); } return l; });
}

/** Os pontos que a receita já desenhou. */
const daObra = (l: Lugar): { paradas: Parada[]; equipe: Equipe } => { const regiao = indice(l.nome); return { paradas: l.obra.paradas.map((q) => ({ ...noMapa(l, q), regiao })), equipe: { regiao, quantos: l.obra.equipe, postos: l.obra.postos.map((q) => noMapa(l, q)) } }; };

/** Rodinhas de conversa onde cabe, depois gente avulsa olhando o movimento. */
export function criarParadas(o: Ocupado): { paradas: Parada[]; equipes: Equipe[] } {
  const paradas: Parada[] = [], equipes: Equipe[] = [], centros: Ponto[] = [];
  for (const l of LUGARES) { const d = daObra(l); paradas.push(...d.paradas); if (d.equipe.quantos) equipes.push(d.equipe); }
  const longe = (x: number, z: number, daRoda: number, daParada: number, doVao: number) => centros.every((c) => dist(c, { x, z }) > daRoda) && paradas.every((q) => dist(q, { x, z }) > daParada) && o.vaos.every((v) => dist(v, { x, z }) > doVao) && !naEscada(x, z);
  PEDACOS.forEach((p, i) => {
    if (!p.papo) return;
    const metros = p.areas.reduce((s, a) => s + (a.x1 - a.x0) * (a.z1 - a.z0), 0), quantas = Math.round(metros / p.papo); let feitas = 0;
    for (const q of xadrez(p, i, 1.2, 3).sort((a, b) => acaso(a.x, a.z, 7) - acaso(b.x, b.z, 7))) {
      if (feitas >= quantas) break;
      const n = [2, 3, 3, 4][Math.floor(acaso(q.x, q.z, 11) * 4)], r = n > 2 ? 0.92 : 0.8; if (!vazio(o, q.x, q.z, r, 1.8) || !plano(q.x, q.z, 0.7) || !longe(q.x, q.z, 2, 1.3, 1.5)) continue;
      const gente = roda(i, q.x, q.z, n, acaso(q.x, q.z, 13) * 6); if (gente.some((g) => pedacoEm(g.x, g.z) !== i)) continue; // ninguém conversa com um pé no asfalto
      centros.push(q); paradas.push(...gente); feitas++;
    }
  });
  PEDACOS.forEach((p, i) => { // avulsos
    if (!p.papo) return; let feitos = 0; const quantos = Math.round(p.areas.reduce((s, a) => s + (a.x1 - a.x0) * (a.z1 - a.z0), 0) / (p.papo * 2.2));
    for (const q of xadrez(p, i, 1.1, 21).sort((a, b) => acaso(a.x, a.z, 23) - acaso(b.x, b.z, 23))) {
      if (feitos >= quantos) break; if (!vazio(o, q.x, q.z, 0.42, 1.4) || !plano(q.x, q.z, 0.4) || !longe(q.x, q.z, 1.5, 0.95, 1.1)) continue;
      const u = acaso(q.x, q.z, 29); paradas.push({ ...q, dir: u < 0.55 ? 0 : (u - 0.55) * 14, regiao: i, gestos: u < 0.8 ? VER : BEBER }); feitos++;
    }
  });
  return { paradas, equipes };
}

/** Cantos para onde correr: em cada região, os pontos livres mais afastados entre si. */
export function criarRefugios(o: Ocupado): (Ponto & { regiao: number })[] {
  return PEDACOS.flatMap((p, i) => {
    if (i === 0 || p.nome.startsWith('Avenida') || p.nome.startsWith('Escad')) return [];
    const livres = xadrez(p, i, 1.1, 41).filter((q) => vazio(o, q.x, q.z, 0.45, 1.3) && plano(q.x, q.z, 0.3)); if (!livres.length) return [];
    const metros = p.areas.reduce((s, a) => s + (a.x1 - a.x0) * (a.z1 - a.z0), 0), escolhidos = [livres[0]], n = Math.min(7, Math.max(3, Math.round(metros / 28)));
    while (escolhidos.length < Math.min(n, livres.length)) { let melhor = livres[0], md = -1; for (const q of livres) { const d = Math.min(...escolhidos.map((e) => dist(e, q))); if (d > md) { md = d; melhor = q; } } escolhidos.push(melhor); }
    return escolhidos.map((q) => ({ ...q, regiao: i }));
  });
}

const PASSO = 0.5, DENTRO = 0.35, TRECHO = 4.4;
/** Onde duas regiões abertas se encostam sem parede nem degrau, há uma passagem a cada poucos metros. */
export function criarPassagens(fixos: readonly Ret[]): Passagem[] {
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
