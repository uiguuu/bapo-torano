import type { Mundo } from '../mundo.ts';
import { CADEIA } from '../parametros.ts';
import { semControle } from '../estados.ts';
import type { Pessoa } from '../tipos.ts';
import { lim } from '../util.ts';
import { violencia } from './combate.ts';
import { machucar } from './ferimentos.ts';
import { cairNoChao } from './quedas.ts';
import { arrancarDaCadeira, empurradaPor, empurrar, largar } from './corpo.ts';
import { ofender } from './motivos.ts';

/** Dominó: a vem com velocidade k e leva b junto. False se b acabou de ser empurrado ou foi quem empurrou. */
export function derrubar(m: Mundo, a: Pessoa, b: Pessoa, nx: number, nz: number, k: number): boolean {
  const autor = empurradaPor(m, a);
  if (autor === b.id || m.t - b.tEmpurrao <= 0.6) return false;
  b.afetado = true;
  m.contagem.emCadeia++;
  // Quem começou a sequência leva o crédito, por mais longe que ela vá. Corpo que escorregou sozinho não é obra de ninguém.
  const origem = autor >= 0 ? autor : semControle(a) ? -1 : a.id;
  m.evento('trombada', a.id, b.id, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, c: autor, forca: k, credito: origem });
  arrancarDaCadeira(m, b, nx, nz, k, origem);
  empurrar(m, b, nx, nz, k * CADEIA.repasse, origem);
  largar(m, b);
  machucar(m, b, Math.min(6, k, (b.vida - 1) / m.ajustes.fragilidade), 'esbarrao', origem); // tranco não apaga ninguém sozinho
  const cai = lim(CADEIA.quedaBase + (k - CADEIA.velocidadeMinima) * CADEIA.quedaPorVelocidade - b.forca * 0.12, 0.05, 0.9);
  if (m.rng.chance(cai)) cairNoChao(m, b, m.rng.entre(0.9, 1.6), origem, 'cadeia');
  else m.estado(b, 'cambaleando', 0.4 + k * 0.06);
  // Metade das pessoas culpa quem empurrou, a outra metade culpa quem caiu em cima.
  const culpado = autor >= 0 && m.rng.chance(0.55) ? autor : a.id;
  ofender(m, b, culpado, 'esbarrao', 0.4);
  violencia(m, b.x, b.z, culpado, b.id);
  return true;
}
