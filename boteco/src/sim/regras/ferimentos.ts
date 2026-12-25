import { hostil, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { LETALIDADE } from '../parametros.ts';
import { habilidade } from '../porrada/nivel.ts';
import { PORRADA } from '../porrada/tabela.ts';
import type { CausaDano, Pessoa, TipoObjeto } from '../tipos.ts';
import { creditar, creditarDano } from './bagunca.ts';
import { largar, levantar } from './corpo.ts';
import { cansar } from './ritmo.ts';

/** Todo dano da rodada passa por aqui. É também aqui que se decide entre desmaiar e morrer. */

/**
 * Machuca v e devolve true se continua consciente. autor é quem provocou de verdade, ou -1 num acidente sem dono.
 * tropecouEm só serve para contar depois em que a pessoa tropeçou.
 * Quem zera a vida desmaia. Morre se o trauma acumulado passou do limite ou se a pancada final foi pesada e sobrou muito dano.
 */
export function machucar(m: Mundo, v: Pessoa, dano: number, causa: CausaDano, autor: number, tropecouEm?: TipoObjeto): boolean {
  if (!vivo(v) || v.estado === 'desmaiado') return false;
  if (dano <= 0 || m.fase === 'fim') return true; // resultado fechado: ninguém se machuca mais
  dano *= m.ajustes.fragilidade;
  const antes = v.vida, real = Math.min(dano, antes);
  v.vida -= dano;
  v.trauma += dano * LETALIDADE.peso[causa] * (causa === 'golpe' ? PORRADA.traumaLeve : 1);
  if (autor >= 0 && autor !== v.id) v.feridas.set(autor, (v.feridas.get(autor) ?? 0) + real);
  creditarDano(m, autor, v.id, real);
  m.evento('ferido', v.id, autor, { forca: dano, dano: causa, credito: autor });
  if (v.vida > 0) return true;
  const escapa = habilidade(v).firme && acidenteBobo(v, causa, autor);
  if (!escapa && ehFatal(m, v.trauma, dano - antes, causa)) morrer(m, v, causa, autor, tropecouEm); else desmaiar(m, v, causa, autor);
  return false;
}

/** O critério inteiro, sem sorteio. sobra é o dano que passou do que restava de vida. */
export function ehFatal(m: Mundo, trauma: number, sobra: number, causa: CausaDano): boolean {
  const k = m.ajustes.letalidade;
  return trauma * k >= LETALIDADE.traumaFatal || (LETALIDADE.pesadas.has(causa) && sobra * k >= LETALIDADE.sobraFatal);
}

/** Tropeçar, escorregar ou rolar a escada sem ninguém ter provocado. O trauma fica: a próxima pancada de verdade ainda pode matar. */
const BOBOS: ReadonlySet<CausaDano> = new Set<CausaDano>(['tropeco', 'escorregao', 'escada']);
export const acidenteBobo = (v: Pessoa, causa: CausaDano, autor: number): boolean => (autor < 0 || autor === v.id) && BOBOS.has(causa);

function desmaiar(m: Mundo, v: Pessoa, causa: CausaDano, autor: number): void {
  v.apagoes++;
  m.contagem.apagoes++;
  sairDeAcao(m, v, autor);
  m.estado(v, 'desmaiado', m.rng.entre(9, 15) * m.ajustes.desmaio);
  creditar(m, autor, 'nocaute', v.id);
  m.evento('desmaiou', v.id, autor, { dano: causa, credito: autor });
}

function morrer(m: Mundo, v: Pessoa, causa: CausaDano, autor: number, tropecouEm?: TipoObjeto): void {
  sairDeAcao(m, v, autor);
  m.estado(v, 'morto');
  let maior = -1, dano = 0;
  for (const [id, d] of v.feridas) if (d > dano) { dano = d; maior = id; }
  m.contagem.mortes++;
  m.mortes.push({ t: m.t, quem: v.id, causa, autor: autor === v.id ? -1 : autor, quemMaisFeriu: maior, ...(tropecouEm && { tropecouEm }) });
  creditar(m, autor, 'eliminacao', v.id);
  m.evento('morreu', v.id, autor, { dano: causa, credito: autor });
}

/** Larga tudo, sai da mira de todo mundo e deixa quem o atacava sem alvo. */
function sairDeAcao(m: Mundo, v: Pessoa, autor: number): void {
  v.vida = 0; v.alvo = -1; v.ofensa = null; v.olhando = -1; v.gesto = 'nada'; v.tAbaixar = v.tDefender = -1;
  levantar(m, v); largar(m, v);
  for (const o of m.objetos) if (o.reserva === v.id) o.reserva = -1; // ia arrumar alguma coisa quando entrou na briga
  for (const p of m.pessoas) {
    if (p.alvo !== v.id) continue;
    p.rancor.delete(v.id);
    if (!hostil(p)) continue;
    p.alvo = -1; largar(m, p); cansar(m, p, 0.12); p.tRotina = 0.8;
    if (p.id === autor) m.estado(p, 'comemorando', 1.6); else m.estado(p, 'parado', 0.6);
  }
}
