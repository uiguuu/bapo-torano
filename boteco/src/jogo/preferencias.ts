import { IMPULSO } from '../cena/impulso.ts';
import type { Gaveta } from './gaveta.ts';
import { type LimiteFps, LIMITES_FPS } from './quadros.ts';

/** impulso: quanto a câmera sente explosão e capotamento, de 0 a 1. fps: o limite de quadros por segundo. */
export interface Visual { sangue: boolean; impulso: number; fps: LimiteFps }
/** A versão 9 guarda na própria gaveta. As das versões anteriores são lidas e nunca escritas, então os HTML antigos continuam como estavam. */
const CHAVE = 'bapo.visual-9', ANTIGAS = ['bapo.visual-7', 'bapo.visual-6', 'boteco.visual'];

/**
 * O que cada pessoa prefere ver, guardado no navegador dela. Não entra no endereço porque não faz parte da rodada. calmo: o sistema pede menos movimento, e a câmera já abre parada.
 * Das versões antigas ficam o sangue e o balanço da câmera. O estilo e o modelo escolhidos nos Ajustes não vêm: sem aquela tela, ninguém conseguiria trocar de volta.
 */
export function lerVisual(gaveta: Gaveta | null, calmo = false): Visual {
  const abrir = (chave: string): Partial<Visual> | null => { try { const v: unknown = JSON.parse(gaveta?.getItem(chave) ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
  const v = [CHAVE, ...ANTIGAS].reduce<Partial<Visual> | null>((a, c) => a ?? abrir(c), null) ?? {}, i = v.impulso;
  return { sangue: v.sangue !== false, impulso: typeof i === 'number' && Number.isFinite(i) ? Math.min(1, Math.max(0, i)) : calmo ? 0 : IMPULSO.padrao, fps: LIMITES_FPS.find((l) => l === v.fps) ?? 60 };
}
export function guardarVisual(gaveta: Gaveta | null, v: Visual): void { try { gaveta?.setItem(CHAVE, JSON.stringify(v)); } catch { /* sem armazenamento, vale só até fechar */ } }
