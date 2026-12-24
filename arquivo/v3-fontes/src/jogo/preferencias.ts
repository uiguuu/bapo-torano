import type { Visual } from '../ui/painel.ts';

const CHAVE = 'boteco.visual', PADRAO: Visual = { sangue: true, facetado: true };

/** O que cada pessoa prefere ver, guardado no navegador dela. Não entra no endereço porque não faz parte da rodada. */
export function lerVisual(): Visual {
  try { return { ...PADRAO, ...(JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Visual>) }; } catch { return { ...PADRAO }; }
}
export function guardarVisual(v: Visual): void { try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch { /* sem armazenamento, vale só até fechar */ } }
