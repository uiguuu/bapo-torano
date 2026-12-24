import type * as Rapier from '@dimforge/rapier3d-deterministic-compat';

/** O motor é trocável só para medir: as três compilações do Rapier têm a mesma interface. O laboratório usa a determinística. */
export type Motor = typeof Rapier;
export let R: Motor;
export async function usarMotor(m: Motor): Promise<void> { await m.init(); R = m; }
