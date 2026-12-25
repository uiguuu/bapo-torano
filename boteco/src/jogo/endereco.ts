import { type Ajustes, AJUSTES_PADRAO, LIMITES_AJUSTE } from '../sim/parametros.ts';
import { type Ensaio, ENSAIOS } from '../sim/ensaio.ts';
import { LOTACAO, type Mapa, type Rodada, rodadaPadrao } from './partida.ts';

/**
 * A rodada cabe no endereço da página: #mapa=ladeira&rodada=8&preparo=0.25. Quem abrir vê a mesma coisa.
 * Ajuste que não aparece vale o de AJUSTES_PADRAO. Endereço de um mapa que já saiu do jogo abre a ladeira com o mesmo número de rodada.
 */

export const NOMES_AJUSTE = Object.keys(AJUSTES_PADRAO) as (keyof Ajustes)[];
const MAPAS: readonly Mapa[] = ['ladeira', 'vila'];
/** Estavam em endereços e códigos das versões 3 a 11. */
const APOSENTADOS: readonly string[] = ['quarteirao', 'boteco', 'patio'];
/** De onde os ajustes partem num endereço com rodada. A ladeira parte do ritmo de base; a vila, dos seus. */
const base = (mapa: Mapa): Ajustes => (mapa === 'vila' ? rodadaPadrao(mapa, 1).ajustes : AJUSTES_PADRAO);

export function ajustar(nome: keyof Ajustes, valor: number): number {
  const [min, max] = LIMITES_AJUSTE[nome];
  return Number.isFinite(valor) ? Math.min(max, Math.max(min, valor)) : AJUSTES_PADRAO[nome];
}
export const mudados = (a: Ajustes, mapa: Mapa) => NOMES_AJUSTE.filter((n) => a[n] !== base(mapa)[n]);
export const caber = (mapa: Mapa, moradores: number) => Math.min(LOTACAO[mapa].max, Math.max(LOTACAO[mapa].min, moradores));

const ENSAIO = Object.keys(ENSAIOS) as Ensaio[];
export const conheceMapa = (nome: string) => MAPAS.some((m) => m === nome) || APOSENTADOS.includes(nome);

export interface Pedido { rodada: Omit<Rodada, 'semente'> & { semente: number | null }; /** Instante para abrir, em segundos. */ t: number | null; /** De onde olhar ao abrir. Não faz parte da rodada nem da conferência. */ olhar?: Olhar }
/** Um ponto do mapa com quantos metros cabem na altura da tela, ou a câmera automática. */
export type Olhar = 'auto' | { x: number; z: number; altura: number };
/** olhar=-2,11,6 ou olhar=auto. Qualquer outra coisa é ignorada. */
function lerOlhar(v: string | null): Olhar | undefined {
  if (v === 'auto') return v; const m = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,2}(?:\.\d+)?),(\d{1,2}(?:\.\d+)?)$/.exec(v ?? ''); return m ? { x: +m[1], z: +m[2], altura: Math.max(3, +m[3]) } : undefined;
}

export function lerEndereco(hash: string): Pedido {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const inteiro = (n: string) => (/^\d{1,6}$/.test(q.get(n) ?? '') ? Number(q.get(n)) : null);
  const semente = inteiro('rodada'), dito = q.get('mapa'), mapa = MAPAS.find((m) => m === dito);
  // Sem um mapa de hoje, o resto do endereço falava de outro lugar e de outras regras: só o número da rodada ainda vale.
  if (!mapa && (dito || semente !== null)) return { rodada: { ...rodadaPadrao('ladeira', 1), semente }, t: null };
  return ler(q, mapa ?? 'ladeira', semente, !!mapa && !(mapa === 'ladeira' && q.size === 1), inteiro('moradores'));
}
function ler(q: URLSearchParams, mapa: Mapa, semente: number | null, daBase: boolean, moradores: number | null): Pedido {
  const ajustes = { ...(daBase ? base(mapa) : rodadaPadrao(mapa, 1).ajustes) };
  for (const n of NOMES_AJUSTE) if (q.has(n)) ajustes[n] = ajustar(n, parseFloat(q.get(n)!));
  const t = parseFloat(q.get('t') ?? ''), olhar = lerOlhar(q.get('olhar'));
  const ensaio = mapa === 'ladeira' ? ENSAIO.find((e) => e === q.get('demonstracao')) ?? null : null;
  return {
    rodada: { mapa, semente, ajustes, moradores: caber(mapa, moradores ?? LOTACAO[mapa].padrao), ensaio },
    t: Number.isFinite(t) && t > 0 ? Math.min(3600, t) : null, ...(olhar && { olhar }),
  };
}
/** O endereço descreve uma rodada que este jogo conhece? Sem isto, um endereço de uma versão futura abriria outro lugar. */
export function pedidoCompleto(hash: string): boolean {
  const mapa = new URLSearchParams(hash.replace(/^#/, '')).get('mapa'); return (!mapa || conheceMapa(mapa)) && lerEndereco(hash).rodada.semente !== null;
}
export function escreverEndereco(r: Rodada, t = 0): string {
  const q = new URLSearchParams({ mapa: r.mapa, rodada: String(r.semente), moradores: String(r.moradores) });
  if (r.ensaio) q.set('demonstracao', r.ensaio);
  for (const n of mudados(r.ajustes, r.mapa)) q.set(n, String(r.ajustes[n]));
  if (t > 0) q.set('t', String(Math.round(t * 100) / 100));
  return `#${q}`;
}
