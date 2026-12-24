import type { Bairro } from '../bairro/tipos.ts';
import type { Mundo } from '../mundo.ts';
import { BAIRRO } from '../parametros.ts';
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
  const opcoes = b.refugios.map((r) => ({ r, ...m.caminhada(p, r) })).filter((o) => o.d < BAIRRO.fugaMaxima).map((o) => ({ r: o.r, nota: notaDeFuga(m, p, q, o.r, o.d, o.por) }));
  if (!opcoes.length) return p; // longe de tudo: para e recupera o fôlego
  let melhor = opcoes[0];
  for (const o of opcoes) if (o.nota > melhor.nota) melhor = o;
  if (m.rotas === 'natural') return melhor.r;
  const corte = melhor.nota - BAIRRO.margemPlausivel, comBonus = (o: typeof melhor) => o.nota + (o.r.regiao === p.regiao ? 0 : BAIRRO.bonusRegiaoNova / (1 + m.envolvidosEm[o.r.regiao]));
  for (const o of opcoes) if (o.nota >= corte && comBonus(o) > comBonus(melhor)) melhor = o;
  return melhor.r;
}
