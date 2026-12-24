import type { Ret } from '../modelo/tipos.ts';

export type Alca = 'no' | 'n' | 'ne' | 'l' | 'se' | 's' | 'so' | 'o';
const alca = (dx: number, dz: number, cursor: string) => ({ dx, dz, cursor, onde: (r: Ret): [number, number] => [dx < 0 ? r.x0 : dx > 0 ? r.x1 : (r.x0 + r.x1) / 2, dz < 0 ? r.z0 : dz > 0 ? r.z1 : (r.z0 + r.z1) / 2] });
/** Puxadores para mudar o tamanho, um em cada canto e lado. Valem na planta e na prévia 3D. */
export const ALCAS: Record<Alca, ReturnType<typeof alca>> = {
  no: alca(-1, -1, 'nwse-resize'), n: alca(0, -1, 'ns-resize'), ne: alca(1, -1, 'nesw-resize'), l: alca(1, 0, 'ew-resize'),
  se: alca(1, 1, 'nwse-resize'), s: alca(0, 1, 'ns-resize'), so: alca(-1, 1, 'nesw-resize'), o: alca(-1, 0, 'ew-resize'),
};
