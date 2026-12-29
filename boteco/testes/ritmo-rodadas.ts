// Mede o ritmo de uma rodada como o jogo abre: pausas sem ninguém brigando, quem sobrou e quanto durou. Executado em threads.
import { parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { hostil, vivo } from '../src/sim/estados.ts';
import type { TipoEvento } from '../src/sim/tipos.ts';

/** Muito além de qualquer rodada normal: quem chega aqui travou. */
export const LIMITE = 900;
export interface CasoRitmo { semente: number; moradores?: number }
export type Ritmo = ReturnType<typeof medirRitmo>;
/** Pancada, arremesso ou tiro: o que quem assiste percebe como briga. */
const ACAO: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['golpe', 'impacto', 'arremesso', 'jogou', 'tiro', 'mesa-virou', 'explodiu', 'atropelou']);

export function medirRitmo({ semente, moradores = 120 }: CasoRitmo) {
  const m = criarMundo({ ...rodadaPadrao('ladeira', semente), moradores }), pausas: number[] = [];
  let ultima = -1, parado = 0, briga = 0;
  while (m.fase !== 'fim' && m.t < LIMITE) {
    m.passo();
    const agiu = m.drenar().some((e) => ACAO.has(e.tipo));
    if (m.tPrimeiroGolpe < 0) continue;
    if (agiu) { if (ultima >= 0) pausas.push(m.t - ultima); ultima = m.t; }
    if (m.pessoas.some(hostil)) briga++; else parado++;
  }
  const gente = m.pessoas.filter((p) => p.papel !== 'bombeiro'), vivos = gente.filter(vivo);
  return {
    semente, acabou: m.fase === 'fim', duracao: m.t, vivos: vivos.length, total: gente.length, porcento: (100 * vivos.length) / gente.length,
    envolvidos: gente.filter((p) => p.envolvido).length, golpes: m.contagem.golpes, maiorPausa: Math.max(0, ...pausas), pausasLongas: pausas.filter((x) => x > 8).length,
    parado: parado / 60, briga: briga / 60, semGolpe: m.registro.length === 0, disposicao: vivos.reduce((s, p) => s + p.disposicao, 0) / (vivos.length || 1), assinatura: m.assinatura(),
  };
}
if (parentPort && workerData?.itens) parentPort.postMessage((workerData.itens as CasoRitmo[]).map(medirRitmo));
