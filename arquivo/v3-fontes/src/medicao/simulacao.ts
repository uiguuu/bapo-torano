import type { Mundo } from '../sim/mundo.ts';
import { resumir, type Resumo } from './estatistica.ts';
import { brigando, type Plano } from './plano.ts';

export interface MedidaSimulacao { msPorPasso: Resumo; brigandoEmMedia: number; assinatura: string }
/** Devolve o controle a quem chamou entre os lotes. No navegador deixa a página respirar; no Node não faz nada. */
export type Respiro = () => Promise<void> | void;

export async function aquecer(m: Mundo, passos: number, respiro: Respiro): Promise<void> {
  for (let i = 1; i <= passos; i++) { m.passo(); if (i % 100 === 0) { m.drenar(); await respiro(); } }
}

/** Passos seguidos, sem desenhar e sem esperar o monitor. */
export async function medirSimulacao(m: Mundo, plano: Plano, respiro: Respiro): Promise<MedidaSimulacao> {
  const amostras: number[] = [];
  let soma = 0;
  for (let l = 0; l < plano.lotes; l++) {
    const t0 = performance.now();
    for (let i = 0; i < plano.passosPorLote; i++) m.passo();
    amostras.push((performance.now() - t0) / plano.passosPorLote);
    m.drenar(); soma += brigando(m);
    await respiro();
  }
  return { msPorPasso: resumir(amostras), brigandoEmMedia: soma / plano.lotes, assinatura: m.assinatura() };
}
