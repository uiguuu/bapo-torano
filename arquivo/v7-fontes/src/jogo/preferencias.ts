import { IMPULSO } from '../cena/impulso.ts';
import { ESTILOS, type Visual } from '../ui/painel.ts';
import type { Gaveta } from './favoritos.ts';

/** A versão 7 guarda na própria gaveta. As das versões anteriores são lidas e nunca escritas, então os HTML antigos continuam como estavam. */
const CHAVE = 'bapo.visual-7', DA_6 = 'bapo.visual-6', DA_5 = 'boteco.visual', PADRAO: Visual = { sangue: true, facetado: true, poucos: false, estilo: 'medio', impulso: IMPULSO.padrao };

/** O que cada pessoa prefere ver, guardado no navegador dela. Não entra no endereço porque não faz parte da rodada. calmo: o sistema pede menos movimento, e a câmera já abre parada. */
export function lerVisual(gaveta: Gaveta | null, calmo = false): Visual {
  const abrir = (chave: string): Partial<Visual> | null => { try { const v: unknown = JSON.parse(gaveta?.getItem(chave) ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
  const padrao = { ...PADRAO, impulso: calmo ? 0 : PADRAO.impulso }, v = { ...padrao, ...(abrir(CHAVE) ?? abrir(DA_6) ?? antiga(abrir(DA_5))) };
  return { ...v, estilo: ESTILOS.some(([id]) => id === v.estilo) ? v.estilo : PADRAO.estilo, impulso: Number.isFinite(v.impulso) ? Math.min(1, Math.max(0, v.impulso)) : padrao.impulso };
}
/** Da versão 5 vale tudo, menos o estilo Original: ele era o de fábrica, e não dá para saber se foi escolhido. */
const antiga = (v: Partial<Visual> | null): Partial<Visual> => { if (!v) return {}; const { estilo, ...resto } = v; return estilo && estilo !== 'original' ? v : resto; };
export function guardarVisual(gaveta: Gaveta | null, v: Visual): void { try { gaveta?.setItem(CHAVE, JSON.stringify(v)); } catch { /* sem armazenamento, vale só até fechar */ } }
