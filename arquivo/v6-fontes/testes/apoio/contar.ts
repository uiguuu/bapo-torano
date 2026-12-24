// thread do medir-perfis.ts: roda rodadas sem fiscal, só para contar. Muito mais rápido que o olhar.ts.
import { parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { focos } from '../../src/sim/focos.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import { AJUSTES_PADRAO, type Ajustes } from '../../src/sim/parametros.ts';

export interface Pedido { s: number; perfil: Perfil['id'] | Partial<Ajustes>; rotas?: 'natural' | 'novas'; moradores?: number }
export type Conta = ReturnType<typeof contar>;
function contar({ s, perfil, rotas = 'natural', moradores = 120 }: Pedido) {
  const ajustes = typeof perfil === 'string' ? doPerfil(perfil) : { ...AJUSTES_PADRAO, ...perfil }, m = criarMundo({ ...rodadaPadrao('quarteirao', s), moradores, ajustes, rotas });
  let maisFocos = 0, soma = 0, n = 0; const t0 = performance.now(), sorte = m.pessoas.length;
  while (m.fase !== 'fim' && m.t < 900) { m.passo(); m.drenar(); if (m.tick % 60 === 0 && m.fase === 'confusao') { const f = focos(m).length; n++; soma += f; maisFocos = Math.max(maisFocos, f); } }
  const fora = m.registro.find((e) => e.regiao !== 0);
  const causas: Record<string, number> = {}; for (const x of m.mortes) causas[x.causa] = (causas[x.causa] ?? 0) + 1;
  return { s, tipo: m.direcao.tipo, t: Math.round(m.tFim), acabou: m.fase === 'fim', env: m.registro.length / sorte, mortos: m.mortes.length / sorte, mortosEnv: m.registro.length ? m.mortes.length / m.registro.length : 0, fora: fora ? Math.round(fora.t - m.tPrimeiroGolpe) : -1, regioes: m.envolvidosEm.filter((x) => x).length, focosMax: maisFocos, focosMedia: soma / (n || 1), vidros: m.contagem.vidros, explosoes: m.contagem.explosoes, causas, ms: (performance.now() - t0) / m.tick };
}
parentPort!.postMessage((workerData.itens as Pedido[]).map(contar));
