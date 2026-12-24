import { CORPO } from './parametros.ts';
import type { Estado, Pessoa } from './tipos.ts';

/** Perguntas sobre o estado de alguém. Toda regra e todo desenho usam estas mesmas respostas. */
const conjunto = (...e: Estado[]): ReadonlySet<Estado> => new Set(e);

const CALMOS = conjunto('sentado', 'sentando', 'parado', 'andando', 'arrumando', 'assistindo', 'comemorando', 'ofegante');
const HOSTIS = conjunto('discutindo', 'perseguindo', 'preparando', 'golpeando', 'buscando', 'pegando', 'mirando', 'virando-mesa', 'agarrando', 'defendendo', 'rondando', 'esquivando', 'brandindo', 'saltando');
const SEM_CONTROLE = conjunto('cambaleando', 'caido', 'desmaiado', 'acordando', 'segurado', 'carregado', 'voando', 'embarcado', 'morto');
const DEITADOS = conjunto('caido', 'desmaiado', 'acordando', 'morto');
/** No meio de uma ação que depende das duas mãos. */
const MAOS_OCUPADAS = conjunto('buscando', 'pegando', 'mirando', 'virando-mesa', 'agarrando', 'brandindo', 'saltando');
/** Estados em que as pernas mandam; nos outros o passo freia sozinho. */
const EM_MARCHA = conjunto('andando', 'perseguindo', 'fugindo', 'buscando', 'assistindo', 'apaziguando', 'arrumando', 'rondando', 'brandindo', 'saltando');

export const calmo = (p: Pessoa) => CALMOS.has(p.estado);
export const hostil = (p: Pessoa) => p.alvo >= 0 && HOSTIS.has(p.estado);
export const semControle = (p: Pessoa) => SEM_CONTROLE.has(p.estado);
export const deitado = (p: Pessoa) => DEITADOS.has(p.estado);
/** Morto não volta até o reinício da rodada. */
export const vivo = (p: Pessoa) => p.estado !== 'morto';
export const consciente = (p: Pessoa) => vivo(p) && p.estado !== 'desmaiado' && p.estado !== 'acordando';
export const emMarcha = (p: Pessoa) => EM_MARCHA.has(p.estado);
export const maosOcupadas = (p: Pessoa) => MAOS_OCUPADAS.has(p.estado);
export const naCadeira = (p: Pessoa) => p.sentadoEm >= 0 || p.estado === 'sentando' || p.rodas.em >= 0;
/** Carregado, arremessado ou dentro de um carro: ninguém alcança nem esbarra. */
export const noAr = (p: Pessoa) => p.estado === 'carregado' || p.estado === 'voando' || p.estado === 'embarcado';
/** Quem manda na posição é outra coisa: as mãos de alguém ou o carro. */
export const levado = (p: Pessoa) => p.estado === 'carregado' || p.estado === 'embarcado';

/** Até onde o corpo chega, do chão. */
export const alturaCorpo = (p: Pessoa) =>
  p.y + (p.estado === 'embarcado' ? CORPO.abaixado : deitado(p) || noAr(p) ? CORPO.deitado : p.estado === 'abaixado' ? CORPO.abaixado : naCadeira(p) ? CORPO.sentado : CORPO.altura);
