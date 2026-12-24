import { BAGUNCA } from '../sim/parametros.ts';
import type { Evento, TipoEvento } from '../sim/tipos.ts';

/**
 * Junta acontecimentos soltos numa jogada: quem começou, o que veio atrás e o que foi creditado.
 * Não adivinha culpa. Só liga o que a simulação já deu ao mesmo responsável, perto no tempo e com a mesma pessoa ou no mesmo lugar.
 */
export interface Jogada {
  /** Responsável segundo a simulação, ou -1 num acidente sem dono. */
  autor: number;
  passos: Evento[];
  inicio: number; fim: number;
  valor: number;
  /** Por que o responsável estava brigando com a primeira vítima, se a rodada registrou. */
  motivo: Evento | null;
  feridos: number; eliminados: number;
  /** Pontos dados ao responsável por estes passos, sem o dano comum de cada pancada. */
  pontos: number;
}

/** O que pode fazer parte de uma jogada e quanto chama atenção. */
const PESO: Partial<Record<TipoEvento, number>> = {
  agarrou: 0.2, jogou: 1, vidro: 3, despencou: 1.5, 'queda-alta': 4, rolou: 3, 'caiu-no-carro': 9, colidiu: 3, capotou: 8, vazou: 2, explodiu: 8, atropelou: 5, incendio: 5, bombeiros: 4, 'mangueira-solta': 4,
  'rodas-empurrou': 5, 'rodas-atropelou': 5, 'rodas-tombou': 2, 'mesa-virou': 1, impacto: 1, 'tiro-acertou': 3, desmaiou: 1, morreu: 3,
};
const FAZ_QUEM_AGE: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['agarrou', 'jogou', 'rodas-empurrou', 'mesa-virou', 'impacto']);
const DE_CARRO: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['caiu-no-carro', 'colidiu', 'capotou', 'vazou', 'explodiu', 'atropelou', 'incendio']);
/** Como um corpo vai parar na rua: dali em diante, o que o carro do mesmo responsável fizer faz parte da história. */
const ATE_A_RUA: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['jogou', 'queda-alta', 'despencou', 'rolou']);
/** Segundos e metros que ainda ligam um passo ao seguinte. Carro e fogo levam a história mais longe. */
const ESPERA = 6, ESPERA_CARRO = 9, PERTO = 4, PERTO_CARRO = 11, MAX_LISTA = 8;

const autorDe = (e: Evento) => e.credito ?? (FAZ_QUEM_AGE.has(e.tipo) ? e.a : e.tipo === 'morreu' || e.tipo === 'desmaiou' ? e.b : -1);
/** Quem sofreu: em "a jogou b" é b; em "a caiu" é a. */
export const vitimaDe = (e: Evento) => (FAZ_QUEM_AGE.has(e.tipo) && e.tipo !== 'mesa-virou' && e.tipo !== 'rodas-empurrou' ? e.b : e.a === autorDe(e) ? -1 : e.a);

function liga(j: Jogada, e: Evento): boolean {
  const v = vitimaDe(e);
  return j.passos.some((p) => {
    const carro = DE_CARRO.has(e.tipo) && (DE_CARRO.has(p.tipo) || (j.autor >= 0 && ATE_A_RUA.has(p.tipo))), dt = e.t - p.t;
    if (dt > (carro ? ESPERA_CARRO : ESPERA)) return false;
    return (v >= 0 && vitimaDe(p) === v) || Math.hypot(p.x - e.x, p.z - e.z) < (carro ? PERTO_CARRO : PERTO);
  });
}

export function jogadas(eventos: readonly Evento[]): Jogada[] {
  const todas: Jogada[] = []; let abertas: Jogada[] = [], incendio: Jogada | null = null;
  for (const e of eventos) {
    if (PESO[e.tipo] === undefined) continue;
    abertas = abertas.filter((j) => e.t - j.fim < ESPERA_CARRO);
    const autor = autorDe(e); let j: Jogada | null | undefined = e.tipo === 'bombeiros' || (e.tipo === 'mangueira-solta' && autor < 0) ? incendio : abertas.findLast((q) => q.autor === autor && liga(q, e));
    if (!j) { if (e.tipo === 'bombeiros') continue; j = { autor, passos: [], inicio: e.t, fim: e.t, valor: 0, motivo: null, feridos: 0, eliminados: 0, pontos: 0 }; todas.push(j); abertas.push(j); }
    j.passos.push(e); j.fim = e.t; if (e.tipo === 'incendio' && !incendio) incendio = j;
  }
  return todas.filter((j) => new Set(j.passos.map((p) => p.tipo)).size > 1).map((j) => fechar(j, eventos)).filter((j) => j.valor >= 4).sort((a, b) => b.valor - a.valor).slice(0, MAX_LISTA);
}

function fechar(j: Jogada, eventos: readonly Evento[]): Jogada {
  const vistos = new Map<TipoEvento, number>(), feridos = new Set<number>(), envolvidos = new Set(j.passos.map(vitimaDe).filter((v) => v >= 0));
  for (const p of j.passos) { const n = vistos.get(p.tipo) ?? 0; vistos.set(p.tipo, n + 1); j.valor += PESO[p.tipo]! / (1 + n * 2); }
  const primeira = vitimaDe(j.passos[0]);
  for (const e of eventos) {
    if (e.t > j.fim + 0.5) break;
    if (e.t < j.inicio - 0.02) { if (j.autor >= 0 && (e.tipo === 'incidente' || e.tipo === 'comprou') && ((e.a === j.autor && e.b === primeira) || (e.tipo === 'incidente' && e.b === j.autor && e.a === primeira))) j.motivo = e; continue; }
    const perto = envolvidos.has(e.tipo === 'pontuou' ? e.b : e.a) || j.passos.some((p) => Math.abs(p.t - e.t) < 0.03 && Math.hypot(p.x - e.x, p.z - e.z) < PERTO_CARRO);
    if (!perto || (e.credito ?? -1) !== j.autor) continue;
    if (e.tipo === 'ferido') feridos.add(e.a);
    else if (e.tipo === 'pontuou') j.pontos += BAGUNCA.pontos[e.feito!];
  }
  j.feridos = feridos.size; j.eliminados = new Set(j.passos.filter((p) => p.tipo === 'morreu').map((p) => p.a)).size;
  return j;
}
