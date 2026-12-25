import type { Mundo } from '../mundo.ts';
import { levantar } from '../regras/corpo.ts';
import type { Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';
import { PORRADA } from './tabela.ts';

/** Quem está à toa do lado de uma troca de golpes sai de perto e abre a roda. Dá espaço para a briga e mostra quem está dentro dela. */
const NO_MEIO: ReadonlySet<Pessoa['estado']> = new Set<Pessoa['estado']>(['preparando', 'golpeando', 'esquivando', 'saltando', 'brandindo']);
const A_TOA: ReadonlySet<Pessoa['estado']> = new Set<Pessoa['estado']>(['sentado', 'parado', 'andando', 'ofegante']);

export function abrirRoda(m: Mundo, p: Pessoa): boolean {
  if (
    m.tick % 15 !== p.id % 15 || m.fase !== 'confusao' || !A_TOA.has(p.estado) || p.ofensa || p.papel === 'atendente'
      || p.papel === 'bombeiro' || p.rodas.em >= 0 || p.id % 100 < PORRADA.teimoso * 100
  ) return false;
  for (const i of m.gentePerto.perto(p.x, p.z)) {
    const q = m.pessoas[i];
    if (
      q === p || q.alvo === p.id || !NO_MEIO.has(q.estado) || dist(p, q) > PORRADA.roda || Math.abs(q.y - p.y) > 0.8 || !m.planta.enxerga(p.x, p.z, q.x, q.z)
    ) continue;
    levantar(m, p); p.olhando = q.id; p.destX = q.x; p.destZ = q.z; p.tRotina = 0.8; p.gesto = 'nada'; m.estado(p, 'assistindo', m.rng.entre(4, 7));
    return true;
  }
  return false;
}
