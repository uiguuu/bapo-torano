import { calmo, consciente, hostil } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { ofender } from '../regras/motivos.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp } from '../util.ts';
import { conhecidos } from './conhecidos.ts';

/** Por que a confusão passa de um lugar para outro: alguém conhece quem está correndo, ou perdeu dinheiro com ela. */

/** Passou correndo por um conhecido com alguém atrás: ele se mete, na hora e contra quem persegue. */
export function pedirSocorro(m: Mundo, p: Pessoa): void {
  if (m.tick % 12 !== p.id % 12) return;
  const atras = m.pessoas.find((q) => q.alvo === p.id && hostil(q) && dist(p, q) < 6); if (!atras) return;
  for (const i of m.gentePerto.perto(p.x, p.z)) {
    const q = m.pessoas[i];
    if (
      q === p || !calmo(q) || q.ofensa || q.rodas.em >= 0 || m.t - q.tDecisao < 3 || dist(p, q) > 2 || !conhecidos(m, p, q) || !m.alcanca(p.x, p.z, q.x, q.z)
    ) continue;
    q.tDecisao = m.t; if (!m.rng.chance(0.15 + q.coragem * 0.45)) continue;
    m.contagem.socorros++; ofender(m, q, atras.id, 'amigo', 0.55); return;
  }
}

/** Mesa, barraca ou balcão no chão: quem trabalha ali vai cobrar. */
export function cobrarPrejuizo(m: Mundo, x: number, z: number, culpado: number): void {
  if (culpado < 0 || !consciente(m.pessoas[culpado])) return;
  for (const p of m.pessoas) if (
    (p.papel === 'atendente' || p.papel === 'garcom') && p.id !== culpado && calmo(p) && hyp(p.x - x, p.z - z) < 5 && m.planta.enxerga(p.x, p.z, x, z)
  ) {
    p.disposicao = Math.max(p.disposicao, 0.6); ofender(m, p, culpado, 'prejuizo', 0.75); return;
  }
}
