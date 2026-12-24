import { ESTILOS, type Visual } from '../ui/painel.ts';
import type { Gaveta } from './favoritos.ts';

/** A versão 6 abre em pixel art e guarda a escolha na própria gaveta. A da versão 5 nunca é escrita, então os HTML antigos continuam como estavam. */
const CHAVE = 'bapo.visual-6', ANTIGA = 'boteco.visual', PADRAO: Visual = { sangue: true, facetado: true, poucos: false, estilo: 'medio' };

/** O que cada pessoa prefere ver, guardado no navegador dela. Não entra no endereço porque não faz parte da rodada. */
export function lerVisual(gaveta: Gaveta | null): Visual {
  const abrir = (chave: string): Partial<Visual> | null => { try { const v: unknown = JSON.parse(gaveta?.getItem(chave) ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
  const minha = abrir(CHAVE), v = { ...PADRAO, ...(minha ?? antiga(abrir(ANTIGA))) };
  return ESTILOS.some(([id]) => id === v.estilo) ? v : { ...v, estilo: PADRAO.estilo };
}
/** Na primeira vez, tudo que veio da versão anterior vale, menos o estilo Original: ele era o de fábrica, e não dá para saber se foi escolhido. */
const antiga = (v: Partial<Visual> | null): Partial<Visual> => { if (!v) return {}; const { estilo, ...resto } = v; return estilo && estilo !== 'original' ? v : resto; };
export function guardarVisual(gaveta: Gaveta | null, v: Visual): void { try { gaveta?.setItem(CHAVE, JSON.stringify(v)); } catch { /* sem armazenamento, vale só até fechar */ } }
