import { calmo, hostil } from '../estados.ts';
import { CONTAGIO } from '../parametros.ts';
import type { Mundo } from '../mundo.ts';
import type { Estado } from '../tipos.ts';
import { conhecidos } from '../porrada/conhecidos.ts';
import { hyp, lim } from '../util.ts';
import { puxarRixa } from './contagio.ts';
import { levantar } from './corpo.ts';
import { fugir } from './fuga.ts';
import { lotado, ofender } from './motivos.ts';
import { alem } from './ritmo.ts';

/** Quem viu a violência decide: defende um amigo, separa, foge, assiste ou continua bebendo. */

const quantos = (m: Mundo, regiao: number, e: Estado) => m.pessoas.reduce((s, p) => s + (p.regiao === regiao && p.estado === e ? 1 : 0), 0);

export function testemunhar(m: Mundo, x: number, z: number, autor: number, vitima: number): void {
  const a = autor >= 0 ? m.pessoas[autor] : null, v = vitima >= 0 ? m.pessoas[vitima] : null;
  const alcance = alem(m, CONTAGIO.alcance), amigo = alem(m, CONTAGIO.amigo);
  for (const q of m.pessoas) {
    if (q.id === autor || q.id === vitima || !calmo(q) || q.ofensa) continue;
    const d = hyp(q.x - x, q.z - z);
    if (d > 7 * alcance || !m.planta.enxerga(q.x, q.z, x, z)) continue;
    if (q.temperamento !== 'tranquilo' || d < 1.8) q.olhando = vitima >= 0 ? vitima : autor;
    if (m.t - q.tDecisao < 3.2) continue;
    q.tDecisao = m.t;
    const gas = lim(q.disposicao, 0, 1);
    if (a && v && d < 5 * alcance && (m.espalha ? conhecidos(m, q, v) && !conhecidos(m, q, a) : q.grupo === v.grupo && q.grupo !== a.grupo) && !q.rancor.has(a.id) && !lotado(m, q.regiao, 1) && m.rng.chance((0.1 + q.coragem * 0.5) * gas * amigo)) {
      ofender(m, q, a.id, 'amigo', 0.5);
      continue;
    }
    if (puxarRixa(m, q, gas)) continue;
    if (q.temperamento === 'apaziguador' && d < 6 && quantos(m, q.regiao, 'apaziguando') < 2 && m.rng.chance(0.55)) {
      const t = a && hostil(a) ? a : v && hostil(v) ? v : null;
      if (t && !m.pessoas.some((o) => o.estado === 'apaziguando' && o.olhando === t.id)) {
        levantar(m, q); q.olhando = t.id; q.tPerseguindo = 0; m.estado(q, 'apaziguando'); continue;
      }
    }
    if (a && d < 3 && m.rng.chance((1 - q.coragem) * 0.85 * (1.25 - d / 3))) { fugir(m, q, a.id); continue; }
    if (d < 6.5 && d > 1.2 && q.papel !== 'dono' && q.papel !== 'atendente' && quantos(m, q.regiao, 'assistindo') < 5 && m.rng.chance(q.curiosidade * 0.5)) {
      q.curioso = true;
      m.evento('curioso', q.id, vitima);
      levantar(m, q); m.estado(q, 'assistindo', m.rng.entre(6, 11)); q.tRotina = 0; q.destX = x; q.destZ = z;
    }
  }
}
