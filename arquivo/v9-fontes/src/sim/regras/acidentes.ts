import { deitado, noAr, semControle } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { ACIDENTE, DT, LADEIRA } from '../parametros.ts';
import type { CausaDano, Pessoa } from '../tipos.ts';
import { angulo, dist, hyp } from '../util.ts';
import { bater } from './quedas.ts';

/** Correr sem olhar para o chão: escorregar no molhado e tropeçar em cadeira ou em gente caída. Devolve true se caiu. */
export function sofrerAcidente(m: Mundo, p: Pessoa): boolean {
  if (semControle(p) || p.sentadoEm >= 0 || hyp(p.vx, p.vz) <= ACIDENTE.velocidadeMinima || m.t - p.tAcidente <= ACIDENTE.intervalo) return false;
  const poca = m.pocas.find((q) => dist(q, p) < q.r + 0.05);
  if (poca) {
    p.tAcidente = m.t;
    if (m.rng.chance(ACIDENTE.chanceEscorregar)) { escorregar(m, p, poca.autor); return true; }
    return false;
  }
  const cadeira = m.objetos.find((o) => o.tipo === 'cadeira' && o.estado === 'caida' && dist(o, p) < o.raio + p.raio + 0.06);
  if (cadeira || m.pessoas.some((q) => q !== p && deitado(q) && !noAr(q) && dist(q, p) < q.raio + p.raio)) {
    p.tAcidente = m.t;
    if (m.rng.chance(ACIDENTE.chanceTropecar * (1.35 - p.agilidade * 0.6))) { tropecar(m, p, cadeira?.autor ?? -1); return true; }
  }
  return !!m.planta.relevo && errarODegrau(m, p);
}

/** Correndo na escada, uma hora o pé erra. */
function errarODegrau(m: Mundo, p: Pessoa): boolean {
  const s = m.planta.relevo!.inclinacao(p.x, p.z), desce = -(p.vx * s.x + p.vz * s.z);
  if (hyp(s.x, s.z) < LADEIRA.ingreme || !m.rng.chance(LADEIRA.tropeco * (m.espalha ? 0.5 : 1) * (desce > 0 ? 1 : 0.4) * (1.35 - p.agilidade * 0.6) * DT)) return false;
  p.tAcidente = m.t; tropecar(m, p, -1);
  return true;
}

/** Os pés vão pra frente e o corpo cai de costas, deslizando. */
function escorregar(m: Mundo, p: Pessoa, autor: number): void {
  m.contagem.escorregoes++;
  m.evento('escorregou', p.id, -1, { credito: autor });
  despencar(m, p, angulo(p.vx, p.vz) + Math.PI, 1.35, 1.4, 'escorregao', ACIDENTE.danoEscorregao, autor);
}

/** Cai de cara, no embalo da corrida. */
function tropecar(m: Mundo, p: Pessoa, autor: number): void {
  m.contagem.tropecos++;
  m.evento('tropecou', p.id, -1, { credito: autor });
  despencar(m, p, angulo(p.vx, p.vz), 1.15, 1.2, 'tropeco', ACIDENTE.danoTropeco, autor);
}

/** autor é quem deixou a bebida ou a cadeira no caminho, ou -1. Cair na própria armadilha não é culpa de ninguém. */
function despencar(m: Mundo, p: Pessoa, queda: number, embalo: number, dur: number, causa: CausaDano, danoPorVelocidade: number, autor: number): void {
  if (autor === p.id) autor = -1;
  const dano = hyp(p.vx, p.vz) * danoPorVelocidade;
  p.queda = queda;
  p.kx = p.vx * embalo; p.kz = p.vz * embalo; p.vx = p.vz = 0;
  p.empurradoPor = autor; p.tEmpurrao = m.t; // se derrubar alguém no embalo, a sequência é de quem armou
  bater(m, p, autor, dano, dur, causa, null, 'armadilha');
}
