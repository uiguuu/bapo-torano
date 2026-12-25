import { consciente, deitado, hostil, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { fugir } from '../regras/fuga.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, dist, lim } from '../util.ts';
import { recuar } from './caca.ts';
import { armar, emCima, partirPraCima } from './golpe.ts';
import { habilidade } from './nivel.ts';
import { JEITOS, PORRADA } from './tabela.ts';

/** Assim que volta a mandar no corpo: revida na hora, sai fora se está cercado, ou deixa a regra de sempre decidir. */
export function revidar(m: Mundo, p: Pessoa): boolean {
  const id = p.ofensa?.culpado ?? p.alvo, q = id >= 0 ? m.pessoas[id] : null; if (!q || !consciente(q) || p.rodas.em >= 0) return false;
  const cerco = emCima(m, p, 2.6), d = dist(p, q);
  if (m.t - p.tSaiu > PORRADA.esperaFuga) {
    const aperto = (cerco >= 2 ? PORRADA.cerco : 0) + (p.vida < 45 ? PORRADA.ferido : 0) + (0.5 - p.coragem) * 0.5;
    if (aperto > 0 && cerco > 0 && m.rng.chance(lim(aperto, 0, 0.85))) { p.tSaiu = m.t; p.combo = 0; fugir(m, p, q.id); return true; }
  }
  if (d > 1.7 || deitado(q) || noAr(q) || !m.alcanca(p.x, p.z, q.x, q.z)) return false;
  const jaBriga = p.alvo === q.id, brio = 0.12 + p.pavio * 0.6 + p.coragem * 0.4 + p.raiva * 0.3 + (jaBriga ? 0.3 : 0);
  if (!m.rng.chance(lim(brio * lim(p.disposicao + 0.2, 0, 1), 0.03, 0.95))) return false;
  if (!jaBriga) { p.causa = p.ofensa?.causa ?? 'golpe'; p.causadoPor = q.id; m.evento('comprou', p.id, q.id, { causa: p.causa }); }
  p.ofensa = null; p.alvo = q.id; p.tPerseguindo = 0; p.dirAlvo = angulo(q.x - p.x, q.z - p.z);
  if (d < 1.15) partirPraCima(m, p, q); else m.estado(p, 'perseguindo');
  return true;
}

/** Saiu da frente. Quem errou ficou aberto. */
export function contraAtacar(m: Mundo, p: Pessoa, q: Pessoa | null): void {
  const aberto = q && consciente(q) && !deitado(q) && !noAr(q) && dist(p, q) < 1.4 && m.alcanca(p.x, p.z, q.x, q.z);
  if (aberto && m.rng.chance(PORRADA.contra * habilidade(p).contra)) {
    p.combo = JEITOS[p.temperamento].emenda * habilidade(p).emenda > 2 ? 2 : 1; return armar(m, p, q, 'contra');
  }
  if (q && hostil(p)) return recuar(m, p);
  m.estado(p, 'perseguindo');
}
