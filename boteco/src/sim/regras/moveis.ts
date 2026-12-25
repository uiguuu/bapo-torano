import { deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import type { Objeto } from '../tipos.ts';
import { angulo, hyp } from '../util.ts';
import { ferir, violencia } from './combate.ts';
import { creditar } from './bagunca.ts';
import { levantar } from './corpo.ts';
import { derrubarGarrafa } from './garrafas.ts';
import { ofender } from './motivos.ts';
import { cobrarPrejuizo } from '../porrada/vizinhanca.ts';

/** Virar uma mesa: garrafas voam, quem está na frente leva, quem perdeu o lugar reclama. autor provocou; culpado é quem leva a fama. */

export function virarMesa(m: Mundo, mesa: Objeto, dx: number, dz: number, autor: number, forca: number, culpado = autor): void {
  const { vira } = FICHAS[mesa.tipo]; if (!vira || mesa.estado !== 'pe') return;
  const n = hyp(dx, dz) || 1;
  dx /= n; dz /= n;
  mesa.estado = 'caida'; mesa.tombDir = angulo(dx, dz); mesa.vx = dx * forca; mesa.vz = dz * forca; mesa.autor = autor;
  m.sujou = true;
  m.contagem.mesas++;
  creditar(m, autor, 'mesa');
  m.evento('mesa-virou', autor, -1, { x: mesa.x, y: mesa.y + 0.7, z: mesa.z, obj: mesa.id, objeto: mesa.tipo, credito: autor });
  violencia(m, mesa.x, mesa.z, culpado, -1);
  cobrarPrejuizo(m, mesa.x, mesa.z, culpado);
  for (let i = m.quantosMoveis; i < m.objetos.length; i++) {
    const g = m.objetos[i]; if (g.mesa === mesa.id && g.estado === 'pe' && g.y - mesa.y >= 0.5) derrubarGarrafa(m, g, mesa.tombDir, autor);
  }
  for (const p of m.pessoas) {
    if (p.id === autor || p.id === culpado || deitado(p) || noAr(p)) continue;
    const d = hyp(p.x - mesa.x, p.z - mesa.z);
    const daMesa = p.mesa === mesa.id && d < 1.9 && (p.sentadoEm >= 0 || d < 1.2);
    const naFrente = d < 1.25 && (p.x - mesa.x) * dx + (p.z - mesa.z) * dz > 0.25;
    if ((!daMesa && !naFrente) || !m.alcanca(p.x, p.z, mesa.x, mesa.z)) continue;
    p.afetado = true;
    levantar(m, p);
    if (naFrente) {
      if (autor >= 0) { m.envolver(p.id, 'recebeu', autor, mesa.tipo); m.envolver(autor, 'deu', p.id, mesa.tipo); }
      ferir(m, p, autor, vira.dano, dx, dz, vira.empurrao, mesa.tipo, 0.6, culpado);
    } else if (culpado >= 0) ofender(m, p, culpado, mesa.tipo, 0.6);
  }
}
