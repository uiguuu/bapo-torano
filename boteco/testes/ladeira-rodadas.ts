// Roda partidas da ladeira conferindo as regras a cada passo e conta o que aconteceu. Executado em threads.
import { parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil, type Perfil } from './apoio/perfis.ts';
import type { TipoEvento } from '../src/sim/tipos.ts';
import { Fiscal } from './apoio/fiscal.ts';

export const LIMITE = 480;
export interface Caso { semente: number; /** 'jogo' é como a ladeira abre. */ perfil: Perfil | 'jogo'; moradores?: number; fiscal?: boolean }
export type Corrida = ReturnType<typeof correr>;
const GUARDA: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['despencou', 'rolou', 'caiu-no-carro', 'capotou', 'explodiu', 'atropelou', 'colidiu', 'vidro', 'rodas-empurrou', 'rodas-atropelou', 'rodas-tombou', 'rodas-soltou', 'incendio', 'bombeiros', 'mangueira-solta']);
export function correr({ semente, perfil, moradores = 120, fiscal = true }: Caso) {
  const r = rodadaPadrao('ladeira', semente), m = criarMundo({ ...r, moradores, ajustes: perfil === 'jogo' ? r.ajustes : doPerfil(perfil) }), f = fiscal ? new Fiscal(m) : null, marcos: string[] = [], t0 = performance.now();
  let erro = '', incidentes = 0;
  try {
    while (m.fase !== 'fim' && m.t < LIMITE) {
      if (!f) m.passo();
      for (const e of f ? f.passo() : m.drenar()) { if (e.tipo === 'incidente') incidentes++; if (GUARDA.has(e.tipo)) marcos.push(`${e.t.toFixed(1)} ${e.tipo}${e.carro ? '-carro' : ''} ${e.x.toFixed(0)},${e.z.toFixed(0)}`); }
    }
    f?.final(LIMITE);
  } catch (e) { erro = (e as Error).message.split('\n')[0]; }
  const c = m.contagem;
  return {
    semente, perfil, moradores, tipo: m.direcao.tipo as string, duracao: m.tFim, acabou: m.fase === 'fim', envolvidos: m.registro.length, porRegiao: m.envolvidosEm, mortes: m.mortes.length, apagoes: c.apagoes, arremessos: c.arremessos, acertos: c.acertos, comecou: m.registro.slice(0, 2).map((q) => q.quem).join(), vidros: c.vidros, explosoes: c.explosoes, jogados: c.jogados,
    despencaram: c.despencaram, rolaram: c.rolaram, noCarro: c.noCarro, quedasAltas: c.quedasAltas, capotagens: c.capotagens, rodadas: c.rodadas, empurradas: c.empurradas, chamas: c.chamas, molhados: c.molhados, bombeiros: m.brigada ? 1 : 0, atropelamentos: c.atropelamentos, incidentes, travados: f?.travados.map((x) => `${m.pessoas[x.quem].papel} ${x.estado} ${x.x.toFixed(1)},${x.z.toFixed(1)}`) ?? [], assinatura: m.assinatura(), marcos, erro, ms: (performance.now() - t0) / m.tick,
  };
}
if (parentPort && workerData?.itens) parentPort.postMessage((workerData.itens as Caso[]).map(correr));
