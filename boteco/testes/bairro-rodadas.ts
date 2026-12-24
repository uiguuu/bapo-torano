// Roda partidas do quarteirão conferindo as regras a cada passo. Executado em threads por bairro.test.ts.
import { parentPort, workerData } from 'node:worker_threads';
import { QUARTEIRAO } from '../src/sim/bairro/quarteirao.ts';
import { Mundo, type Rotas } from '../src/sim/mundo.ts';
import { doPerfil, type Perfil } from '../src/sim/perfis.ts';
import { Fiscal } from './apoio/fiscal.ts';

export const LIMITE = 480;
export interface Caso { semente: number; habitantes: number; rotas: Rotas; perfil: Perfil['id'] }
export function correrBairro({ semente, habitantes, rotas, perfil }: Caso) {
  const m = new Mundo(semente, { planta: QUARTEIRAO, habitantes, rotas, ajustes: doPerfil(perfil) }), f = new Fiscal(m), passaram = new Set<number>();
  let incidentes = 0, trocas = 0, antes = m.pessoas.map((p) => p.regiao);
  while (m.fase !== 'fim' && m.t < LIMITE) {
    for (const e of f.passo()) if (e.tipo === 'incidente') incidentes++;
    if (m.tick % 30 === 0) { m.pessoas.forEach((p, i) => { if (p.regiao !== antes[i]) { trocas++; passaram.add(i); } }); antes = m.pessoas.map((p) => p.regiao); }
  }
  f.final(LIMITE);
  const fora = m.registro.find((e) => e.regiao !== 0);
  return {
    semente, perfil, moradores: m.pessoas.length, vidros: m.contagem.vidros, explosoes: m.contagem.explosoes, tipo: m.direcao.tipo, duracao: m.tFim, envolvidos: m.registro.length, porRegiao: m.envolvidosEm, saiu: fora ? fora.t : -1, mortes: m.mortes.length, apagoes: m.contagem.apagoes, incidentes, trocas, circularam: passaram.size,
    travados: f.travados.length, assinatura: m.assinatura(), registros: m.registro.length === new Set(m.registro.map((e) => e.quem)).size,
  };
}
if (parentPort) parentPort.postMessage((workerData.itens as Caso[]).map(correrBairro));
