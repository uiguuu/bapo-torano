// thread do comparar-briga.ts: uma rodada da ladeira vista por causa. Onde a briga morre, quem espera, quem corre à toa, quanto os golpes variam e por onde a confusão passa.
import { parentPort, workerData } from 'node:worker_threads';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { deitado, hostil, noAr } from '../../src/sim/estados.ts';
import { focos } from '../../src/sim/focos.ts';
import type { Ajustes } from '../../src/sim/parametros.ts';
import type { Evento, Pessoa, TipoEvento } from '../../src/sim/tipos.ts';
import { Fiscal } from './fiscal.ts';

export interface CasoRaioX { s: number; ajustes: Ajustes; moradores?: number; fiscal?: boolean }
export type RaioX = ReturnType<typeof raioX>;
export const LIMITE = 480;
/** Alguém encostou em alguém, de propósito. */
export const CONTATO: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['golpe', 'impacto', 'bloqueou', 'agarrou', 'jogou', 'tiro-acertou', 'rodas-atropelou']);
const VAZIO: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['errou', 'escapuliu']);
/** O que quem está de pé e com raiva faz a cada instante. */
type Uso = 'golpe' | 'prepara' | 'corre' | 'espera-levantar' | 'espera-vez' | 'colado' | 'objeto' | 'agarrao' | 'bate-boca';
const USO: Partial<Record<Pessoa['estado'], Uso>> = { golpeando: 'golpe', preparando: 'prepara', buscando: 'objeto', pegando: 'objeto', mirando: 'objeto', 'virando-mesa': 'objeto', defendendo: 'objeto', agarrando: 'agarrao', discutindo: 'bate-boca' };
const quantil = (v: number[], q: number) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))] : 0);

