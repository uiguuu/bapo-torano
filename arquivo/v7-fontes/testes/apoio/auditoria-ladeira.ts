// thread do auditar-ladeira.ts: cada rodada normal com o fiscal ligado, uma volta no tempo conferida no meio e o que aconteceu de notável.
import { parentPort, workerData } from 'node:worker_threads';
import { jogadas } from '../../src/jogo/cadeia.ts';
import { digital } from '../../src/jogo/codigo.ts';
import { Cronica } from '../../src/jogo/cronica.ts';
import { escreverEndereco } from '../../src/jogo/endereco.ts';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { fotografar, revelar } from '../../src/sim/foto.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import type { TipoEvento } from '../../src/sim/tipos.ts';
import { titulo } from '../../src/ui/jogadas.ts';
import { Fiscal } from './fiscal.ts';

export interface CasoLadeira { s: number; perfil: Perfil['id']; moradores: number }
export type AuditadaLadeira = ReturnType<typeof auditar>;
export const LIMITE = 480;
/** Foto 10 s depois do primeiro golpe, conferida 15 s adiante. */
const FOTO = 600, TRECHO = 900;
const NOTAVEIS: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['vidro', 'despencou', 'queda-alta', 'caiu-no-carro', 'rolou', 'colidiu', 'capotou', 'explodiu', 'atropelou', 'incendio', 'bombeiros', 'rodas-empurrou', 'rodas-atropelou', 'incidente', 'mangueira-solta']);

function auditar({ s, perfil, moradores }: CasoLadeira) {
  const rodada = { ...rodadaPadrao('ladeira', s), moradores, ajustes: doPerfil(perfil) }, m = criarMundo(rodada), f = new Fiscal(m), c = new Cronica(), marcos: { t: number; tipo: string; x: number; z: number; carro: boolean }[] = [];
  let erro = '', golpeEm = -1, foto: ReturnType<typeof fotografar> | null = null, esperado = '', incidentes = 0, maisFogo = 0; const t0 = performance.now();
  try {
    while (m.fase !== 'fim' && m.t < LIMITE) {
      const ev = f.passo(); c.anotar(m.tick, ev);
      for (const e of ev) { if (e.tipo === 'incidente') incidentes++; if (e.tipo === 'golpe' && golpeEm < 0) golpeEm = m.tick; if (NOTAVEIS.has(e.tipo)) marcos.push({ t: +e.t.toFixed(1), tipo: e.tipo, x: +e.x.toFixed(1), z: +e.z.toFixed(1), carro: !!e.carro }); }
      maisFogo = Math.max(maisFogo, m.chamas.length);
      if (golpeEm >= 0 && m.tick === golpeEm + FOTO) foto = fotografar(m); if (foto && m.tick === foto.tick + TRECHO) esperado = digital(m);
    }
    f.final(LIMITE); if (incidentes > 1) erro = `${incidentes} incidentes iniciais`;
  } catch (e) { erro = (e as Error).message.split('\n')[0]; }
  const k = m.contagem, causas: Record<string, number> = {}; for (const x of m.mortes) causas[x.causa] = (causas[x.causa] ?? 0) + 1;
  const saida = {
    s, perfil, moradores, tipo: m.direcao.tipo as string, t: +m.tFim.toFixed(1), env: m.registro.length, mortos: m.mortes.length, sobreviventes: m.pessoas.length - m.mortes.length, por: [...m.envolvidosEm], golpes: k.golpes, vidros: k.vidros, jogados: k.jogados, despencaram: k.despencaram, quedasAltas: k.quedasAltas, rolaram: k.rolaram, noCarro: k.noCarro, capotagens: k.capotagens,
    explosoes: k.explosoes, atropelamentos: k.atropelamentos, rodadas: k.rodadas, empurradas: k.empurradas, incendios: k.chamas, maisFogo, bombeiros: m.brigada?.jatos.length ? 1 : 0, molhados: k.molhados, causas, marcos,
    jogadas: jogadas(c.eventos).slice(0, 4).map((j) => ({ titulo: titulo(j), valor: +j.valor.toFixed(1), inicio: +j.inicio.toFixed(1), fim: +j.fim.toFixed(1), autor: m.pessoas[j.autor]?.nome ?? '', tipos: [...new Set(j.passos.map((p) => p.tipo))] })),
    travados: f.travados.map((x) => ({ quem: m.pessoas[x.quem].papel, estado: x.estado, t: +x.t.toFixed(1), x: +x.x.toFixed(1), z: +x.z.toFixed(1) })), passos: m.tick, ms: +((performance.now() - t0) / m.tick).toFixed(2), assinatura: digital(m), endereco: escreverEndereco(rodada), erro, revisao: 'curta' as 'igual' | 'diferente' | 'curta',
  };
  if (foto && esperado && !erro) { revelar(m, foto); for (let i = 0; i < TRECHO; i++) { m.passo(); m.drenar(); } saida.revisao = digital(m) === esperado ? 'igual' : 'diferente'; if (saida.revisao === 'diferente') saida.erro = 'a revisão divergiu'; }
  return saida;
}
if (parentPort) parentPort.postMessage((workerData.itens as CasoLadeira[]).map(auditar));
