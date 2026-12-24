import { cosseno, sen } from '../contas.ts';
import type { Mundo } from '../mundo.ts';
import type { Objeto } from '../tipos.ts';
import { creditar } from './bagunca.ts';

/** Garrafas que caem e quebram, bebida no chão. */

export function derrubarGarrafa(m: Mundo, g: Objeto, dir: number, autor: number): void {
  const a = m.rng.entre(-0.9, 0.9) + dir;
  g.estado = 'voando'; g.ativo = false; g.autor = autor; g.tVoo = 0; g.mesa = -1;
  g.vx = sen(a) * m.rng.entre(1.2, 2.6); g.vz = cosseno(a) * m.rng.entre(1.2, 2.6); g.vy = m.rng.entre(1, 2.4);
}

export function quebrar(m: Mundo, o: Objeto, forca: number): void {
  if (o.estado === 'quebrada') return;
  o.estado = 'quebrada'; o.y = Math.max(m.chao(o.x, o.z), o.y); o.vx = o.vy = o.vz = 0; o.ativo = false;
  m.contagem.garrafas++;
  creditar(m, o.autor, 'garrafa');
  m.sujou = true;
  m.evento('quebrou', o.autor, -1, { x: o.x, y: o.y, z: o.z, obj: o.id, objeto: 'garrafa', forca, credito: o.autor });
  derramar(m, o.x, o.z, 0.34, o.autor);
}

export function derramar(m: Mundo, x: number, z: number, r: number, autor: number): void {
  const y = m.chao(x, z);
  m.pocas.push({ x, y, z, r: r * m.rng.entre(0.85, 1.2), t: m.t, autor });
  m.evento('poca', -1, -1, { x, y, z });
}