function raioX({ s, ajustes, moradores = 120, fiscal = true }: CasoRaioX) {
  const m = criarMundo({ ...rodadaPadrao('ladeira', s), moradores, ajustes }), f = fiscal ? new Fiscal(m) : null, t0 = performance.now();
  const uso: Record<string, number> = {}, fim: Record<string, number> = {}, chegou: number[] = m.envolvidosEm.map(() => -1), golpes: Record<string, number> = {}, contatos: number[] = [], cacas = { total: 0, semGolpe: 0, metros: 0 };
  /** Perseguição em curso de cada um: alvo, quando começou e se já encostou. */
  const caca = new Map<number, { alvo: number; t: number; tocou: boolean; x: number; z: number }>(), trocas = new Map<string, { n: number; lados: Set<number>; tipos: Set<string>; t: number; fim: number }>(), seguidos = new Map<number, number>();
  let erro = '', vaziosSeguidos = 0, vazios = 0, maiorPilha = 0, somaPilha = 0, nPilha = 0, maisFocos = 0, somaFocos = 0, nFocos = 0, emTorno = 0, quadroBriga = 0, parados = 0, hostis = 0, somaFora = 0, incidentes = 0; const regioesAtivas = new Set<number>();
  const contar = (o: Record<string, number>, k: string, n = 1) => { o[k] = (o[k] ?? 0) + n; };
  const encerra = (id: number, como: string) => { const c = caca.get(id); if (!c) return; caca.delete(id); contar(fim, como); cacas.total++; if (!c.tocou) cacas.semGolpe++; };

  const ouvir = (e: Evento) => {
    if (e.tipo === 'incidente') incidentes++;
    if (e.tipo === 'entrou' && chegou[e.regiao] < 0) chegou[e.regiao] = e.t;
    if (CONTATO.has(e.tipo)) {
      contatos.push(e.t); regioesAtivas.add(e.regiao); if (e.regiao !== 0) somaFora++;
      const tipo = e.tipo === 'golpe' ? (e.causa === 'empurrao' ? 'empurrão' : e.golpe ?? 'soco') : e.tipo === 'impacto' ? String(e.objeto) : e.tipo; contar(golpes, tipo);
      const autor = e.tipo === 'bloqueou' || e.tipo === 'tiro-acertou' ? e.b : e.a, outro = autor === e.a ? e.b : e.a; seguidos.set(autor, 0);
      for (const id of [autor, outro]) { const c = caca.get(id); if (c && (c.alvo === autor || c.alvo === outro)) c.tocou = true; }
      if (autor >= 0 && outro >= 0) { const k = autor < outro ? `${autor}-${outro}` : `${outro}-${autor}`; let d = trocas.get(k); if (!d || e.t - d.fim > 6) { d = { n: 0, lados: new Set(), tipos: new Set(), t: e.t, fim: e.t }; trocas.set(`${k}`, d); lista.push(d); } d.n++; d.lados.add(autor); d.tipos.add(tipo); d.fim = e.t; }
    }
    if (VAZIO.has(e.tipo)) { const a = e.tipo === 'errou' ? e.a : e.b, n = (seguidos.get(a) ?? 0) + 1; seguidos.set(a, n); vazios++; if (n >= 2) vaziosSeguidos++; }
    if (e.tipo === 'cansou' || e.tipo === 'desistiu') encerra(e.a, e.tipo);
    if (e.tipo === 'fugiu') encerra(e.a, 'fugiu');
    if (e.tipo === 'largou') encerra(e.a, 'deu-se por satisfeito');
    if (e.tipo === 'desmaiou' || e.tipo === 'morreu') { encerra(e.a, 'apagou'); for (const [id, c] of [...caca]) if (c.alvo === e.a) encerra(id, 'alvo apagou'); }
    if (e.tipo === 'apaziguou') encerra(e.b, 'separaram');
    if (e.tipo === 'deixa-pra-la') { encerra(e.a, 'deixou pra lá'); encerra(e.b, 'deixou pra lá'); }
  };
  const lista: { n: number; lados: Set<number>; tipos: Set<string>; t: number; fim: number }[] = [];

  const olhar = () => {
    let h = 0, quieto = 0;
    for (const p of m.pessoas) {
      if (!hostil(p)) { if (caca.has(p.id) && p.alvo < 0) encerra(p.id, 'outro'); continue; }
      h++;
      const q = m.pessoas[p.alvo], c = caca.get(p.id); if (!c || c.alvo !== p.alvo) { if (c) encerra(p.id, 'trocou de alvo'); caca.set(p.id, { alvo: p.alvo, t: m.t, tocou: false, x: p.x, z: p.z }); }
      let u = USO[p.estado];
      if (!u) {
        const d = Math.hypot(p.x - q.x, p.z - q.z), v = Math.hypot(p.vx, p.vz);
        u = v > 1 ? 'corre' : q.estado === 'caido' || q.estado === 'segurado' || noAr(q) ? 'espera-levantar' : d < 1.4 ? 'colado' : 'espera-vez';
      }
      contar(uso, u, 0.1); if (u === 'espera-levantar' || u === 'espera-vez') quieto++;
    }
    if (m.fase !== 'confusao') return;
    hostis += h; parados += quieto; quadroBriga++;
    // Pilha: quanta gente cabe num círculo de 1,2 m em volta de alguém da briga. Em torno: de pé, com raiva, a menos de 1,5 m de um caído.
    let pilha = 0; for (const p of m.pessoas) { if (!hostil(p) && !deitado(p)) continue; let n = 0; for (const i of m.gentePerto.perto(p.x, p.z)) if (Math.hypot(m.pessoas[i].x - p.x, m.pessoas[i].z - p.z) < 1.2 && Math.abs(m.pessoas[i].y - p.y) < 1 && (hostil(m.pessoas[i]) || deitado(m.pessoas[i]))) n++; pilha = Math.max(pilha, n); }
    maiorPilha = Math.max(maiorPilha, pilha); somaPilha += pilha; nPilha++;
    for (const v of m.pessoas) if (v.estado === 'caido' && m.pessoas.reduce((n, p) => n + (hostil(p) && p.alvo === v.id && Math.hypot(p.x - v.x, p.z - v.z) < 1.6 ? 1 : 0), 0) >= 2) emTorno += 0.1;
    const k = focos(m).length; maisFocos = Math.max(maisFocos, k); somaFocos += k; nFocos++;
  };
  try {
    while (m.fase !== 'fim' && m.t < LIMITE) { if (!f) m.passo(); for (const e of f ? f.passo() : m.drenar()) ouvir(e); if (m.tick % 6 === 0) olhar(); }
    f?.final(LIMITE); if (incidentes > 1) erro = `${incidentes} incidentes iniciais`;
  } catch (e) { erro = (e as Error).message.split('\n')[0]; }

  const t1 = contatos[0] ?? 0, ultimo = contatos.at(-1) ?? 0, buracos = contatos.slice(1).map((t, i) => t - contatos[i]), k = m.contagem, causas: Record<string, number> = {}; for (const x of m.mortes) causas[x.causa] = (causas[x.causa] ?? 0) + 1;
  const n = Object.values(golpes).reduce((a, b) => a + b, 0), maior = Math.max(0, ...Object.values(golpes)), ordem = m.registro.filter((r) => r.regiao !== 0);
  return {
    s, brigou: contatos.length > 0, duracao: m.tFim, dura: ultimo - t1, env: m.registro.length / m.pessoas.length, envFora: ordem.length / m.pessoas.length, saiuEm: ordem.length ? ordem[0].t - t1 : -1, por: [...m.envolvidosEm], chegou: chegou.map((t) => (t < 0 ? -1 : t - t1)), regioes: m.envolvidosEm.filter((x) => x > 0).length, regioes3: m.envolvidosEm.filter((x) => x > 2).length,
    contatos: n, porMinuto: n / Math.max(0.2, (ultimo - t1) / 60), foraDoBar: n ? somaFora / n : 0, buracoMedio: buracos.length ? buracos.reduce((a, b) => a + b, 0) / buracos.length : 0, buraco90: quantil(buracos, 0.9), maiorBuraco: Math.max(0, ...buracos), semContato3: buracos.filter((b) => b > 3).reduce((a, b) => a + b, 0) / Math.max(1, ultimo - t1),
    golpes, repetido: n ? maior / n : 0, vazios, vaziosSeguidos, uso, fim, cacas, parados: hostis ? parados / hostis : 0, hostisMedia: hostis / (quadroBriga || 1), emTorno, maiorPilha, pilhaMedia: somaPilha / (nPilha || 1), maisFocos, focosMedia: somaFocos / (nFocos || 1),
    duelos: lista.length, duelosDe1: lista.filter((d) => d.n === 1).length, trocados: lista.filter((d) => d.lados.size > 1).length, variados: lista.filter((d) => d.tipos.size > 1).length, trocaMedia: lista.length ? lista.reduce((a, d) => a + d.n, 0) / lista.length : 0,
    mortes: m.mortes.length, causas, apagoes: k.apagoes, deTiro: causas.tiro ?? 0, tiros: k.tiros, baleados: k.baleados, capotagens: k.capotagens, explosoes: k.explosoes, atropelamentos: k.atropelamentos, vidros: k.vidros, despencaram: k.despencaram, rolaram: k.rolaram, noCarro: k.noCarro, incendios: k.chamas, jogados: k.jogados, mesas: k.mesas,
    travados: f?.travados.length ?? 0, assinatura: m.assinatura(), ms: (performance.now() - t0) / m.tick, erro,
  };
}
if (parentPort && workerData?.itens) parentPort.postMessage((workerData.itens as CasoRaioX[]).map(raioX));
