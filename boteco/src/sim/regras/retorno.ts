import { calmo, consciente, hostil, noAr, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, lim } from '../util.ts';
import { temRixa } from './contagio.ts';
import { ofender } from './motivos.ts';
import { desistir, mandar } from './rotina.ts';

/**
 * O que acontece quando a briga esfria e ainda tem gente demais de pé. Quem descansou volta a ter vontade, lembra de quem bateu nele
 * ou de uma rixa antiga e vai atrás. Ninguém apanha por sorteio: daqui sai só o motivo, e cada um decide o que faz com ele.
 */
export const RETORNO = {
  /** Confere duas vezes por segundo. */
  aCada: 30,
  /** Vontade que volta por segundo longe da pancadaria, e até onde: o resto depende do pavio. */
  descanso: 0.016, vontade: 0.5, porPavio: 0.5,
  /** Com menos de um brigão a cada tantos moradores de pé, a rua está esfriando. */
  brasa: 12,
  /** A primeira desavença se espalha sozinha, se conseguir: até esta parte dos moradores ter entrado, só conta como esfriar um silêncio destes segundos sem ninguém nem discutindo. */
  estreia: 0.25, silencio: 5,
  /** Chance por conferida logo depois de um golpe, quanto cresce a cada segundo parado e o teto. */
  chance: 0.08, porSegundo: 0.07, maxima: 0.6,
  /** Quantas pessoas lembram de alguém a cada vez e quantas a mais por segundo parado, rancor que vale a pena cobrar e até onde alguém iria a pé por isso. */
  lembram: 8, maisLembram: 3, rancor: 0.25, longe: 24,
  /** Daqui já dá para tirar satisfação; de mais longe, primeiro vai até lá. */
  perto: 5.5,
  /** Segundos que o outro fica parado olhando quem o chamou. */
  encara: 3.5,
  /** Parte dos moradores ainda de pé em que os sobreviventes se dão por satisfeitos. Cada rodada tem a sua. */
  sobra: [0.3, 0.48] as readonly [number, number],
  /** Sem nenhum golpe por tanto tempo, ou com a rodada comprida demais, acaba do jeito que estiver. */
  desiste: 45, teto: 600,
} as const;

/** Quanta gente de pé basta para a rodada poder acabar. Depende só da semente. */
export function bastam(m: Mundo): number {
  let h = Math.imul(m.semente + 11, 2654435761); h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
  const [min, max] = RETORNO.sobra; return moradores(m).length * (min + (max - min) * ((h >>> 0) / 4294967296));
}
const moradores = (m: Mundo) => m.pessoas.filter((p) => p.papel !== 'bombeiro');
/** Há quanto tempo ninguém acerta ninguém. */
const parado = (m: Mundo) => m.t - Math.max(m.tViolencia, m.direcao.tIncidente);

/** A confusão ainda tem para onde ir? Enquanto tiver, um respiro não encerra a rodada. */
export const temMais = (m: Mundo) => m.retorno && m.t < RETORNO.teto && parado(m) < RETORNO.desiste && moradores(m).filter(vivo).length > bastam(m);

export function retornar(m: Mundo): void {
  if (!m.retorno || m.tick % RETORNO.aCada || m.fase === 'fim' || !temMais(m)) return;
  if (m.registro.length < m.pessoas.length * RETORNO.estreia && (parado(m) < RETORNO.silencio || m.pessoas.some(hostil))) return;
  const prontos: Pessoa[] = []; let brigando = 0, dePe = 0;
  for (const p of m.pessoas) {
    if (vivo(p)) dePe++;
    if (hostil(p)) brigando++;
    if (!calmo(p) || p.papel === 'bombeiro') continue;
    descansar(p);
    if (!p.ofensa && p.disposicao > 0.3) prontos.push(p);
  }
  if (brigando > dePe / RETORNO.brasa || !prontos.length || !m.rng.chance(Math.min(RETORNO.maxima, RETORNO.chance + parado(m) * RETORNO.porSegundo))) return;
  let quem: Pessoa | null = null, com: Pessoa | null = null, nota = -1e9;
  for (let i = RETORNO.lembram + Math.floor(parado(m) * RETORNO.maisLembram); i > 0; i--) {
    const p = m.rng.um(prontos), q = desafeto(m, p); if (!q) continue;
    const n = vontade(m, p, q); if (n > nota) { nota = n; quem = p; com = q; }
  }
  if (quem && com) cobrar(m, quem, com);
}

function descansar(p: Pessoa): void {
  const ate = RETORNO.vontade + p.pavio * RETORNO.porPavio;
  if (p.disposicao < ate) p.disposicao = Math.min(ate, p.disposicao + RETORNO.descanso * RETORNO.aCada * DT);
}

/** Está à mão: perto, no mesmo andar e à vista. */
const aMao = (m: Mundo, p: Pessoa, q: Pessoa) => dist(p, q) < RETORNO.perto && Math.abs(p.y - q.y) < 1.2 && m.planta.enxerga(p.x, p.z, q.x, q.z);
/** Rancor pesa mais que rixa; gente esquentada e inteira vai antes, e quem está à mão tenta mais; ninguém atravessa o bairro por pouca coisa. */
const vontade = (m: Mundo, p: Pessoa, q: Pessoa) => Math.min(1.2, p.rancor.get(q.id) ?? 0) + (temRixa(m, p, q) ? 0.35 : 0) + p.pavio * 0.5 + p.coragem * 0.3 + (p.vida / 100) * 0.3 - dist(p, q) * 0.08 + (aMao(m, p, q) ? 0.6 : 0);

function desafeto(m: Mundo, p: Pessoa): Pessoa | null {
  let melhor: Pessoa | null = null, nota = -1e9;
  for (const q of m.pessoas) {
    if (q === p || q.papel === 'bombeiro' || q.grupo === p.grupo || !consciente(q) || noAr(q) || dist(p, q) > RETORNO.longe) continue;
    if ((p.rancor.get(q.id) ?? 0) < RETORNO.rancor && !temRixa(m, p, q)) continue;
    const n = vontade(m, p, q); if (n > nota) { nota = n; melhor = q; }
  }
  return melhor;
}

/** Perto e à vista, tira satisfação. Longe, larga o que estava fazendo e vai até lá; chegando, a conversa é outra. */
function cobrar(m: Mundo, p: Pessoa, q: Pessoa): void {
  const g = p.rancor.get(q.id) ?? 0;
  if (aMao(m, p, q)) {
    p.raiva = lim(p.raiva + 0.3, 0, 1);
    if (q.estado === 'andando') { desistir(m, q); q.olhando = p.id; q.tRotina = RETORNO.encara; } // ouviu que é com ele: para e encara
    return ofender(m, p, q.id, g >= RETORNO.rancor ? 'golpe' : 'rixa', lim(0.45 + g * 0.3, 0, 0.8));
  }
  if (p.rodas.em >= 0 || p.rodas.empurra >= 0) return;
  p.parada = -1; mandar(m, p, q.x, q.z, p.dir, 'ficar');
}
