// Corre casos de referência e devolve assinatura, duração e pontos. fontes diz de qual cópia do código vem a simulação.
import { parentPort, workerData } from 'node:worker_threads';
export interface Caso { tipo: 'boteco' | 'patio'; semente: number; ajustes?: Record<string, number>; habitantes?: number; limite: number }
export interface Marca { assinatura: string; fase: string; pontos: string }

const { itens, fontes } = workerData as { itens: Caso[]; fontes: string };
const { Mundo } = await import(new URL('sim/mundo.ts', fontes).href), { AJUSTES_PADRAO } = await import(new URL('sim/parametros.ts', fontes).href);
const { patio } = await import(new URL('sim/planta.ts', fontes).href), { pontos } = await import(new URL('sim/regras/bagunca.ts', fontes).href);
parentPort!.postMessage(itens.map((c): Marca => {
  const ajustes = { ...AJUSTES_PADRAO, ...c.ajustes };
  const m = c.tipo === 'boteco' ? new Mundo(c.semente, { ajustes }) : new Mundo(c.semente, { ajustes, planta: patio(Math.ceil(c.habitantes! / 26)), habitantes: c.habitantes });
  while (m.fase !== 'fim' && m.t < c.limite) { m.passo(); m.drenar(); }
  return { assinatura: m.assinatura(), fase: m.fase, pontos: m.pessoas.map(pontos).join(',') };
}));
