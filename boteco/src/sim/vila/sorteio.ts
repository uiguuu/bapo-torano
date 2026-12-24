import type { Limite } from '../planta.ts';
import { LOTES as TAMANHOS, nomeDe, tentar } from '../receitas/receitas.ts';
import { type Obra, type Tipo, TIPOS } from '../receitas/tipos.ts';
import { Rng } from '../rng.ts';
import { type Lote, LOTES, type Lugar } from './lotes.ts';
import { MESAS_DE_FORA, MOVEIS } from './moveis.ts';

/**
 * O bairro de cada rodada: que lugar abre em cada lote e com que interior. Mesma semente, mesmo bairro.
 * O sorteio é só dele. A briga tem o seu, e nenhum dos dois mexe no outro.
 */

/** Quantas pessoas cada tipo atrai e quantos podem existir no mesmo bairro. Do que é grande e chama atenção, basta um. */
const JEITO: Record<Tipo, { atracao: number; ate: number }> = {
  bar: { atracao: 9, ate: 1 }, padaria: { atracao: 8, ate: 2 }, mercado: { atracao: 11, ate: 2 }, farmacia: { atracao: 7, ate: 2 }, barbearia: { atracao: 6, ate: 2 }, restaurante: { atracao: 10, ate: 2 },
  igreja: { atracao: 9, ate: 1 }, cinema: { atracao: 13, ate: 1 }, samba: { atracao: 14, ate: 1 }, academia: { atracao: 9, ate: 2 }, oficina: { atracao: 8, ate: 2 }, saude: { atracao: 9, ate: 2 },
};
/** Quanto um tipo que ainda não apareceu tem mais chance que um repetido. */
const NOVIDADE = 4;
/** Sementes de receita testadas antes de passar para outro tipo. O bar não tem outro tipo e precisa de mais. */
const SEMENTES = 8, SEMENTES_DO_BAR = 40;
/** Chão livre do lado de fora de cada porta. */
const DEGRAU_DA_PORTA = 1;

/** O altar e a tela ficam na parede do fundo, que só funciona inteira e virada para quem assiste. */
const PRECISA_DE_FUNDO: ReadonlySet<Tipo> = new Set<Tipo>(['igreja', 'cinema']), OLHA_PARA_A_CAMERA: ReadonlySet<Tipo> = new Set<Tipo>(['igreja', 'cinema', 'samba']);
export function cabe(tipo: Tipo, l: Lote): boolean {
  const [min, max] = TAMANHOS[tipo], larg = l.x1 - l.x0, prof = l.z1 - l.z0, F = 0.001;
  return larg > min[0] - F && larg < max[0] + F && prof > min[1] - F && prof < max[1] + F && !(PRECISA_DE_FUNDO.has(tipo) && !l.altas?.includes('norte')) && !(OLHA_PARA_A_CAMERA.has(tipo) && l.rua === 'norte');
}
const SERVEM: readonly (readonly Tipo[])[] = LOTES.map((l, i) => (i ? TIPOS.filter((t) => t !== 'bar' && cabe(t, l)) : ['bar']));

const FORA: readonly Limite[] = [...MOVEIS, ...MESAS_DE_FORA.map((m) => ({ x0: m.x - 1, x1: m.x + 1, z0: m.z - 1, z1: m.z + 1 }))];
/** Nenhuma porta abre para um poste, uma árvore ou uma mesa de calçada. */
export function portasLivres(o: Obra, l: Lote): boolean {
  const cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, D = DEGRAU_DA_PORTA;
  return o.vaos.every(({ vidro, lado, de, ate }) => {
    if (vidro) return true;
    const emX = lado === 'norte' || lado === 'sul', f = emX ? { x0: cx + de, x1: cx + ate, z0: lado === 'sul' ? l.z1 : l.z0 - D, z1: lado === 'sul' ? l.z1 + D : l.z0 } : { x0: lado === 'leste' ? l.x1 : l.x0 - D, x1: lado === 'leste' ? l.x1 + D : l.x0, z0: cz + de, z1: cz + ate };
    return !FORA.some((r) => r.x0 < f.x1 && r.x1 > f.x0 && r.z0 < f.z1 && r.z1 > f.z0);
  });
}
const abrir = (l: Lote, tipo: Tipo, semente: number): Lugar | null => {
  const obra = tentar({ tipo, larg: l.x1 - l.x0, prof: l.z1 - l.z0, semente, rua: l.rua, saidas: l.saidas, janelas: l.janelas, altas: l.altas });
  return Array.isArray(obra) || !portasLivres(obra, l) ? null : { ...l, tipo, obra, nome: obra.nome, atracao: JEITO[tipo].atracao, x: (l.x0 + l.x1) / 2, z: (l.z0 + l.z1) / 2 };
};

export function sortearLugares(semente: number): Lugar[] {
  const r = new Rng(Math.imul(semente, 0x9e3779b1) ^ 0x51ed270b), quantos = new Map<Tipo, number>(), nomes = new Set<string>(), prontos: Lugar[] = [];
  const tentarTipo = (l: Lote, tipo: Tipo, vezes: number): Lugar | null => {
    for (let k = 0; k < vezes; k++) { const s = 1 + r.int(999_983); if (nomes.has(nomeDe(tipo, s))) continue; const q = abrir(l, tipo, s); if (q) return q; }
    return null;
  };
  /** Um tipo de cada vez, os que faltam no bairro primeiro na maioria das vezes, até um caber. */
  const ocupar = (l: Lote, i: number): Lugar => {
    const pesos = {} as Record<Tipo, number>; for (const t of SERVEM[i]) { const n = quantos.get(t) ?? 0; if (n < JEITO[t].ate) pesos[t] = n ? 1 : NOVIDADE; }
    while (Object.values(pesos).some((p) => p > 0)) { const t = r.peso(pesos), q = tentarTipo(l, t, i ? SEMENTES : SEMENTES_DO_BAR); if (q) return q; pesos[t] = 0; }
    return abrir(l, ...l.reserva)!;
  };
  // Quem tem menos escolha escolhe antes. Entre os que têm a mesma, a ordem muda a cada bairro.
  const ordem = LOTES.map((_, i) => ({ i, vez: SERVEM[i].length + r.n() * 0.9 })).sort((a, b) => a.vez - b.vez);
  for (const { i } of ordem) { const q = ocupar(LOTES[i], i); prontos[i] = q; quantos.set(q.tipo, (quantos.get(q.tipo) ?? 0) + 1); nomes.add(q.nome); }
  return prontos;
}
