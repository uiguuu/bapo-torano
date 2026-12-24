// thread do auditar.ts: roda cada caso com o fiscal ligado, volta no tempo no meio e confere se dá no mesmo, e anota o que serve de atalho.
import { parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { digital } from '../../src/jogo/codigo.ts';
import { escreverEndereco } from '../../src/jogo/endereco.ts';
import { focos } from '../../src/sim/focos.ts';
import { fotografar, revelar } from '../../src/sim/foto.ts';
import { DT } from '../../src/sim/parametros.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import { Fiscal } from './fiscal.ts';

export interface CasoAuditado { s: number; perfil: Perfil['id']; rotas: 'natural' | 'novas'; moradores: number }
export type Auditada = ReturnType<typeof auditar>;
export const LIMITE = 480;
/** Trecho conferido na volta no tempo, em passos: tira a foto 10 s depois do primeiro golpe e compara 15 s adiante. */
const FOTO = 600, TRECHO = 900;

function auditar({ s, perfil, rotas, moradores }: CasoAuditado) {
  const rodada = { ...rodadaPadrao('quarteirao', s), moradores, rotas, ajustes: doPerfil(perfil) }, m = criarMundo(rodada), f = new Fiscal(m);
  const marcos: { t: number; tipo: string; x: number; z: number; regiao: number; forca: number }[] = [], mortes: number[] = [], emRegiao: number[] = m.envolvidosEm.map(() => -1);
  let erro = '', maisFocos = 0, soma = 0, n = 0, golpeEm = -1, foto: ReturnType<typeof fotografar> | null = null, esperado = '', incidentes = 0;
  try {
    while (m.fase !== 'fim' && m.t < LIMITE) {
      for (const e of f.passo()) {
        if (e.tipo === 'incidente') incidentes++;
        if (e.tipo === 'golpe' && golpeEm < 0) golpeEm = m.tick;
        if (e.tipo === 'morreu') mortes.push(+e.t.toFixed(1));
        if (['vidro', 'explodiu', 'atropelou', 'capotou', 'colidiu', 'jogou', 'incidente'].includes(e.tipo)) marcos.push({ t: +e.t.toFixed(1), tipo: e.tipo, x: +e.x.toFixed(1), z: +e.z.toFixed(1), regiao: e.regiao, forca: +(e.forca ?? 0).toFixed(1) });
      }
      if (golpeEm >= 0 && m.tick === golpeEm + FOTO) foto = fotografar(m);
      if (foto && m.tick === foto.tick + TRECHO) esperado = m.assinatura();
      m.registro.forEach((r) => { if (emRegiao[r.regiao] < 0) emRegiao[r.regiao] = +r.t.toFixed(1); });
      if (m.tick % 30 === 0 && m.fase === 'confusao') { const g = focos(m).length; n++; soma += g; maisFocos = Math.max(maisFocos, g); }
    }
    f.final(LIMITE);
    if (incidentes > 1) erro = `${incidentes} incidentes iniciais`;
    if (m.registro.length !== new Set(m.registro.map((r) => r.quem)).size) erro = 'alguém entrou duas vezes na briga';
  } catch (e) { erro = (e as Error).message.split('\n')[0]; }
  const total = m.pessoas.length, causas: Record<string, number> = {}; for (const x of m.mortes) causas[x.causa] = (causas[x.causa] ?? 0) + 1;
  const fora = m.registro.find((r) => r.regiao !== 0), passos = m.tick, saida = {
    s, perfil, rotas, moradores: total, tipo: m.direcao.tipo as string, t: +m.tFim.toFixed(1), golpe: +m.tPrimeiroGolpe.toFixed(1), env: m.registro.length, mortos: m.mortes.length, apagoes: m.contagem.apagoes, golpes: m.contagem.golpes, acertos: m.contagem.acertos,
    fora: fora ? +fora.t.toFixed(1) : -1, foraQuem: fora ? m.pessoas[fora.quem].nome : '', foraOnde: fora ? fora.regiao : -1, por: [...m.envolvidosEm], emRegiao, focosMax: maisFocos, focosMedia: +(soma / (n || 1)).toFixed(2),
    vidros: m.contagem.vidros, explosoes: m.contagem.explosoes, atropelamentos: m.contagem.atropelamentos, capotagens: m.contagem.capotagens, causas, marcos, mortes, travados: f.travados.map((x) => ({ quem: m.pessoas[x.quem].nome, estado: x.estado, t: +x.t.toFixed(1), x: +x.x.toFixed(1), z: +x.z.toFixed(1) })),
    passos, assinatura: digital(m), endereco: escreverEndereco(rodada), erro, revisao: 'curta' as 'igual' | 'diferente' | 'curta',
  };
  if (foto && esperado && !erro) { revelar(m, foto); for (let i = 0; i < TRECHO; i++) { m.passo(); m.drenar(); } saida.revisao = m.assinatura() === esperado ? 'igual' : 'diferente'; if (saida.revisao === 'diferente') saida.erro = `a revisão divergiu em ${(foto.tick * DT).toFixed(1)} s`; }
  return saida;
}
if (parentPort) parentPort.postMessage((workerData.itens as CasoAuditado[]).map(auditar));
