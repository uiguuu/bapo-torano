import type { Pose } from './poses.ts';

/** Gestos de base que várias poses reaproveitam. */
export function bracos(o: Pose, x: number, abre: number): void { o.bracoE = { x, abre }; o.bracoD = { x, abre }; }
export function pernas(o: Pose, e: number, d: number, abre = 0.05): void { o.pernaE = { x: e, abre }; o.pernaD = { x: d, abre }; }
/** Mãos lá em cima, contornando a cabeça, para sustentar uma cadeira ou uma pessoa. */
export function erguer(o: Pose, x: number): void { bracos(o, x, 2.6); o.esticaE = o.esticaD = 1.5; }
/** O mesmo gesto com o outro lado do corpo. */
export function espelhar(o: Pose): void {
  [o.bracoE, o.bracoD] = [o.bracoD, o.bracoE]; [o.esticaE, o.esticaD] = [o.esticaD, o.esticaE]; [o.pernaE, o.pernaD] = [o.pernaD, o.pernaE];
  o.giro = -o.giro; o.lado = -o.lado; o.cabecaY = -o.cabecaY;
}
