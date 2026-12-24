import type { Bairro } from '../bairro/tipos.ts';
import { calmo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { BAIRRO } from '../parametros.ts';
import { conhecidos } from '../porrada/conhecidos.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, type Ponto } from '../util.ts';

/** Quanto vale correr para um refúgio: longe do perseguidor, perto de mim e sem passar por ele. por é o primeiro ponto do caminho. */
export function notaDeFuga(m: Mundo, p: Pessoa, q: Ponto, r: Ponto, dp: number, por: Ponto): number {
  const dq = dist(por, p) || 1, pq = dist(p, q) || 1;
  const contra = ((por.x - p.x) * (q.x - p.x) + (por.z - p.z) * (q.z - p.z)) / (dq * pq);
  return dist(r, q) - dp * 0.45 - Math.max(0, contra) * 5 + m.rng.entre(0, 4) - (dp < 2 ? 6 : 0);
}

/**
 * No quarteirão valem os refúgios a uma distância a pé parecida com o tamanho do boteco, dentro ou fora, com a mesma nota do boteco clássico.
 * No modo de rotas novas, entre as opções quase tão boas quanto a melhor, ganha bônus a região onde pouca gente se envolveu.
 * Os sorteios são os mesmos nos dois modos, então a mesma semente só se separa na primeira escolha diferente.
 */
export function refugioNoBairro(m: Mundo, b: Bairro, p: Pessoa, q: Ponto): Ponto {
  if (m.espalha) return paraLonge(m, b, p, q);
  const opcoes = b.refugios.map((r) => ({ r, ...m.caminhada(p, r) })).filter((o) => o.d < BAIRRO.fugaMaxima).map((o) => ({ r: o.r, nota: notaDeFuga(m, p, q, o.r, o.d, o.por) }));
  if (!opcoes.length) return p; // longe de tudo: para e recupera o fôlego
  let melhor = opcoes[0];
  for (const o of opcoes) if (o.nota > melhor.nota) melhor = o;
  if (m.rotas === 'natural') return melhor.r;
  const corte = melhor.nota - BAIRRO.margemPlausivel, comBonus = (o: typeof melhor) => o.nota + (o.r.regiao === p.regiao ? 0 : BAIRRO.bonusRegiaoNova / (1 + m.envolvidosEm[o.r.regiao]));
  for (const o of opcoes) if (o.nota >= corte && comBonus(o) > comBonus(melhor)) melhor = o;
  return melhor.r;
}

/** Versão 6: quem foge quer sair de onde estão brigando, nem que seja descendo a escada. Prefere um canto sossegado, melhor ainda com um conhecido por perto. */
function paraLonge(m: Mundo, b: Bairro, p: Pessoa, q: Ponto): Ponto {
  let melhor: Ponto = p, maior = -1e9;
  for (const r of b.refugios) {
    const { d, por } = m.caminhada(p, r); if (d > LONGE.ate) continue;
    const quente = m.t - m.violenciaEm[r.regiao] < 5, amigo = m.gentePerto.perto(r.x, r.z).some((i) => m.pessoas[i] !== p && calmo(m.pessoas[i]) && dist(m.pessoas[i], r) < 3.5 && conhecidos(m, p, m.pessoas[i]));
    const nota = notaDeFuga(m, p, q, r, d, por) + d * LONGE.compensa + (r.regiao !== p.regiao ? LONGE.sai : 0) - (quente ? LONGE.quente : 0) + (amigo ? LONGE.amigo : 0);
    if (nota > maior) { maior = nota; melhor = r; }
  }
  return melhor;
}
const LONGE = { ate: 26, compensa: 0.22, sai: 3.5, quente: 3.5, amigo: 2.5 } as const;
