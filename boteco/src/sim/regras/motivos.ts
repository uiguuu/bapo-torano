import { consciente, hostil, semControle } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { tiposQue } from '../objetos/fichas.ts';
import { BRIGA, CONTAGIO } from '../parametros.ts';
import type { Causa, Pessoa } from '../tipos.ts';
import { lim } from '../util.ts';
import { largar, levantar } from './corpo.ts';
import { fugir } from './fuga.ts';
import { alem, preparo } from './ritmo.ts';
import { voltar } from './rotina.ts';

/** Quem ficou com raiva de quem, e o que decide fazer com isso. */

/** Doeu e foi de propósito: a resposta vem depressa, e ninguém pede satisfação antes. */
const CORPORAL: ReadonlySet<Causa> = new Set<Causa>(['golpe', 'empurrao', 'arremessado', ...tiposQue((f) => f.arremesso !== null)]);
/** O que faz revidar com mais vontade. */
const ESQUENTA: ReadonlySet<Causa> = new Set<Causa>([...CORPORAL, ...tiposQue((f) => f.vira !== null), 'amigo']);

/** Já tem gente demais brigando por aqui? Serve para a confusão não virar uma pilha só. */
export function lotado(m: Mundo, regiao: number, folga = 0): boolean {
  let n = 0;
  for (const p of m.pessoas) if (p.regiao === regiao && hostil(p)) n++;
  return n > BRIGA.lotacao * m.ajustes.agressividade * alem(m, CONTAGIO.lotacao) - folga;
}

/** Alguém ganhou um motivo contra outra pessoa. A reação vem depois de uma pausa curta. */
export function ofender(m: Mundo, v: Pessoa, culpado: number, causa: Causa, g: number): void {
  if (culpado < 0 || culpado === v.id) return;
  const q = m.pessoas[culpado];
  if (q.grupo === v.grupo && causa !== 'futebol') g *= 0.65;
  v.rancor.set(culpado, (v.rancor.get(culpado) ?? 0) + g);
  v.raiva = Math.min(1, v.raiva + g * (0.3 + v.pavio * 0.6));
  if (!consciente(v)) return;
  if (!v.ofensa || g >= v.ofensa.g) v.ofensa = { culpado, causa, g };
  if (semControle(v) || v.estado === 'abaixado' || v.estado === 'defendendo') return;
  if (hostil(v) && v.alvo === culpado) { v.ofensa = null; return; }
  // Já está brigando com outra pessoa: só troca de alvo se a nova raiva for maior.
  if (hostil(v) && (v.rancor.get(v.alvo) ?? 0) > (v.rancor.get(culpado) ?? 0) * 1.1) { v.ofensa = null; return; }
  reagir(m, v);
}

export function reagir(m: Mundo, p: Pessoa): void {
  const o = p.ofensa!;
  const repetida = p.causadoPor === o.culpado && m.t - p.tMotivo < 6;
  largar(m, p);
  p.olhando = o.culpado;
  p.gesto = 'nada';
  p.alvo = -1;
  p.causadoPor = o.culpado; p.tMotivo = m.t;
  m.estado(p, 'reagindo', repetida ? 0.18 : preparo(m, m.rng.entre(0.6, 1.0), CORPORAL.has(o.causa) ? 0.35 : 1));
  if (!repetida) m.evento('motivo', p.id, o.culpado, { causa: o.causa });
}

export function decidir(m: Mundo, p: Pessoa): void {
  const o = p.ofensa;
  p.ofensa = null;
  if (!o) return voltar(m, p);
  const q = m.pessoas[o.culpado];
  if (!consciente(q)) return voltar(m, p);
  const corporal = CORPORAL.has(o.causa);
  const brio = p.pavio * 0.95 + p.raiva * 0.6 + o.g * 0.6;
  const medo = ((1 - p.coragem) * 0.95 + (1 - p.vida / 100) * 0.55 + Math.max(0, q.forca - p.forca) * 0.35) / m.ajustes.teimosia;
  const cheio = lotado(m, p.regiao) ? 0.45 : 1;
  const gas = lim(p.disposicao, 0, 1);
  // A primeira desavença tem um empurrãozinho pra não murchar sempre.
  const d = m.direcao, origem = p.id === d.b && o.culpado === d.a && d.golpes === 0;
  const denovo = origem && !!d.vezes; // a briga do bairro já morreu uma vez: agora não fica só na conversa
  const escolha = m.rng.peso({
    revidar: Math.max(0.03, brio - medo * 0.55) * gas * cheio * (ESQUENTA.has(o.causa) ? 1.25 : 0.35),
    satisfacao: corporal || denovo ? 0 : (0.25 + p.coragem * 0.7) * gas * cheio,
    fugir: origem ? 0 : corporal ? medo * 0.75 : medo * 0.22,
    ignorar: ((1 - p.pavio) * (1.05 - o.g) * 0.75 + (gas < 0.25 ? 1 : 0)) * (denovo ? 0 : origem ? 0.1 : 1),
  });
  p.causa = o.causa;
  p.causadoPor = o.culpado;
  if (escolha === 'fugir') return fugir(m, p, o.culpado);
  if (escolha === 'ignorar') { m.evento('deixa-pra-la', p.id, o.culpado); return voltar(m, p); }
  levantar(m, p);
  p.alvo = o.culpado;
  p.tPerseguindo = 0;
  m.evento('comprou', p.id, o.culpado, { causa: o.causa });
  m.estado(p, escolha === 'satisfacao' ? 'discutindo' : 'perseguindo', m.rng.entre(1.8, 3.2) * (m.tPrimeiroGolpe >= 0 ? 0.32 : 1));
}
