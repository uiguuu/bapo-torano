import type { Mundo } from '../sim/mundo.ts';
import { VERSAO } from '../sim/versao.ts';
import { conheceMapa, escreverEndereco, lerEndereco, type Pedido } from './endereco.ts';
import type { Rodada } from './partida.ts';

/**
 * Código de teste: BAPO-5.0#mapa=ladeira&rodada=8&preparo=0.25&t=48.2&conf=1a2b3c4d
 * Leva versão, mapa, rodada, ajustes e instante. conf é a impressão digital do estado: quem abrir sabe se chegou ao mesmo lugar.
 */
export interface Codigo { versao: string | null; pedido: Pedido; conf: string | null }
export const MAX_CODIGO = 600;

export const digital = (m: Mundo) => m.assinatura().split(':')[1];
export const escreverCodigo = (r: Rodada, m: Mundo) => `BAPO-${VERSAO}${escreverEndereco(r, m.t)}${m.t > 0 ? `&conf=${digital(m)}` : ''}`;

/** Nome do mapa pedido, se este jogo não o conhece. Sem isto, um código de uma versão futura abriria outro lugar sem avisar. */
export function mapaDesconhecido(texto: string): string | null {
  const nome = new URLSearchParams(texto.slice(texto.indexOf('#') + 1)).get('mapa');
  return nome && !conheceMapa(nome) ? nome.slice(0, 20) : null;
}
/** Aceita o código puro ou o endereço inteiro da página. null se não descreve uma rodada. */
export function lerCodigo(texto: string): Codigo | null {
  const limpo = texto.trim();
  if (limpo.length > MAX_CODIGO + 400) return null;
  const i = limpo.indexOf('#'); if (i < 0) return null;
  const hash = limpo.slice(i), q = new URLSearchParams(hash.slice(1)), pedido = lerEndereco(hash);
  if (pedido.rodada.semente === null) return null;
  const conf = q.get('conf');
  return { versao: /(?:^|\s)BAPO-([\w.]{1,12})$/.exec(limpo.slice(0, i))?.[1] ?? null, pedido, conf: conf && /^[0-9a-f]{1,8}$/.test(conf) ? conf : null };
}
